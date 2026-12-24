<script lang="ts" setup>
import { generateTruckIcon } from "~/assets/utils/map/markers";
import { anim } from "~/assets/utils/animations/anim";
import type { RouteMode, RouteTimeMode } from "~/composables/Settings";

const {
    settings,
    activeSettings,
    updateGlobal,
    updateProfile,
    DEFAULT_SETTINGS,
} = useSettings();

const { t } = useTranslations();

const hasGuidedNavigation = computed(
    () => activeSettings.value.hasTurnNavigation === true,
);
const hasVoiceNavigation = computed(
    () => activeSettings.value.hasVoiceNavigation === true,
);
const hasDrawTurnNavigation = computed(
    () => activeSettings.value.drawTurnNavigation === true,
);

const voiceOutputOptions = computed(() => [
    { label: t("voiceUi.phone"), value: "device" },
    { label: t("voiceUi.pc"), value: "pc" },
]);

const gearOffsetOptions = [
    { label: "0", value: 0 },
    { label: "−1", value: -1 },
    { label: "−2", value: -2 },
    { label: "−3", value: -3 },
];

const voiceEngineOptions = computed(() => [
    { label: "Nicolás", value: "es-ar-m" },
    { label: "Gery", value: "es-ar-f" },
    { label: t("voiceUi.spain"), value: "es-nat" },
    { label: t("voiceUi.system"), value: "system" },
]);

const hudStyleOptions = computed(() => [
    { label: t("nav.hudTrackSim"), value: "tracksim" },
    { label: t("nav.hudClassic"), value: "classic" },
]);

const voiceTestState = ref<"" | "ok" | "fail">("");

async function testVoice() {
    voiceTestState.value = "";
    const { speak, speakOnPc, loadNaturalVoice, hasNaturalClips, speakClips, setVoicePack } =
        await import("~/assets/utils/routing/voiceSpeaker");
    const pack = settings.value.voicePack ?? "es-ar-m";
    if (pack !== "system") setVoicePack(pack);
    const lang = settings.value.locale === "en" ? "en-US" : "es-ES";
    const text = t("voice.test");
    const isElectron = !!(window as any).electronAPI;

    await loadNaturalVoice();
    if (
        pack !== "system" &&
        settings.value.locale === "es" &&
        hasNaturalClips(["test"])
    ) {
        if (settings.value.voiceOutput === "pc" && !isElectron && !settings.value.savedIP) {
            voiceTestState.value = "fail";
            return;
        }
        speakClips(["test"], {
            output: settings.value.voiceOutput ?? "device",
            pcIp: settings.value.savedIP,
        });
        voiceTestState.value = "ok";
        return;
    }

    if (settings.value.voiceOutput === "pc" && !isElectron) {
        if (!settings.value.savedIP) {
            voiceTestState.value = "fail";
            return;
        }
        const ok = await speakOnPc(settings.value.savedIP, text, lang);
        voiceTestState.value = ok ? "ok" : "fail";
        return;
    }
    speak(text, { lang, output: "device" });
    voiceTestState.value = "ok";
}

const routeTimeOptions = computed(() => [
    { label: t("settings.gameTime"), value: "game" as RouteTimeMode },
    { label: t("settings.realTime"), value: "real" as RouteTimeMode },
]);

const routeModeOptions = computed(() => [
    { label: t("extra.best"), value: "best" as RouteMode },
    { label: t("extra.shortest"), value: "shortest" as RouteMode },
    { label: t("extra.scenic"), value: "scenic" as RouteMode },
]);

const truckImgSrc = ref("");

const isDriveInfoOpened = ref(false);

const activeTab = inject<Ref<"drive" | "trip" | "settings">>("activeTab");
if (activeTab) {
    watch(activeTab, (newV) => {
        if (newV !== "settings") {
            isDriveInfoOpened.value = false;
        }
    });
}

function toggleGuidedNavigation() {
    updateProfile("hasTurnNavigation", !hasGuidedNavigation.value);
}

function toggleVoiceNavigation() {
    updateProfile("hasVoiceNavigation", !hasVoiceNavigation.value);
}

