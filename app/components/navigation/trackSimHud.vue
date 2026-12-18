<script lang="ts" setup>
/**
 * Driving HUD in the style of a dedicated truck GPS:
 * - Top-left: next maneuver (real distance + icon) and "Luego" (the one after).
 * - Top-right: real clock and game clock.
 * - Bottom-left: gear + speedometer with speed-limit badge.
 * - Bottom-right: fuel.
 * - Bottom bar: destination, distance, REAL / SIM time, cargo and time left.
 */
import type { DirectionStep } from "~/assets/utils/routing/directions";
import { formatRemainingTime } from "~/assets/utils/telemetry/helpers";

const props = defineProps<{
    upcomingTurns: DirectionStep[];
    distanceToNextTurnKm: number;
    isNavigating: boolean;
    showTurnPanel: boolean;
    destinationName: string;
    routeDistanceConverted: number | string;
    distanceUnit: string;
    routeEtaGameHours: string;
    routeEtaGameMinutes: string;
    routeEtaRealHours: string;
    routeEtaRealMinutes: string;
    isRouteActive: boolean;
}>();

const emit = defineEmits<{
    (e: "open-search"): void;
    (e: "open-settings"): void;
    (e: "toggle-sheet"): void;
}>();

const { t, locale } = useTranslations();
const { activeSettings } = useSettings();
const { mapScaleConfig } = useCityData();
const {
    scale,
    truckSpeed,
    speedLimit,
    gear,
    fuel,
    fuelCapacity,
    gameTime,
    gameConnected,
    hasActiveJob,
    cargo,
    remainingTime,
    destinationCityName,
    destinationCompanyName,
} = useEtsTelemetry();

const isImperial = computed(() => activeSettings.value.units === "imperial");

const worldScale = computed(() =>
    scale.value > 0 ? scale.value : mapScaleConfig.value?.ruralScale || 19,
);

/** Route km are on the map scale; turn distances are shown as real road meters. */
function toRealMeters(km: number) {
    return (km * 1000) / worldScale.value;
}

function formatDistance(meters: number) {
    if (!isFinite(meters) || meters < 0) meters = 0;
    if (isImperial.value) {
        const feet = meters * 3.28084;
        if (feet < 1000) return { value: `${Math.round(feet / 10) * 10}`, unit: "ft" };
        const mi = meters / 1609.34;
        return { value: mi < 10 ? mi.toFixed(1) : `${Math.round(mi)}`, unit: "mi" };
    }
    if (meters < 1000) {
        const step = meters < 300 ? 10 : 50;
        return { value: `${Math.round(meters / step) * step}`, unit: "m" };
    }
    const km = meters / 1000;
    return { value: km < 10 ? km.toFixed(1).replace(".", ",") : `${Math.round(km)}`, unit: "km" };
}

// Preview mode for checking the layout without a route (localStorage "hudDemo").
const demo = (() => {
    try {
        return localStorage.getItem("hudDemo") === "1";
    } catch {
        return false;
    }
})();
const DEMO_TURNS: any[] = [
    { id: 0, type: "depart", voiceKey: "start_route", cumulativeKm: 0 },
    { id: 1, type: "right", voiceKey: "turn_right", cumulativeKm: 7.6 },
    { id: 2, type: "roundabout", exitCount: 2, voiceKey: "roundabout_exit_2", cumulativeKm: 11.4 },
];
const turns = computed(() => (demo ? DEMO_TURNS : props.upcomingTurns));
const navigating = computed(() => demo || props.isNavigating);
const turnKm = computed(() => (demo ? 7.6 : props.distanceToNextTurnKm));

const nextTurn = computed(() => turns.value[1]);
const thenTurn = computed(() => turns.value[2]);

const nextDistance = computed(() =>
    formatDistance(toRealMeters(turnKm.value)),
);

const thenDistance = computed(() => {
    const a = nextTurn.value?.cumulativeKm;
    const b = thenTurn.value?.cumulativeKm;
    if (a === undefined || b === undefined) return null;
    return formatDistance(toRealMeters(Math.max(0, b - a)));
});

