<script lang="ts" setup>
import {
    formatRemainingTime,
    getPercentage,
    getRestPercentage,
    getStatusLevel,
} from "~/assets/utils/telemetry/helpers";

const { destinationCityName, destinationCompanyName, remainingTime, scale } =
    useEtsTelemetry();

const { settings, activeSettings } = useSettings();
const { t } = useTranslations();
const { mapScaleConfig } = useCityData();

const props = defineProps<{
    variant?: "drive-view";
}>();

const displayRemainingMinutes = computed(() => {
    if (settings.value.routeTimeMode === "real") {
        const highwayScale =
            mapScaleConfig.value?.ruralScale ||
            (settings.value.selectedGame === "ats" ? 20 : 19);

        return Math.max(0, Math.round(remainingTime.value / highwayScale));
    }

    return remainingTime.value;
});

// Game time is the main value; real time is always shown next to it.
const remainingTimeObj = computed(() =>
    formatRemainingTime(Math.max(0, remainingTime.value)),
);

const remainingRealObj = computed(() => {
    const highwayScale =
        mapScaleConfig.value?.ruralScale ||
        (settings.value.selectedGame === "ats" ? 20 : 19);
    return formatRemainingTime(
        Math.max(0, Math.round(remainingTime.value / highwayScale)),
    );
});

const initialDeliveryMinutes = computed(() => {
    const saved = activeSettings.value.lastJob;
    return saved.initialMinutes;
});

const remainingTimePercentage = computed(() =>
    getPercentage(remainingTime.value, initialDeliveryMinutes.value),
);

const remainingTimeStatusColor = computed(() =>
    getStatusLevel("remainingTime", remainingTimePercentage.value),
);
</script>

<template>
    <div class="card" :class="variant">
        <div class="data-content data-pill">
            <div class="data-value-wrapper data-title ellipsis">
                <Icon name="lucide:map-pin-check" class="icon" />

                <div class="text-group">
                    <p class="card-value-number string">
                        {{ destinationCityName }}
                    </p>

                    <p class="card-value-unit company">
                        {{ destinationCompanyName }}
                    </p>
                </div>
            </div>

            <span class="progress-percentage">
                <div class="remains-wrapper small">
                    <div class="time">
                        <span>{{ remainingTimeObj.hours }}</span>
                        <span class="unit">h</span>
                    </div>

                    <div class="time">
                        <span>{{ remainingTimeObj.mins }}</span>
                        <span class="unit">m</span>
                    </div>

                    <div class="time real-time" :title="t('time.real')">
                        <Icon name="lucide:clock-3" class="real-icon" />
                        <template v-if="remainingRealObj.hours">
                            <span>{{ remainingRealObj.hours }}</span>
                            <span class="unit">h</span>
                        </template>
                        <span>{{ remainingRealObj.mins }}</span>
                        <span class="unit">m</span>
                    </div>
                </div>
            </span>
        </div>

        <div class="bottom-progress">
            <ProgressBar
                :progress="remainingTimePercentage"
                :bar-height="4"
                :color="remainingTimeStatusColor"
                class="full-width-bar"
            />
        </div>
    </div>
</template>

<style
    lang="scss"
    scoped
    src="~/assets/scss/scoped/telemetry/telemetryTripCards.scss"
></style>