function toggleDrawTurnNavigation() {
    updateProfile("drawTurnNavigation", !hasDrawTurnNavigation.value);
}

function cycleRouteTimeMode() {
    const options = routeTimeOptions.value;
    const currentIndex = options.findIndex(
        (o) => o.value === settings.value.routeTimeMode,
    );

    const nextOption = options[(currentIndex + 1) % options.length]!;
    updateGlobal("routeTimeMode", nextOption.value);
}

function toggleDriveInfoPanel() {
    isDriveInfoOpened.value = !isDriveInfoOpened.value;
}

async function updatePreviewIcon() {
    const img = await generateTruckIcon(
        activeSettings.value.arrowColor,
        activeSettings.value.discColor,
        activeSettings.value.discEnabled,
    );
    truckImgSrc.value = img.src;
}

watch(
    [
        () => activeSettings.value.arrowColor,
        () => activeSettings.value.discColor,
        () => activeSettings.value.rimColor,
        () => activeSettings.value.outerRimEnabled,
        () => activeSettings.value.discEnabled,
    ],
    updatePreviewIcon,
    {
        immediate: true,
    },
);

function handlePanelEnter(el: Element, done: () => void, query: string) {
    anim.panelEnter(el, done);

    const list = el.querySelector(`.${query}`) as HTMLElement;
    if (list) {
        anim.staggerListX(list, 0.04);
    }
}
</script>

