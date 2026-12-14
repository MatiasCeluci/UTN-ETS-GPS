/**
 * Spoken navigation using text-to-speech.
 * - "device": speaks on this device (Android native TTS, or the browser/PC voice).
 * - "pc": sends the phrase to the PC app, which speaks it on the PC
 *   (so it comes out of the headphones plugged into the computer).
 */
import { Capacitor } from "@capacitor/core";

export type VoiceOutput = "device" | "pc";

const PC_VOICE_PORTS = [8628, 8629, 8630, 8631];
let lastGoodPort: number | null = null;

const queue: string[] = [];
let busy = false;

function pickSpanishVoice(lang: string): SpeechSynthesisVoice | null {
    if (typeof speechSynthesis === "undefined") return null;
    const voices = speechSynthesis.getVoices();
    const base = lang.split("-")[0]!.toLowerCase();
    const prefs = [lang.toLowerCase(), `${base}-ar`, `${base}-us`, `${base}-mx`, `${base}-419`, `${base}-es`];
    for (const p of prefs) {
        const v = voices.find((x) => x.lang.toLowerCase().replace("_", "-") === p);
        if (v) return v;
    }
    return voices.find((x) => x.lang.toLowerCase().startsWith(base)) ?? null;
}

/** Speak text on this device. Resolves when finished (or on failure). */
export async function speakLocal(text: string, lang: string, volume = 1) {
    if (Capacitor.isNativePlatform()) {
        try {
            const { TextToSpeech } = await import(
                "@capacitor-community/text-to-speech"
            );
            const langs = [lang, "es-US", "es-ES"];
            const supported = await TextToSpeech.getSupportedLanguages()
                .then((r) => r.languages.map((l) => l.toLowerCase()))
                .catch(() => [] as string[]);
            const useLang =
                langs.find((l) => supported.includes(l.toLowerCase())) ?? lang;
            await TextToSpeech.speak({
                text,
                lang: useLang,
                rate: 1.0,
                pitch: 1.0,
                volume,
                category: "playback",
                queueStrategy: 1,
            });
            return;
        } catch (e) {
            console.warn("[voice] native TTS failed", e);
        }
    }

    if (typeof speechSynthesis === "undefined") return;

    await new Promise<void>((resolve) => {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = lang;
        const v = pickSpanishVoice(lang);
        if (v) u.voice = v;
        u.volume = volume;
        u.rate = 1.0;
        u.onend = () => resolve();
        u.onerror = () => resolve();
        speechSynthesis.speak(u);
        // Safety timeout so the queue never gets stuck.
        setTimeout(resolve, 8000);
    });
}

/** Send the phrase to the PC app to be spoken there. Returns false if unreachable. */
export async function speakOnPc(
    pcIp: string,
    text: string,
    lang: string,
    volume = 1,
): Promise<boolean> {
    const ports = lastGoodPort
        ? [lastGoodPort, ...PC_VOICE_PORTS.filter((p) => p !== lastGoodPort)]
        : PC_VOICE_PORTS;
    for (const port of ports) {
        try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 1500);
            const res = await fetch(`http://${pcIp}:${port}/api/voice`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ text, lang, volume }),
                signal: ctrl.signal,
            });
            clearTimeout(timer);
            if (res.ok) {
                lastGoodPort = port;
                return true;
            }
        } catch {
            /* try next port */
        }
    }
    return false;
}

/**
 * Queue a phrase. Uses the PC when asked (and reachable); otherwise this device.
 */
export function speak(
    text: string,
    opts: { lang: string; output: VoiceOutput; pcIp?: string | null; volume?: number },
) {
    if (!text) return;
    if (queue.length >= 2) return;
    queue.push(text);
    if (busy) return;
    busy = true;

    (async () => {
        try {
            while (queue.length) {
                const next = queue.shift()!;
                const isElectron =
                    typeof window !== "undefined" &&
                    !!(window as any).electronAPI;
                if (opts.output === "pc" && opts.pcIp && !isElectron) {
                    const ok = await speakOnPc(
                        opts.pcIp,
                        next,
                        opts.lang,
                        opts.volume ?? 1,
                    );
                    if (ok) {
                        // Give the PC time to say it before sending the next phrase.
                        await new Promise((r) =>
                            setTimeout(r, Math.min(4000, 600 + next.length * 60)),
                        );
                        continue;
                    }
                }
                await speakLocal(next, opts.lang, opts.volume ?? 1);
            }
        } finally {
            busy = false;
        }
    })();
}

export function clearSpeechQueue() {
    queue.length = 0;
}
