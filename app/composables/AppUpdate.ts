/**
 * Checks GitHub Releases for a newer version when the app opens and lets the
 * user decide whether to install it.
 *  - Android: opens the new .apk in the browser (Android then asks to install).
 *  - PC (Electron): downloads the installer, runs it and closes the app.
 */
import { Capacitor } from "@capacitor/core";

export interface AvailableUpdate {
    version: string;
    notes: string;
    url: string;
    size: number;
    pageUrl: string;
}

const SKIP_KEY = "utn-update-skip";

const update = ref<AvailableUpdate | null>(null);
const isOpen = ref(false);
const isInstalling = ref(false);
const progress = ref(0);
const errorMsg = ref("");
let checked = false;

function parseVersion(v: string) {
    return v
        .replace(/^v/i, "")
        .split(/[.-]/)
        .slice(0, 3)
        .map((n) => parseInt(n, 10) || 0);
}

export function isNewer(remote: string, local: string) {
    const a = parseVersion(remote);
    const b = parseVersion(local);
    for (let i = 0; i < 3; i++) {
        if ((a[i] ?? 0) > (b[i] ?? 0)) return true;
        if ((a[i] ?? 0) < (b[i] ?? 0)) return false;
    }
    return false;
}

function platformKind(): "android" | "desktop" | null {
    if ((window as any).electronAPI) return "desktop";
    if (Capacitor.getPlatform() === "android") return "android";
    return null; // browser on another device: the PC app updates itself
}

export function useAppUpdate() {
    const config = useRuntimeConfig();
    const currentVersion = config.public.appVersion as string;
    const repo = config.public.updateRepo as string;

    /** Returns true if an update dialog was shown. */
    async function checkForUpdate(force = false): Promise<boolean> {
        if (checked && !force) return false;
        checked = true;
        const kind = platformKind();
        if (!kind) return false;

        try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 8000);
            const res = await fetch(
                `https://api.github.com/repos/${repo}/releases/latest`,
                {
                    headers: { Accept: "application/vnd.github+json" },
                    signal: ctrl.signal,
                },
            );
            clearTimeout(timer);
            if (!res.ok) return false;
            const rel = await res.json();
            const version = String(rel.tag_name ?? "").replace(/^v/i, "");
            if (!version || !isNewer(version, currentVersion)) return false;

            let skipped = "";
            try {
                skipped = localStorage.getItem(SKIP_KEY) ?? "";
            } catch {}
            if (!force && skipped === version) return false;

            const ext = kind === "android" ? ".apk" : ".exe";
            const asset = (rel.assets ?? []).find((a: any) =>
                String(a.name).toLowerCase().endsWith(ext),
            );
            if (!asset) return false;

            update.value = {
                version,
                notes: String(rel.body ?? "").trim(),
                url: asset.browser_download_url,
                size: asset.size ?? 0,
                pageUrl: rel.html_url,
            };
            errorMsg.value = "";
            isOpen.value = true;
            return true;
        } catch (e) {
            console.warn("[update] check failed", e);
            return false;
        }
    }

    function later() {
        isOpen.value = false;
    }

    function skipThisVersion() {
        try {
            if (update.value) localStorage.setItem(SKIP_KEY, update.value.version);
        } catch {}
        isOpen.value = false;
    }

    async function install() {
        const u = update.value;
        if (!u || isInstalling.value) return;
        errorMsg.value = "";
        const kind = platformKind();

        if (kind === "android") {
            try {
                const { AppLauncher } = await import("@capacitor/app-launcher");
                await AppLauncher.openUrl({ url: u.url });
            } catch {
                window.open(u.url, "_blank");
            }
            isOpen.value = false;
            return;
        }

        if (kind === "desktop") {
            const api = (window as any).electronAPI;
            isInstalling.value = true;
            progress.value = 0;
            api.onUpdateProgress?.((p: number) => (progress.value = p));
            try {
                const result = await api.installUpdate(u.url);
                if (!result?.ok) throw new Error(result?.error || "error");
                // The installer is running and the app is closing.
            } catch (e: any) {
                isInstalling.value = false;
                errorMsg.value = String(e?.message ?? e);
            }
        }
    }

    return {
        currentVersion,
        update,
        isOpen,
        isInstalling,
        progress,
        errorMsg,
        checkForUpdate,
        later,
        skipThisVersion,
        install,
    };
}
