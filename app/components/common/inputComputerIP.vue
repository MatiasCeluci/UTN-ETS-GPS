<script lang="ts" setup>
const props = defineProps<{ requireGame?: boolean }>();
const isConnected = defineModel<boolean>({ default: false });

const { settings, rememberIP, forgetIP } = useSettings();
const { t } = useTranslations();

const ipInput = ref(settings.value.savedIP || "");
const isLoading = ref(false);
const isSearching = ref(false);
const searchFailed = ref(false);
let searchToken = { cancelled: false };

const recentIPs = computed(() => settings.value.recentIPs || []);

function useIP(ip: string) {
    searchFailed.value = false;
    ipInput.value = ip;
}

async function findPc() {
    if (isSearching.value) return;
    searchToken = { cancelled: false };
    isSearching.value = true;
    searchFailed.value = false;

    const known = [...recentIPs.value];
    if (settings.value.savedIP && !known.includes(settings.value.savedIP)) {
        known.push(settings.value.savedIP);
    }

    const found = await discoverPc(known, { signal: searchToken });
    isSearching.value = false;
    if (searchToken.cancelled) return;

    if (found) {
        ipInput.value = found;
    } else {
        searchFailed.value = true;
    }
}

let ws: WebSocket | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function connect() {
    if (retryTimer) clearTimeout(retryTimer);

    if (ws) {
        ws.onopen = null;
        ws.onclose = null;
        ws.onerror = null;
        ws.close();
        ws = null;
    }

    const ip = ipInput.value.trim();
    if (!ip) {
        isConnected.value = false;
        isLoading.value = false;
        return;
    }

    isLoading.value = true;

    try {
        ws = new WebSocket(`ws://${ip}:30001`);

        ws.onopen = () => {
            isConnected.value = true;
            isLoading.value = false;
            rememberIP(ip);
        };

        ws.onclose = () => {
            isConnected.value = false;
            isLoading.value = false;
            ws = null;
            retryTimer = setTimeout(connect, 1500);
        };

        ws.onerror = () => {
            isConnected.value = false;
            isLoading.value = false;
        };
    } catch {
        isConnected.value = false;
        isLoading.value = false;
        retryTimer = setTimeout(connect, 1500);
    }
}

watch(ipInput, (newIp) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    if (!newIp.trim()) {
        isConnected.value = false;
        isLoading.value = false;
        if (ws) ws.close();
        return;
    }

    isLoading.value = true;
    debounceTimer = setTimeout(() => {
        connect();
    }, 400);
});

watch(
    () => settings.value.savedIP,
    (newIP) => {
        if (newIP && !ipInput.value) {
            ipInput.value = newIP;
        }
    },
);

onMounted(() => {
    if (ipInput.value.trim()) {
        connect();
    }
});

onUnmounted(() => {
    searchToken.cancelled = true;
    if (debounceTimer) clearTimeout(debounceTimer);
    if (retryTimer) clearTimeout(retryTimer);
    if (ws) {
        ws.onopen = null;
        ws.onclose = null;
        ws.onerror = null;
        ws.close();
        ws = null;
    }
});

const connectedValue = computed(() => {
    return isConnected.value ? t("common.connected") : t("common.disconnected");
});
</script>

<template>
    <div class="connect-pc-module">
        <div class="input-ip">
            <div class="form-details">
                <div class="form-info-wrapper">
                    <form action="">
                        <div class="label-wrapper">
                            <div class="label-left">
                                <label for="ip">{{
                                    t("input.ipAddress")
                                }}</label>

                                <InfoBox>
                                    <template #content>
                                        <p>{{ t("input.description") }}.</p>
                                    </template>
                                </InfoBox>
                            </div>

                            <div class="connected-value">
                                <Icon
                                    v-show="isLoading"
                                    name="svg-spinners:ring-resize"
                                    class="loading-icon"
                                    size="16"
                                />

                                <div class="status">
                                    <div
                                        class="pill"
                                        :class="
                                            isConnected
                                                ? 'connected'
                                                : 'disconnected'
                                        "
                                    >
                                        <span>
                                            {{ connectedValue }}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <input
                            id="ip"
                            v-model="ipInput"
                            enterkeyhint="search"
                            type="text"
                            name="ip"
                            :placeholder="t('input.placeholder')"
                        />
                    </form>

                    <div class="ip-tools">
                        <button
                            type="button"
                            class="btn nav-btn dark find-pc-btn"
                            :disabled="isSearching"
                            @click="findPc"
                            v-press
                        >
                            <Icon
                                :name="
                                    isSearching
                                        ? 'svg-spinners:ring-resize'
                                        : 'lucide:radar'
                                "
                                size="18"
                            />
                            <span>{{
                                isSearching
                                    ? t("input.searching")
                                    : t("input.findPc")
                            }}</span>
                        </button>

                        <p v-if="searchFailed" class="search-failed">
                            {{ t("input.notFound") }}
                        </p>

                        <div v-if="recentIPs.length" class="recent-ips">
                            <span class="recent-title">{{
                                t("input.recentIps")
                            }}</span>
                            <div class="recent-list">
                                <div
                                    v-for="ip in recentIPs"
                                    :key="ip"
                                    class="ip-chip"
                                    :class="{ current: ip === ipInput.trim() }"
                                >
                                    <button
                                        type="button"
                                        class="chip-main"
                                        @click="useIP(ip)"
                                    >
                                        {{ ip }}
                                    </button>
                                    <button
                                        type="button"
                                        class="chip-x"
                                        :aria-label="t('input.forget')"
                                        @click="forgetIP(ip)"
                                    >
                                        <Icon name="lucide:x" size="14" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style
    lang="scss"
    scoped
    src="~/assets/scss/scoped/common/inputComputerIP.scss"
></style>
