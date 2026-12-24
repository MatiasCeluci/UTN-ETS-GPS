import type { DirectionStep } from "~/assets/utils/routing/directions";
import {
    clearSpeechQueue as clearVoiceQueue,
    distanceClipKey,
    hasNaturalClips,
    loadNaturalVoice,
    setVoicePack,
    speak,
    speakClips,
} from "~/assets/utils/routing/voiceSpeaker";

interface TierVoice {
    tier: number;
    clipKey: string;
}

const { scale } = useEtsTelemetry();
const { mapScaleConfig } = useCityData();

/**
 * Announcement points in real road meters, scaled with speed so there is
 * time to react on the highway:
 *  tier 2 = early ("En 1 kilómetro…"), tier 1 = prepare ("En 300 metros…"),
 *  tier 0 = now ("Gire a la derecha").
 */
function getTierThresholds(speedKmh: number) {
    const v = Math.max(0, speedKmh) / 3.6;
    return {
        early: speedKmh > 65 ? 1500 : 800,
        prepare: Math.max(220, v * 11),
        now: Math.max(45, v * 3.2),
    };
}

export function useVoiceNavigation(options: {
    upcomingTurns: Ref<DirectionStep[]>;
    distanceToNextTurn: Ref<number>;
    isActive: Ref<boolean>;
}) {
    const { settings, activeSettings } = useSettings();
    const { t, locale } = useTranslations();
    const { truckSpeed } = useEtsTelemetry();

    const VOICE_LANG: Record<string, string> = {
        es: "es-ES",
        en: "en-US",
        de: "de-DE",
        fr: "fr-FR",
        nl: "nl-NL",
        cs: "cs-CZ",
        sk: "sk-SK",
        ro: "ro-RO",
        ko: "ko-KR",
        ru: "ru-RU",
        zh: "zh-CN",
    };

    // Only Spanish and English phrases exist; other languages speak English.
    const phrase = (key: string) => t(`voice.${key}`);

    const lowerFirst = (str: string) =>
        str ? str.charAt(0).toLowerCase() + str.slice(1) : str;

    function spokenDistance(meters: number) {
        const isImperial = activeSettings.value.units === "imperial";
        if (isImperial) {
            const miles = meters / 1609.34;
            if (miles >= 0.75) {
                const r = Math.round(miles * 2) / 2;
                return t("voice.miles").replace("{n}", `${r}`);
            }
            const feet = Math.round((meters * 3.28084) / 100) * 100;
            return t("voice.feet").replace("{n}", `${Math.max(100, feet)}`);
        }
        if (meters >= 950) {
            const km = Math.round(meters / 500) / 2;
            if (km === 1) return t("voice.km1");
            return t("voice.kms").replace(
                "{n}",
                `${km}`.replace(".", locale.value === "es" ? "," : "."),
            );
        }
        const step = meters < 300 ? 50 : 100;
        const m = Math.max(50, Math.round(meters / step) * step);
        return t("voice.meters").replace("{n}", `${m}`);
    }

    const pack = () => settings.value.voicePack ?? "es-ar-m";
    if (pack() !== "system") setVoicePack(pack());
    loadNaturalVoice();
    watch(pack, (p) => {
        if (p !== "system") {
            setVoicePack(p);
            loadNaturalVoice();
        }
    });

    /** True when a recorded voice pack should be used. */
    function useNatural(keys: string[]) {
        return (
            pack() !== "system" &&
            locale.value === "es" &&
            activeSettings.value.units !== "imperial" &&
            hasNaturalClips(keys)
        );
    }

    function sayClips(keys: string[], volume: number) {
        speakClips(keys, {
            output: settings.value.voiceOutput ?? "device",
            pcIp: settings.value.savedIP,
            volume,
        });
    }

    function say(keys: string[], volume: number, prefix?: string) {
        const parts = keys.map(phrase).filter(Boolean);
        if (prefix) parts.unshift(prefix);
        const text =
            parts.length > 1
                ? `${parts[0]} ${lowerFirst(parts.slice(1).join(" "))}`
                : parts[0] ?? "";
        const lang =
            locale.value === "es" || locale.value === "en"
                ? VOICE_LANG[locale.value]!
                : "en-US";
        speak(text, {
            lang,
            output: settings.value.voiceOutput ?? "device",
            pcIp: settings.value.savedIP,
            volume,
        });
    }
    const spokenTierByTurn = new Map<string, number>();
    let hasAnnouncedStart = false;

    watch(
        [
            () => options.upcomingTurns.value[1],
            options.distanceToNextTurn,
            options.isActive,
        ],
        ([currentTurn, distKm, active]) => {
            if (!active) {
                spokenTierByTurn.clear();
                clearVoiceQueue();
                hasAnnouncedStart = false;
                return;
            }

            if (
                !activeSettings.value.hasVoiceNavigation ||
                !activeSettings.value.hasTurnNavigation
            )
                return;

            const volume = 1;

            if (
                !hasAnnouncedStart &&
                options.upcomingTurns.value[0]?.voiceKey === "start_route"
            ) {
                hasAnnouncedStart = true;
                if (useNatural(["start_route"])) sayClips(["start_route"], volume);
                else say(["start_route"], volume);
            }

            if (!currentTurn?.voiceKey) return;

            const currentScale =
                scale.value > 0 ? scale.value : mapScaleConfig.value.ruralScale;
            const realMeters = (distKm * 1000) / currentScale;

            if (currentTurn.type === "destination") {
                if (realMeters > 65) return;
            }

            const th = getTierThresholds(Math.abs(truckSpeed.value ?? 0));

            let tier: number | null = null;
            if (currentTurn.type === "destination") {
                tier = realMeters <= 65 ? 0 : null;
            } else if (realMeters <= th.now) tier = 0;
            else if (realMeters <= th.prepare) tier = 1;
            else if (realMeters <= th.early) tier = 2;

            if (tier === null) return;

            // Roundabouts and arrival: only the "prepare" and "now" calls.
            if (
                (currentTurn.type === "destination" && tier > 0) ||
                (currentTurn.type === "roundabout" && tier > 1)
            ) {
                return;
            }

            const turnKey = `${currentTurn.id}_${Math.round(
                (currentTurn.cumulativeKm ?? 0) * 100,
            )}`;

            const lastTier = spokenTierByTurn.get(turnKey) ?? 99;
            if (tier >= lastTier) return;

            // Just after a previous turn we may already be inside a tier:
            // skip the early call if we're nearly at "prepare".
            if (lastTier === 99 && tier === 2 && realMeters < th.prepare * 1.4) {
                spokenTierByTurn.set(turnKey, 2);
                return;
            }

            spokenTierByTurn.set(turnKey, tier);

            if (spokenTierByTurn.size > 20) {
                const oldest = spokenTierByTurn.keys().next().value;
                if (oldest) spokenTierByTurn.delete(oldest);
            }

            if (tier === 0) {
                // "Gire a la derecha y luego, a la izquierda" when the next one is close.
                const after = options.upcomingTurns.value[2];
                const gapMeters =
                    after?.cumulativeKm !== undefined &&
                    currentTurn.cumulativeKm !== undefined
                        ? ((after.cumulativeKm - currentTurn.cumulativeKm) *
                              1000) /
                          currentScale
                        : Infinity;
                if (
                    after?.voiceKey &&
                    after.type !== "destination" &&
                    gapMeters < 200 &&
                    useNatural([currentTurn.voiceKey, "and_then", after.voiceKey])
                ) {
                    sayClips(
                        [currentTurn.voiceKey, "and_then", after.voiceKey],
                        volume,
                    );
                } else if (
                    !(after?.voiceKey && after.type !== "destination" && gapMeters < 200) &&
                    useNatural([currentTurn.voiceKey])
                ) {
                    sayClips([currentTurn.voiceKey], volume);
                } else if (
                    after?.voiceKey &&
                    after.type !== "destination" &&
                    gapMeters < 200
                ) {
                    const first = phrase(currentTurn.voiceKey).replace(/[.]$/, "");
                    const second = lowerFirst(phrase(after.voiceKey));
                    say([], volume, `${first} ${t("voice.andThen")} ${second}`);
                } else {
                    say([currentTurn.voiceKey], volume);
                }
            } else if (
                useNatural([distanceClipKey(realMeters), currentTurn.voiceKey])
            ) {
                sayClips(
                    [distanceClipKey(realMeters), currentTurn.voiceKey],
                    volume,
                );
            } else {
                const dist = spokenDistance(realMeters);
                say(
                    [currentTurn.voiceKey],
                    volume,
                    t("voice.inDistance").replace("{d}", dist),
                );
            }
        },
        { immediate: true },
    );

    const resetVoiceState = () => {
        spokenTierByTurn.clear();
        clearVoiceQueue();
        hasAnnouncedStart = false;
    };

    return {
        resetVoiceState,
    };
}
