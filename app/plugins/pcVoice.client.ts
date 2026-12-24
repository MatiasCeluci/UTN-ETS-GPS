// On the PC app: speak voice-guidance phrases that the phone sends over the network.
import { playClipsLocal, speakLocal } from "~/assets/utils/routing/voiceSpeaker";

export default defineNuxtPlugin(() => {
    const api = (window as any).electronAPI;
    if (!api?.onSpeak) return;

    // Load the Windows voice list early (Chromium fills it asynchronously).
    try {
        speechSynthesis.getVoices();
        speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
    } catch {}

    let chain: Promise<void> = Promise.resolve();
    api.onSpeak(
        (p: {
            text: string;
            lang: string;
            volume: number;
            clips?: string[];
            pack?: string;
        }) => {
            chain = chain.then(() =>
                p.clips?.length
                    ? playClipsLocal(p.clips, p.volume, p.pack)
                    : speakLocal(p.text, p.lang, p.volume),
            );
        },
    );
});
