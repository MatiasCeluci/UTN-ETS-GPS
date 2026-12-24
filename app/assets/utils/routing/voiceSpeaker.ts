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
    // Prefer the most natural-sounding voices when the system has them.
    const quality = (v: SpeechSynthesisVoice) =>
        (/natural|neural|online|premium|enhanced/i.test(v.name) ? 2 : 0) +
        (v.localService === false ? 1 : 0);
    for (const p of prefs) {
        const matches = voices
            .filter((x) => x.lang.toLowerCase().replace("_", "-") === p)
            .sort((a, b) => quality(b) - quality(a));
        if (matches[0]) return matches[0];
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
            // Pick the most natural installed voice for that language
            // (Google's "network" voices sound far less robotic).
            let voiceIndex: number | undefined;
            try {
                const { voices } = await TextToSpeech.getSupportedVoices();
                const want = useLang.toLowerCase();
                let best = -1;
                let bestScore = -1;
                voices.forEach((v: any, i: number) => {
                    const vl = String(v.lang ?? "").toLowerCase().replace("_", "-");
                    if (!vl.startsWith(want.split("-")[0]!)) return;
                    let score = vl === want ? 2 : 0;
                    if (/network|neural|natural/i.test(`${v.name} ${v.voiceURI}`)) score += 3;
                    if (v.localService === false) score += 1;
                    if (score > bestScore) {
                        bestScore = score;
                        best = i;
                    }
                });
                if (best >= 0) voiceIndex = best;
            } catch {}
            await TextToSpeech.speak({
                text,
                lang: useLang,
                ...(voiceIndex !== undefined ? { voice: voiceIndex } : {}),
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

// ---------------------------------------------------------------------------
// Natural voice: pre-recorded clips (generated at build time with Piper).
// ---------------------------------------------------------------------------
// Voice packs: es-ar-m (Nicolás), es-ar-f (Gery), es-nat (Spanish, Piper).
export const VOICE_PACKS = ["es-ar-m", "es-ar-f", "es-nat"] as const;
let currentPack = "es-ar-m";
let naturalClips: Set<string> | null = null;
let naturalChecked: Promise<Set<string> | null> | null = null;

export function setVoicePack(pack: string) {
    if (!VOICE_PACKS.includes(pack as any) || pack === currentPack) return;
    currentPack = pack;
    naturalClips = null;
    naturalChecked = null;
}

export function loadNaturalVoice(): Promise<Set<string> | null> {
    if (!naturalChecked) {
        naturalChecked = fetch(`/voices/${currentPack}/index.json`)
            .then((r) => (r.ok ? r.json() : null))
            .then((j) => {
                naturalClips = j?.clips ? new Set<string>(j.clips) : null;
                return naturalClips;
            })
            .catch(() => null);
    }
    return naturalChecked;
}

export function hasNaturalClips(keys: string[]) {
    return !!naturalClips && keys.every((k) => naturalClips!.has(k));
}

const clipQueue: string[][] = [];
let clipBusy = false;

function playOne(url: string, volume: number) {
    return new Promise<void>((resolve) => {
        const a = new Audio(url);
        a.volume = volume;
        a.onended = () => resolve();
        a.onerror = () => resolve();
        a.play().catch(() => resolve());
        setTimeout(resolve, 9000);
    });
}

/** Plays clips one after another on this device. */
export async function playClipsLocal(
    keys: string[],
    volume = 1,
    pack: string = currentPack,
) {
    const p = VOICE_PACKS.includes(pack as any) ? pack : currentPack;
    for (const k of keys) {
        await playOne(`/voices/${p}/${k}.ogg`, volume);
    }
}

async function sendClipsToPc(pcIp: string, keys: string[], volume: number) {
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
                body: JSON.stringify({ clips: keys, volume, pack: currentPack }),
                signal: ctrl.signal,
            });
            clearTimeout(timer);
            if (res.ok) {
                lastGoodPort = port;
                return true;
            }
        } catch {}
    }
    return false;
}

/** Queue a phrase made of natural clips; uses the PC when asked and reachable. */
export function speakClips(
    keys: string[],
    opts: { output: VoiceOutput; pcIp?: string | null; volume?: number },
) {
    if (!keys.length || clipQueue.length >= 2) return;
    clipQueue.push(keys);
    if (clipBusy) return;
    clipBusy = true;
    (async () => {
        try {
            while (clipQueue.length) {
                const next = clipQueue.shift()!;
                const isElectron =
                    typeof window !== "undefined" &&
                    !!(window as any).electronAPI;
                if (opts.output === "pc" && opts.pcIp && !isElectron) {
                    const ok = await sendClipsToPc(
                        opts.pcIp,
                        next,
                        opts.volume ?? 1,
                    );
                    if (ok) {
                        await new Promise((r) =>
                            setTimeout(r, 1400 * next.length),
                        );
                        continue;
                    }
                }
                await playClipsLocal(next, opts.volume ?? 1);
            }
        } finally {
            clipBusy = false;
        }
    })();
}

/** Distance clip closest to the spoken distance (metric only). */
export function distanceClipKey(meters: number) {
    const steps = [50, 100, 150, 200, 250, 300, 400, 500, 600, 700, 800, 900,
        1000, 1500, 2000, 2500, 3000];
    let best = steps[0]!;
    for (const s of steps) {
        if (Math.abs(s - meters) < Math.abs(best - meters)) best = s;
    }
    return `d${best}`;
}
