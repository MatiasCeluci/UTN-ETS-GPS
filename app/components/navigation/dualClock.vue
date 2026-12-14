<script lang="ts" setup>
// Shows the in-game clock and the real clock together.
const { gameTime } = useEtsTelemetry();
const { t, locale } = useTranslations();

const DAYS_ES: Record<string, string> = {
    Mon: "Lun",
    Tue: "Mar",
    Wed: "Mié",
    Thu: "Jue",
    Fri: "Vie",
    Sat: "Sáb",
    Sun: "Dom",
};

const gameParts = computed(() => {
    const raw = gameTime.value || "";
    if (!raw) return { day: "", time: "--:--" };
    const [day, time] = raw.split(" ");
    const dayLabel =
        locale.value === "es" && day && DAYS_ES[day] ? DAYS_ES[day] : day;
    return { day: dayLabel ?? "", time: time ?? "--:--" };
});

const now = ref(new Date());
let timer: ReturnType<typeof setInterval> | null = null;
onMounted(() => {
    timer = setInterval(() => (now.value = new Date()), 10_000);
});
onUnmounted(() => {
    if (timer) clearInterval(timer);
});

const realClock = computed(
    () =>
        `${now.value.getHours().toString().padStart(2, "0")}:${now.value
            .getMinutes()
            .toString()
            .padStart(2, "0")}`,
);
</script>

<template>
    <div class="dual-clock">
        <div class="clock-row" :title="t('time.game')">
            <Icon name="lucide:gamepad-2" class="clock-icon game" />
            <span class="clock-value">{{ gameParts.time }}</span>
        </div>
        <span v-if="gameParts.day" class="clock-day">{{ gameParts.day }}</span>
        <div class="clock-row" :title="t('time.real')">
            <Icon name="lucide:clock-3" class="clock-icon" />
            <span class="clock-value">{{ realClock }}</span>
        </div>
    </div>
</template>

<style lang="scss" scoped>
.dual-clock {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    width: 100%;
    padding-top: 0.6rem;
    border-top: 1px solid color-mix(in srgb, #ffffff 14%, transparent);
    font-variant-numeric: tabular-nums;
}

.clock-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    font-size: 1.3rem;
    font-weight: 600;
    color: $white-font-text;
    white-space: nowrap;
}

.clock-day {
    margin-top: -0.3rem;
    text-align: center;
    font-size: 1rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: $white-font-text-muted;
}

.clock-icon {
    flex-shrink: 0;
    width: 1.3rem;
    height: 1.3rem;
    font-size: 1.3rem;
    color: $white-font-text-muted;

    &.game {
        color: var(--theme-color);
    }
}
</style>