const nextLabel = computed(() =>
    nextTurn.value?.voiceKey
        ? t(`turn.${nextTurn.value.voiceKey}`)
        : t("map.followRoute"),
);

// ---- clocks ----
const now = ref(new Date());
let timer: ReturnType<typeof setInterval> | null = null;
onMounted(() => (timer = setInterval(() => (now.value = new Date()), 5000)));
onUnmounted(() => timer && clearInterval(timer));

function to12h(h: number, m: number) {
    const suffix = h >= 12 ? "p.m." : "a.m.";
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${hh}:${m.toString().padStart(2, "0")} ${suffix}`;
}

const realClock = computed(() =>
    to12h(now.value.getHours(), now.value.getMinutes()),
);

const DAYS_ES: Record<string, string> = {
    Mon: "lun.",
    Tue: "mar.",
    Wed: "mié.",
    Thu: "jue.",
    Fri: "vie.",
    Sat: "sáb.",
    Sun: "dom.",
};

const gameClock = computed(() => {
    const raw = gameTime.value || "";
    if (!raw) return "--:--";
    const [day, time] = raw.split(" ");
    const [hStr, mStr] = (time ?? "").split(":");
    const h = Number(hStr);
    const m = Number(mStr);
    const dayLabel =
        locale.value === "es" && day && DAYS_ES[day] ? DAYS_ES[day] : day;
    if (isNaN(h) || isNaN(m)) return raw;
    return `${dayLabel ?? ""} ${to12h(h, m)}`.trim();
});

// ---- gauges ----
const gearLabel = computed(() => {
    const g = gear.value ?? 0;
    if (g === 0) return "N";
    if (g < 0) return `R${Math.abs(g)}`;
    return `${g}`;
});

const speedValue = computed(() => {
    const v = Math.abs(truckSpeed.value ?? 0);
    return isImperial.value ? Math.round(v * 0.621371) : Math.round(v);
});

const limitValue = computed(() => {
    const v = speedLimit.value ?? 0;
    if (!v) return 0;
    return isImperial.value ? Math.round(v * 0.621371) : Math.round(v);
});

const isOverLimit = computed(
    () => limitValue.value > 0 && speedValue.value > limitValue.value + 1,
);

const speedRatio = computed(() => {
    const max = isImperial.value ? 90 : 150;
    return Math.min(1, speedValue.value / max);
});

const fuelText = computed(() => Math.round(fuel.value ?? 0));
const fuelCap = computed(() => Math.round(fuelCapacity.value ?? 0));
const fuelRatio = computed(() =>
    fuelCap.value > 0 ? Math.min(1, (fuel.value ?? 0) / fuelCap.value) : 0,
);

// ---- bottom bar ----
const destinationLabel = computed(() => {
    if (props.destinationName) return props.destinationName;
    if (hasActiveJob.value && destinationCityName.value) {
        return destinationCompanyName.value
            ? `${destinationCompanyName.value} (${destinationCityName.value})`
            : destinationCityName.value;
    }
    return t("nav.noDestination");
});

function fmtHm(h: string, m: string) {
    const hh = Number(h) || 0;
    const mm = Number(m) || 0;
    return hh > 0 ? `${hh} h ${mm.toString().padStart(2, "0")} min` : `${mm} min`;
}

const realEta = computed(() =>
    fmtHm(props.routeEtaRealHours, props.routeEtaRealMinutes),
);
const simEta = computed(() =>
    fmtHm(props.routeEtaGameHours, props.routeEtaGameMinutes),
);

const timeLeft = computed(() => {
    const { hours, mins } = formatRemainingTime(
        Math.max(0, remainingTime.value ?? 0),
    );
    return hours > 0
        ? `${hours} h ${mins.toString().padStart(2, "0")} min`
        : `${mins} min`;
});

const cargoLine = computed(() => {
    if (!hasActiveJob.value || !cargo.value?.name) return "";
    const mass = cargo.value.mass ? `${Math.round(cargo.value.mass / 1000)} t` : "";
    return [cargo.value.name, mass].filter(Boolean).join(" ");
});
</script>

<template>
    <div class="tracksim-hud">
        <!-- Next maneuver -->
        <div
            v-if="showTurnPanel && navigating && nextTurn"
            class="turn-panel"
        >
            <div class="turn-main">
                <span class="real-tag">REAL</span>
                <span class="turn-distance">
                    {{ nextDistance.value }}<small>{{ nextDistance.unit }}</small>
                </span>
                <DirectionIcon
                    :key="nextTurn.id"
                    class="turn-icon"
                    :type="nextTurn.type"
                    :exit-count="
                        nextTurn.type === 'roundabout'
                            ? nextTurn.exitCount
                            : undefined
                    "
                />
            </div>
            <div class="turn-label">{{ nextLabel }}</div>
            <div v-if="thenTurn && thenDistance" class="turn-then">
                <span class="then-word">{{ t("nav.then") }}</span>
                <DirectionIcon
                    class="then-icon"
                    :type="thenTurn.type"
                    :exit-count="
                        thenTurn.type === 'roundabout'
                            ? thenTurn.exitCount
                            : undefined
                    "
                />
                <span class="then-distance">
                    {{ thenDistance.value }} {{ thenDistance.unit }}
                </span>
            </div>
        </div>

        <!-- Clocks (top-right) -->
        <div class="clock-pill safe-side-right">
            <span class="clock-real">{{ realClock }}</span>
            <span class="clock-game">{{ gameClock }}</span>
        </div>

        <!-- Gear + speed (bottom-left) -->
        <div class="gauges-left safe-side-left">
            <div class="gear-circle">
                <span class="gear-label">{{ t("nav.gear") }}</span>
                <span class="gear-value">{{ gearLabel }}</span>
            </div>

            <div class="speed-circle" :class="{ over: isOverLimit }">
                <svg viewBox="0 0 100 100" class="speed-ring">
                    <circle cx="50" cy="50" r="44" class="ring-bg" />
                    <circle
                        cx="50"
                        cy="50"
                        r="44"
                        class="ring-fill"
                        :style="{
                            strokeDashoffset: `${276.5 * (1 - speedRatio * 0.75)}`,
                        }"
                    />
                </svg>
                <span class="speed-value">{{ speedValue }}</span>
                <span class="speed-unit">{{ isImperial ? "mph" : "km/h" }}</span>
                <span v-if="limitValue" class="limit-badge">{{
                    limitValue
                }}</span>
            </div>
        </div>

        <!-- Fuel (bottom-right) -->
        <div class="fuel-circle safe-side-right">
            <svg viewBox="0 0 100 100" class="fuel-ring">
                <circle cx="50" cy="50" r="44" class="ring-bg" />
                <circle
                    cx="50"
                    cy="50"
                    r="44"
                    class="ring-fill"
                    :class="{ low: fuelRatio < 0.15 }"
                    :style="{
                        strokeDashoffset: `${276.5 * (1 - fuelRatio * 0.75)}`,
                    }"
                />
            </svg>
            <Icon name="lucide:fuel" class="fuel-icon" />
            <span class="fuel-value">{{ fuelText }} L</span>
            <span class="fuel-cap">/ {{ fuelCap }}</span>
        </div>

        <!-- Bottom bar -->
        <div class="bottom-bar">
            <button
                type="button"
                class="round-btn"
                :aria-label="t('extra.search')"
                @click="emit('open-search')"
            >
                <Icon name="lucide:search" />
            </button>

            <div class="bar-center" @click="emit('toggle-sheet')">
                <p class="bar-destination">
                    <span class="to">A:</span> {{ destinationLabel }}
                </p>
                <p v-if="isRouteActive" class="bar-stats">
                    <span>{{ routeDistanceConverted }} {{ distanceUnit }}</span>
                    <span class="sep">|</span>
                    <span class="tag real">REAL</span>
                    <span>{{ realEta }}</span>
                    <span class="sep">|</span>
                    <span class="tag sim">SIM</span>
                    <span>{{ simEta }}</span>
                </p>
                <p v-else class="bar-stats muted">{{ t("nav.tapToRoute") }}</p>
                <p v-if="cargoLine" class="bar-cargo">
                    <Icon name="lucide:package" class="cargo-icon" />
                    <span class="cargo-name">{{ cargoLine }}</span>
                    <span class="sep">·</span>
                    <span>{{ t("nav.timeLeft") }} {{ timeLeft }}</span>
                </p>
                <p class="bar-status" :class="{ off: !gameConnected }">
                    {{ gameConnected ? t("nav.pcConnected") : t("common.gameOffline") }}
                    <Icon
                        :name="gameConnected ? 'lucide:plug-zap' : 'lucide:unplug'"
                        class="status-icon"
                    />
                </p>
            </div>

            <button
                type="button"
                class="round-btn"
                :aria-label="t('settings.title')"
                @click="emit('open-settings')"
            >
                <Icon name="lucide:settings" />
            </button>
        </div>
    </div>
</template>

<style lang="scss" scoped>
$panel: rgba(14, 18, 28, 0.88);
$panel-soft: rgba(40, 46, 60, 0.9);
$cyan: #1ec8f5;
$amber: #f5b301;

.tracksim-hud {
    position: absolute;
    inset: 0;
    pointer-events: none;
    font-variant-numeric: tabular-nums;

    > * {
        pointer-events: auto;
    }
}

/* ---------- maneuver panel ---------- */
.turn-panel {
    position: absolute;
    top: 1.4rem;
    left: calc(var(--safe-side-left, 1rem));
    min-width: 17rem;
    max-width: 60%;
    border-radius: 12px;
    overflow: hidden;
    background: $panel;
    box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
}

.turn-main {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1.2rem;
    padding: 1.4rem 1.6rem 0.4rem;
}

.real-tag {
    position: absolute;
    top: 0.5rem;
    left: 0.8rem;
    padding: 0.1rem 0.5rem;
    border-radius: 4px;
    background: #10b981;
    color: #04120c;
    font-size: 0.85rem;
    font-weight: 800;
    letter-spacing: 0.04em;
}

.turn-distance {
    color: #ffffff;
    font-size: 3.4rem;
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.01em;

    small {
        margin-left: 0.4rem;
        font-size: 0.62em;
        font-weight: 700;
    }
}

.turn-icon {
    width: 3.8rem;
    height: 3.8rem;
    flex-shrink: 0;

    :deep(.direction-icon) {
        fill: #ffffff;
    }
}

.turn-label {
    padding: 0 1.6rem 0.9rem;
    color: rgba(255, 255, 255, 0.75);
    font-size: 1.3rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.turn-then {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.6rem 1.6rem;
    background: $panel-soft;
    color: #ffffff;
    font-size: 1.3rem;
    font-weight: 700;

    .then-word {
        color: rgba(255, 255, 255, 0.6);
        font-weight: 600;
    }
}

.then-icon {
    width: 1.6rem;
    height: 1.6rem;

    :deep(.direction-icon) {
        fill: #ffffff;
    }
}

/* ---------- clocks ---------- */
.clock-pill {
    position: absolute;
    top: 1.4rem;
    right: var(--safe-side-right, 1rem);
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.5rem 0.9rem;
    border-radius: 10px;
    background: $panel;
    line-height: 1.2;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);

    .clock-real {
        color: #ffffff;
        font-size: 1.3rem;
        font-weight: 700;
    }

    .clock-game {
        color: $amber;
        font-size: 1.15rem;
        font-weight: 700;
    }
}

/* ---------- gauges ---------- */
.gauges-left {
    position: absolute;
    left: var(--safe-side-left, 1rem);
    bottom: calc(var(--tracksim-bar-height, 11.6rem) + 2rem);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
}

.gear-circle {
    width: 5.4rem;
    height: 5.4rem;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: $panel;
    border: 3px solid $amber;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);

    .gear-label {
        color: rgba(255, 255, 255, 0.65);
        font-size: 0.75rem;
        font-weight: 800;
        letter-spacing: 0.06em;
    }

    .gear-value {
        color: #ffffff;
        font-size: 2.2rem;
        font-weight: 800;
        line-height: 1;
    }
}

.speed-circle,
.fuel-circle {
    position: relative;
    width: 7rem;
    height: 7rem;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: $panel;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
}

.speed-ring,
.fuel-ring {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform: rotate(135deg);

    circle {
        fill: none;
        stroke-width: 7;
        stroke-linecap: round;
    }

    .ring-bg {
        stroke: rgba(255, 255, 255, 0.12);
        stroke-dasharray: 207.4 276.5;
    }

    .ring-fill {
        stroke: #ffffff;
        stroke-dasharray: 276.5;
        transition: stroke-dashoffset 0.4s ease;
    }
}

.speed-circle.over {
    .ring-fill {
        stroke: #ef4444;
    }

    .speed-value {
        color: #ef4444;
    }
}

.speed-value {
    color: #ffffff;
    font-size: 2.6rem;
    font-weight: 800;
    line-height: 1;
}

.speed-unit {
    color: rgba(255, 255, 255, 0.65);
    font-size: 0.95rem;
    font-weight: 700;
}

.limit-badge {
    position: absolute;
    top: -0.4rem;
    right: -0.4rem;
    width: 2.6rem;
    height: 2.6rem;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #ffffff;
    border: 3px solid #dc2626;
    color: #111111;
    font-size: 1.1rem;
    font-weight: 800;
}

.fuel-circle {
    position: absolute;
    right: var(--safe-side-right, 1rem);
    bottom: calc(var(--tracksim-bar-height, 11.6rem) + 2rem);
    width: 6rem;
    height: 6rem;

    .ring-fill {
        stroke: $amber;

        &.low {
            stroke: #ef4444;
        }
    }

    .fuel-icon {
        width: 1.4rem;
        height: 1.4rem;
        color: rgba(255, 255, 255, 0.75);
    }

    .fuel-value {
        color: #ffffff;
        font-size: 1.35rem;
        font-weight: 800;
        line-height: 1.1;
    }

    .fuel-cap {
        color: rgba(255, 255, 255, 0.55);
        font-size: 0.9rem;
        font-weight: 700;
    }
}

/* ---------- bottom bar ---------- */
.bottom-bar {
    position: absolute;
    left: 0.8rem;
    right: 0.8rem;
    bottom: calc(0.8rem + env(safe-area-inset-bottom, 0px));
    min-height: 8rem;
    max-height: var(--tracksim-bar-height, 11.6rem);
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1rem 1.2rem;
    border-radius: 16px;
    background: $panel;
    box-shadow: 0 -4px 24px rgba(0, 0, 0, 0.35);
    -webkit-backdrop-filter: blur(14px);
    backdrop-filter: blur(14px);
}

.round-btn {
    flex-shrink: 0;
    width: 4.4rem;
    height: 4.4rem;
    border-radius: 50%;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(255, 255, 255, 0.08);
    color: #ffffff;
    font-size: 2rem;
    cursor: pointer;
}

.bar-center {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    cursor: pointer;

    p {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
}

.bar-destination {
    color: #ffffff;
    font-size: 1.6rem;
    font-weight: 700;

    .to {
        color: $cyan;
    }
}

.bar-stats {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    color: #ffffff;
    font-size: 1.25rem;
    font-weight: 600;

    &.muted {
        color: rgba(255, 255, 255, 0.55);
    }

    .sep {
        color: rgba(255, 255, 255, 0.35);
    }
}

.tag {
    padding: 0 0.4rem;
    border-radius: 3px;
    font-size: 0.85rem;
    font-weight: 800;
    color: #111111;

    &.real {
        background: #10b981;
    }

    &.sim {
        background: $amber;
    }
}

.bar-cargo {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: rgba(255, 255, 255, 0.75);
    font-size: 1.15rem;

    .cargo-icon {
        width: 1.2rem;
        height: 1.2rem;
        flex-shrink: 0;
    }

    .cargo-name {
        overflow: hidden;
        text-overflow: ellipsis;
    }
}

.bar-status {
    align-self: flex-end;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    color: #22c55e;
    font-size: 1.05rem;
    font-weight: 700;

    &.off {
        color: #ef4444;
    }

    .status-icon {
        width: 1.1rem;
        height: 1.1rem;
    }
}

@media (orientation: landscape) {
    .bottom-bar {
        left: auto;
        width: min(52rem, 55%);
    }
}
</style>