<template>
    <div>
        <div class="menu-list">
            <div class="category-wrapper">
                <p class="category-title small">
                    {{ t("settings.guidanceTime") }}
                </p>

                <div class="items-wrapper-stacked">
                    <div
                        class="option setting stacked"
                        @click="toggleGuidedNavigation"
                    >
                        <div class="option-title">
                            <div class="icon-wrapper">
                                <Icon name="lucide:navigation-2" class="icon" />
                            </div>

                            <p>{{ t("settings.guidedNavigation") }}</p>
                        </div>

                        <Switch :is-active="hasGuidedNavigation" />
                    </div>

                    <div class="small-separator"></div>

                    <div
                        class="option setting stacked"
                        @click="toggleVoiceNavigation"
                    >
                        <div class="option-title">
                            <div class="icon-wrapper">
                                <Icon name="lucide:audio-lines" class="icon" />
                            </div>

                            <p>{{ t("settings.voiceNavigation") }}</p>
                        </div>

                        <Switch :is-active="hasVoiceNavigation" />
                    </div>

                    <template v-if="hasVoiceNavigation">
                        <div class="small-separator"></div>

                        <div class="option setting stacked">
                        <div class="option-title">
                            <div class="icon-wrapper">
                                <Icon name="lucide:layout-dashboard" class="icon" />
                            </div>

                            <p>{{ t("nav.hudStyle") }}</p>
                        </div>

                        <SegmentedControl
                            size="normal"
                            :options="hudStyleOptions"
                            :model-value="settings.hudStyle ?? 'tracksim'"
                            @update:model-value="updateGlobal('hudStyle', $event)"
                        />
                    </div>

                    <div class="small-separator"></div>

                    <div class="option setting stacked">
                        <div class="option-title">
                            <div class="icon-wrapper">
                                <Icon name="lucide:cog" class="icon" />
                            </div>

                            <p>{{ t("nav.gearOffset") }}</p>
                        </div>

                        <SegmentedControl
                            size="normal"
                            :options="gearOffsetOptions"
                            :model-value="settings.gearOffset ?? -2"
                            @update:model-value="updateGlobal('gearOffset', $event)"
                        />
                    </div>
                    <p class="voice-hint">{{ t("nav.gearOffsetHint") }}</p>

                    <div class="small-separator"></div>

                    <div class="option setting stacked">
                            <div class="option-title">
                                <div class="icon-wrapper">
                                    <Icon name="lucide:headphones" class="icon" />
                                </div>

                                <p>{{ t("voiceUi.output") }}</p>
                            </div>

                            <SegmentedControl
                                size="normal"
                                :options="voiceOutputOptions"
                                :model-value="settings.voiceOutput"
                                @update:model-value="
                                    updateGlobal('voiceOutput', $event)
                                "
                            />
                        </div>

                        <div class="option setting stacked">
                            <div class="option-title">
                                <div class="icon-wrapper">
                                    <Icon name="lucide:audio-lines" class="icon" />
                                </div>

                                <p>{{ t("voiceUi.engine") }}</p>
                            </div>

                            <SegmentedControl
                                size="normal"
                                :options="voiceEngineOptions"
                                :model-value="settings.voicePack ?? 'es-ar-m'"
                                @update:model-value="updateGlobal('voicePack', $event)"
                            />
                        </div>

                        <p class="voice-hint">
                            {{
                                settings.voiceOutput === "pc"
                                    ? t("voiceUi.pcHint")
                                    : t("voiceUi.phoneHint")
                            }}
                        </p>

                        <div class="option setting stacked" @click="testVoice">
                            <div class="option-title">
                                <div class="icon-wrapper">
                                    <Icon name="lucide:volume-2" class="icon" />
                                </div>

                                <p>{{ t("voiceUi.test") }}</p>
                            </div>

                            <span
                                v-if="voiceTestState"
                                class="voice-test-state"
                                :class="voiceTestState"
                            >
                                {{
                                    voiceTestState === "ok"
                                        ? t("voiceUi.testOk")
                                        : t("voiceUi.testFail")
                                }}
                            </span>
                            <Icon v-else name="lucide:play" class="play-icon" />
                        </div>
                    </template>

                    <div class="small-separator"></div>

                    <div
                        class="option setting stacked"
                        @click="cycleRouteTimeMode"
                    >
                        <div class="option-title">
                            <div class="icon-wrapper">
                                <Icon name="lucide:clock-3" class="icon" />
                            </div>

                            <p>{{ t("settings.estimatedTime") }}</p>
                        </div>

                        <SegmentedControl
                            size="normal"
                            :options="routeTimeOptions"
                            :model-value="settings.routeTimeMode"
                            @update:model-value="
                                updateGlobal('routeTimeMode', $event)
                            "
                        />
                    </div>

                    <div class="small-separator"></div>

                    <div class="option setting stacked vertical">
                        <div class="option-title">
                            <div class="icon-wrapper">
                                <Icon
                                    name="lucide:route"
                                    class="icon"
                                />
                            </div>

                            <p>{{ t("settings.routeMode") }}</p>
                        </div>

                        <SegmentedControl
                            size="normal"
                            :options="routeModeOptions"
                            :model-value="activeSettings.routeMode"
                            @update:model-value="
                                updateProfile('routeMode', $event)
                            "
                        />
                    </div>
                </div>
            </div>

            <div class="category-wrapper">
                <p class="category-title small">
                    {{ t("settings.hudSizing") }}
                </p>

                <div class="items-wrapper">
                    <div class="items-wrapper-stacked">
                        <div class="preview-increase">
                            <IncreaseOption
                                :option-title="t('extra.appSizing')"
                                setting-name="uiScale"
                                :max-value="125"
                                :min-value="80"
                                :amount="1"
                                unit="%"
                            >
                                <template #icon>
                                    <div class="icon-wrapper">
                                        <Icon
                                            name="lucide:copy-plus"
                                            class="icon"
                                        />
                                    </div>
                                </template>
                            </IncreaseOption>
                        </div>
                    </div>

                    <div class="items-wrapper-stacked">
                        <div class="preview-increase">
                            <IncreaseOption
                                :option-title="t('settings.hudButtonSize')"
                                setting-name="hudBtnSize"
                                :max-value="40"
                                :min-value="20"
                                :amount="1"
                                unit="px"
                            >
                                <template #icon>
                                    <div class="icon-wrapper">
                                        <Icon
                                            name="lucide:square-plus"
                                            class="icon"
                                        />
                                    </div>
                                </template>
                            </IncreaseOption>

                            <PreviewSetting :height="40">
                                <HudButton v-on:click="null">
                                    <Icon name="lucide:star" class="icon" />
                                </HudButton>
                            </PreviewSetting>
                        </div>
                    </div>

                    <div class="items-wrapper-stacked">
                        <div class="preview-increase">
                            <IncreaseOption
                                :option-title="t('settings.truckMarkerSize')"
                                setting-name="truckMarkerSize"
                                :max-value="70"
                                :min-value="25"
                                :amount="1"
                                unit="px"
                            >
                                <template #icon>
                                    <div class="icon-wrapper">
                                        <Icon
                                            name="lucide:map-pin-plus"
                                            class="icon"
                                        />
                                    </div>
                                </template>
                            </IncreaseOption>

                            <PreviewSetting :height="40">
                                <div
                                    class="actual-truck-preview truck-nav-marker"
                                    :style="{
                                        width: settings.truckMarkerSize + 'px',
                                        height: settings.truckMarkerSize + 'px',
                                        backgroundImage: `url('${truckImgSrc}')`,
                                    }"
                                ></div>
                            </PreviewSetting>
                        </div>
                    </div>

                    <div class="items-wrapper-stacked">
                        <div class="preview-increase">
                            <IncreaseOption
                                :option-title="t('settings.compactTripSize')"
                                setting-name="compactTripFontSize"
                                :max-value="2.5"
                                :min-value="1.2"
                                :amount="0.1"
                                unit="x"
                            >
                                <template #icon>
                                    <div class="icon-wrapper">
                                        <Icon
                                            name="lucide:circle-plus"
                                            class="icon"
                                        />
                                    </div>
                                </template>
                            </IncreaseOption>

                            <PreviewSetting :height="70">
                                <CompactTrip
                                    class="compact-trip-progress preview"
                                    :route-distance-converted="999"
                                    distance-unit="mi"
                                    route-eta-hours="9"
                                    route-eta-minutes="59"
                                />
                            </PreviewSetting>
                        </div>
                    </div>

                    <div class="items-wrapper-stacked">
                        <div
                            class="option setting stacked"
                            @click="toggleDrawTurnNavigation"
                        >
                            <div class="option-title">
                                <div class="icon-wrapper">
                                    <Icon
                                        name="lucide:corner-up-right"
                                        class="icon"
                                    />
                                </div>

                                <p>{{ t("settings.turnArrows") }}</p>
                            </div>

                            <Switch :is-active="hasDrawTurnNavigation" />
                        </div>

                        <div
                            class="option setting"
                            @click.prevent="toggleDriveInfoPanel"
                        >
                            <div class="option-title">
                                <div class="icon-wrapper">
                                    <Icon name="lucide:info" class="icon" />
                                </div>

                                <p>{{ t("settings.drivingInfo") }}</p>
                            </div>

                            <div class="option-action">
                                <div class="owned-dlcs">
                                    <span class="setting-button-text">
                                        {{ settings.activeUiComponents.length }}
                                        /
                                        {{
                                            DEFAULT_SETTINGS.activeUiComponents
                                                .length
                                        }}
                                    </span>
                                </div>

                                <Icon
                                    name="lucide:chevron-right"
                                    class="chevron"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <Transition
            mode="out-in"
            @enter="
                (el, done) =>
                    handlePanelEnter(el, done, 'manage-drive-info-wrapper')
            "
            @leave="anim.panelLeave"
        >
            <Teleport to=".ui-safe-container">
                <PopupPanel
                    v-if="isDriveInfoOpened"
                    @close="toggleDriveInfoPanel"
                >
                    <template #category-title>{{
                        t("settings.drivingHud")
                    }}</template>
                    <template #category-description>{{
                        t("settings.drivingHudDescription")
                    }}</template>

                    <ManageDriveInfoPanel />
                </PopupPanel>
            </Teleport>
        </Transition>
    </div>
</template>

<style lang="scss" scoped>
.voice-hint {
    font-size: 1.25rem;
    line-height: 1.35;
    color: $white-font-text-muted;
    padding: 0 1.4rem 0.6rem;
}

.voice-test-state {
    font-size: 1.3rem;
    font-weight: 600;

    &.ok {
        color: var(--theme-color);
    }

    &.fail {
        color: $warning-color;
    }
}

.play-icon {
    color: var(--theme-color);
    font-size: 1.8rem;
}
</style>
