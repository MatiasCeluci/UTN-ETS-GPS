<script lang="ts" setup>
const { t } = useTranslations();
const { activeSettings, updateProfile } = useSettings();
const { kmToUserUnits, distanceUnit } = useUnitConversion();

const props = defineProps<{
    routeOptions: RouteOption[];
    isRouteActive: boolean;
}>();

function getEtaString(mode: RouteMode) {
    const fallbackOption = props.routeOptions.find((ro) => ro.mode === "best");
    const currentOption = props.routeOptions.find((ro) => ro.mode === mode);

    const opt = currentOption ?? fallbackOption;
    const gh = opt?.gameEtaHours ?? opt?.etaHours;
    const gm = opt?.gameEtaMinutes ?? opt?.etaMinutes;
    const rh = opt?.realEtaHours;
    const rm = opt?.realEtaMinutes;

    // Game time first, then real time (both always shown).
    const fmt = (h?: string, m?: string) =>
        h && h !== "0" ? `${h}h ${m}m` : `${m ?? 0}m`;
    return rh !== undefined
        ? `${fmt(gh, gm)} ${t("time.gameShort")} · ${fmt(rh, rm)} ${t("time.realShort")}`
        : fmt(gh, gm);
}

function getDistance(mode: RouteMode) {
    const fallbackOption = props.routeOptions.find((ro) => ro.mode === "best");
    const currentOption = props.routeOptions.find((ro) => ro.mode === mode);

    const distance = kmToUserUnits(currentOption?.km ?? fallbackOption?.km);

    return `${Math.round(distance)} ${distanceUnit.value}`;
}

const routeModeCards = computed(() => [
    {
        label: t("extra.best"),
        value: "best",
        description: t("extra.bestDesc"),
        icon: "lucide:zap",

        eta: getEtaString("best"),
        distance: getDistance("best"),
    },
    {
        label: t("extra.shortest"),
        value: "shortest",
        description: t("extra.shortestDesc"),
        icon: "lucide:ruler",

        eta: getEtaString("shortest"),
        distance: getDistance("shortest"),
    },
    {
        label: t("extra.scenic"),
        value: "scenic",
        description: t("extra.scenicDesc"),
        icon: "lucide:mountain-snow",

        eta: getEtaString("scenic"),
        distance: getDistance("scenic"),
    },
]);

function changeRouteMode(mode: RouteMode) {
    updateProfile("routeMode", mode);
}
</script>

<template>
    <div class="category-wrapper content-routes">
        <p class="category-title small">
            {{ t("sheetSlide.routeModes") }}
        </p>

        <AnimTransitionGroup
            type="turnCard"
            v-if="isRouteActive"
            ref="stopsTimelineRef"
            class="routes-wrapper"
            @pointerdown.stop
        >
            <div
                v-for="route in routeModeCards"
                :key="route.value"
                class="route-card"
                :class="{ active: activeSettings.routeMode === route.value }"
                @click="changeRouteMode(route.value as RouteMode)"
            >
                <div class="icon-wrapper">
                    <Icon :name="route.icon" size="20" />
                </div>

                <div class="route-info">
                    <div class="text-values">
                        <p class="label">{{ route.label }}</p>
                        <p class="eta">{{ route.eta }}</p>
                    </div>

                    <div class="text-values">
                        <p class="description">{{ route.description }}</p>
                        <p class="distance">{{ route.distance }}</p>
                    </div>
                </div>
            </div>
        </AnimTransitionGroup>

        <MiddleEmptyState
            v-else
            :title="t('documentation.openRoad')"
            :description="t('documentation.openRoadDescription')"
        />
    </div>
</template>

<style
    lang="scss"
    scoped
    src="~/assets/scss/scoped/sheetSlide/routeView.scss"
></style>
