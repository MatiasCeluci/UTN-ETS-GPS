<script lang="ts" setup>
// "There's a new version" dialog shown when the app opens.
const { t } = useTranslations();
const {
    currentVersion,
    update,
    isOpen,
    isInstalling,
    progress,
    errorMsg,
    later,
    skipThisVersion,
    install,
} = useAppUpdate();

const isDesktop = computed(() => !!(window as any).electronAPI);

// Turn the markdown release notes into simple lines.
const noteLines = computed(() =>
    (update.value?.notes ?? "")
        .split("\n")
        .map((l) => l.replace(/^\s*[-*]\s+/, "").replace(/\*\*/g, "").trim())
        .filter((l) => l && !l.startsWith("#"))
        .slice(0, 8),
);

const sizeMb = computed(() =>
    update.value?.size ? Math.round(update.value.size / 1048576) : 0,
);
</script>

<template>
    <Transition name="update-fade">
        <div v-if="isOpen && update" class="update-overlay">
            <div class="update-card" role="dialog" aria-modal="true">
                <div class="update-head">
                    <img src="/icon-only.png" alt="" class="update-icon" />
                    <div>
                        <p class="update-title">{{ t("update.title") }}</p>
                        <p class="update-versions">
                            {{ currentVersion }}
                            <Icon name="lucide:arrow-right" class="arrow" />
                            <strong>{{ update.version }}</strong>
                            <span v-if="sizeMb" class="size">· {{ sizeMb }} MB</span>
                        </p>
                    </div>
                </div>

                <ul v-if="noteLines.length" class="update-notes">
                    <li v-for="(line, i) in noteLines" :key="i">{{ line }}</li>
                </ul>

                <p class="update-hint">
                    {{ isDesktop ? t("update.hintPc") : t("update.hintPhone") }}
                </p>

                <div v-if="isInstalling" class="update-progress">
                    <div class="bar">
                        <div
                            class="fill"
                            :style="{ width: `${Math.round(progress * 100)}%` }"
                        ></div>
                    </div>
                    <span>{{ t("update.downloading") }} {{ Math.round(progress * 100) }}%</span>
                </div>

                <p v-if="errorMsg" class="update-error">
                    {{ t("update.error") }}
                </p>

                <div class="update-actions">
                    <button
                        type="button"
                        class="btn-secondary"
                        :disabled="isInstalling"
                        @click="skipThisVersion"
                    >
                        {{ t("update.skip") }}
                    </button>
                    <button
                        type="button"
                        class="btn-secondary"
                        :disabled="isInstalling"
                        @click="later"
                    >
                        {{ t("update.later") }}
                    </button>
                    <button
                        type="button"
                        class="btn-primary"
                        :disabled="isInstalling"
                        @click="install"
                    >
                        {{ t("update.install") }}
                    </button>
                </div>
            </div>
        </div>
    </Transition>
</template>

<style lang="scss" scoped>
.update-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 2rem;
    background: rgba(0, 0, 0, 0.55);
    -webkit-backdrop-filter: blur(6px);
    backdrop-filter: blur(6px);
}

.update-card {
    width: min(44rem, 100%);
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
    padding: 2rem;
    border-radius: 18px;
    background: $primaryColor;
    border: 1px solid color-mix(in srgb, #ffffff 8%, transparent);
    box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);
    color: $white-font-text;
}

.update-head {
    display: flex;
    align-items: center;
    gap: 1.2rem;
}

.update-icon {
    width: 5.2rem;
    height: 5.2rem;
    border-radius: 12px;
}

.update-title {
    font-size: 1.9rem;
    font-weight: 800;
}

.update-versions {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.2rem;
    font-size: 1.4rem;
    color: $white-font-text-muted;

    strong {
        color: var(--theme-color);
    }

    .arrow {
        width: 1.3rem;
        height: 1.3rem;
    }
}

.update-notes {
    max-height: 22vh;
    overflow-y: auto;
    padding-left: 1.8rem;
    font-size: 1.35rem;
    line-height: 1.45;
    list-style: disc;

    li + li {
        margin-top: 0.4rem;
    }
}

.update-hint {
    font-size: 1.2rem;
    line-height: 1.4;
    color: $white-font-text-muted;
}

.update-progress {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    font-size: 1.25rem;

    .bar {
        height: 0.6rem;
        border-radius: 999px;
        background: color-mix(in srgb, #ffffff 12%, transparent);
        overflow: hidden;
    }

    .fill {
        height: 100%;
        background: var(--theme-color);
        transition: width 0.3s ease;
    }
}

.update-error {
    font-size: 1.3rem;
    color: $warning-color;
}

.update-actions {
    display: flex;
    justify-content: flex-end;
    flex-wrap: wrap;
    gap: 0.8rem;

    button {
        padding: 0.9rem 1.6rem;
        border-radius: 12px;
        border: none;
        font-size: 1.4rem;
        font-weight: 700;
        cursor: pointer;

        &:disabled {
            opacity: 0.5;
            cursor: default;
        }
    }

    .btn-secondary {
        background: color-mix(in srgb, #ffffff 8%, transparent);
        color: $white-font-text;
    }

    .btn-primary {
        background: var(--theme-color);
        color: #0b0f17;
    }
}

.update-fade-enter-active,
.update-fade-leave-active {
    transition: opacity 0.25s ease;
}

.update-fade-enter-from,
.update-fade-leave-to {
    opacity: 0;
}
</style>
