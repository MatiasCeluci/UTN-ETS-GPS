<script lang="ts" setup>
import { App } from "@capacitor/app";
import { anim } from "~/assets/utils/animations/anim";
import type { settingsView } from "~/types";

const { t } = useTranslations();

const emit = defineEmits(["goHome", "goMapView"]);

const currentView = defineModel<settingsView>({ default: "main" });

function setView(view: settingsView) {
    currentView.value = view;
}

const settingsTitle = computed(() => {
    if (currentView.value === "main") return t("settings.title");
    else if (currentView.value === "navigation")
        return t("settings.navigation");
    else if (currentView.value === "appearance")
        return t("settings.appearance");
    else if (currentView.value === "general") return t("settings.general");
});

const settingsDescription = computed(() => {
    if (currentView.value === "main") return t("settings.description");
    else if (currentView.value === "navigation") return t("settings.timeHud");
    else if (currentView.value === "appearance")
        return t("settings.themesMapStyling");
    else if (currentView.value === "general")
        return t("settings.preferencesSystem");
});

function handleBack() {
    if (currentView.value === "main") {
        emit("goMapView");
    }

    currentView.value = "main";
}

const { currentVersion: appVersionStr, checkForUpdate } = useAppUpdate();
const appVersion = ref(appVersionStr);
const checkingUpdate = ref(false);
const updateCheckMsg = ref("");

async function onCheckUpdate() {
    checkingUpdate.value = true;
    updateCheckMsg.value = "";
    const shown = await checkForUpdate(true);
    checkingUpdate.value = false;
    if (!shown) updateCheckMsg.value = t("update.upToDate");
}

onMounted(async () => {
    try {
        const info = await App.getInfo();
        if (info?.version) {
            appVersion.value = info.version;
        }
    } catch {}
});
</script>

<template>
    <div class="section settings-panel safe-padding-left safe-padding-right">
        <div class="section-title wrapper">
            <div class="title-text">
                <button
                    v-press
                    class="nav-btn primary-color icon-close"
                    @click="handleBack"
                >
                    <Icon name="lucide:arrow-left" size="17" />
                </button>

                <AnimTransition type="ticker" mode="out-in">
                    <div :key="currentView" class="category">
                        <div class="category-title w-description">
                            <slot name="category-title">{{
                                settingsTitle
                            }}</slot>
                        </div>

                        <div class="category-description">
                            <slot name="category-description">{{
                                settingsDescription
                            }}</slot>
                        </div>
                    </div>
                </AnimTransition>
            </div>
        </div>

        <div class="settings-panel-content">
            <AnimTransition type="view">
                <div
                    v-if="currentView === 'main'"
                    class="main-content"
                    key="main"
                >
                    <div class="menu-list">
                        <div class="category-wrapper">
                            <p class="category-title small">
                                {{ t("preferences") }}
                            </p>

                            <div class="items-wrapper-stacked">
                                <div
                                    v-press
                                    class="option stacked main-setting"
                                    @click="setView('general')"
                                >
                                    <div class="option-text">
                                        <div class="icon-wrapper">
                                            <Icon
                                                name="lucide:settings-2"
                                                class="icon"
                                            />
                                        </div>

                                        <div class="option-text-wrapper">
                                            <span>{{
                                                t("settings.general")
                                            }}</span>

                                            <p class="option-description">
                                                {{
                                                    t(
                                                        "settings.preferencesSystem",
                                                    )
                                                }}
                                            </p>
                                        </div>
                                    </div>

                                    <Icon
                                        name="lucide:chevron-right"
                                        class="icon chevron"
                                    />
                                </div>

                                <div class="small-separator"></div>

                                <div
                                    v-press
                                    class="option stacked main-setting"
                                    @click="setView('appearance')"
                                >
                                    <div class="option-text">
                                        <div class="icon-wrapper">
                                            <Icon
                                                name="lucide:palette"
                                                class="icon"
                                            />
                                        </div>

                                        <div class="option-text-wrapper">
                                            <span>{{
                                                t("settings.appearance")
                                            }}</span>
                                            <p class="option-description">
                                                {{
                                                    t(
                                                        "settings.themesMapStyling",
                                                    )
                                                }}
                                            </p>
                                        </div>
                                    </div>

                                    <Icon
                                        name="lucide:chevron-right"
                                        class="icon chevron"
                                    />
                                </div>

                                <div class="small-separator"></div>

                                <div
                                    v-press
                                    class="option stacked main-setting"
                                    @click="setView('navigation')"
                                >
                                    <div class="option-text">
                                        <div class="icon-wrapper">
                                            <Icon
                                                name="lucide:navigation"
                                                class="icon"
                                            />
                                        </div>

                                        <div class="option-text-wrapper">
                                            <span>{{
                                                t("settings.navigation")
                                            }}</span>
                                            <p class="option-description">
                                                {{ t("settings.timeHud") }}
                                            </p>
                                        </div>
                                    </div>

                                    <Icon
                                        name="lucide:chevron-right"
                                        class="icon chevron"
                                    />
                                </div>
                            </div>
                        </div>

                        <div class="category-wrapper">
                            <p class="category-title small">
                                {{ t("common.session") }}
                            </p>

                            <div class="items-wrapper">
                                <div
                                    v-press
                                    class="option"
                                    @click="emit('goHome')"
                                >
                                    <div class="option-text">
                                        <div class="icon-wrapper">
                                            <Icon
                                                name="lucide:door-open"
                                                class="icon"
                                            />
                                        </div>

                                        <div class="option-text-wrapper">
                                            <span>{{
                                                t("settings.backToMainMenu")
                                            }}</span>

                                            <p class="option-description">
                                                {{
                                                    t("settings.switchGameMaps")
                                                }}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div class="footer">
                        <p>{{ t("common.trucknav") }} {{ appVersion }}</p>
                        <p>{{ t("common.trucknavMoto") }}</p>
                        <p class="based-on">{{ t("extra.basedOn") }}</p>
                        <button
                            type="button"
                            class="check-update-btn"
                            :disabled="checkingUpdate"
                            @click="onCheckUpdate"
                        >
                            {{
                                updateCheckMsg ||
                                (checkingUpdate ? "…" : t("update.check"))
                            }}
                        </button>
                    </div>
                </div>

                <General v-else-if="currentView === 'general'" key="general" />

                <Appearance
                    v-else-if="currentView === 'appearance'"
                    class="menu-list"
                    key="appearance"
                />

                <Navigation
                    v-else-if="currentView === 'navigation'"
                    class="menu-list"
                    key="navigation"
                />
            </AnimTransition>
        </div>
    </div>
</template>

<style
    lang="scss"
    src="~/assets/scss/scoped/settings/settingsPanel.scss"
></style>

<style lang="scss" scoped>
.footer .check-update-btn {
    margin-top: 0.8rem;
    padding: 0.6rem 1.2rem;
    border-radius: 999px;
    border: 1px solid color-mix(in srgb, #ffffff 15%, transparent);
    background: transparent;
    color: var(--theme-color);
    font-size: 1.2rem;
    font-weight: 700;
    cursor: pointer;
}

.footer .based-on {
    margin-top: 0.4rem;
    font-size: 1.1rem;
    opacity: 0.6;
}
</style>
