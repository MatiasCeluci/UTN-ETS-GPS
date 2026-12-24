import type { GameType } from "~/types";

export type UnitSystem = "metric" | "imperial";
export type TextTheme = "light" | "dark";
export type RouteTimeMode = "game" | "real";
export type UiComponent = "speed" | "speedLimit" | "clocks" | "details-cards";
export type RouteMode = "best" | "shortest" | "scenic";
export type UiTheme = "navNight" | "appleDark" | "appleLight" | "classic" | "oled" | "pampa";

interface UiPalette {
    bg: string;
    primary: string;
    accent: string;
    lightBtn: string;
    btnAccent: string;
}

export const UI_PALETTES: Record<UiTheme, UiPalette> = {
    navNight: {
        bg: "#0e121c",
        primary: "#161c2a",
        accent: "#232b3d",
        lightBtn: "#232b3d",
        btnAccent: "#121726",
    },
    appleDark: {
        bg: "#1c1c1e",
        primary: "#2c2c2e",
        accent: "#3a3a3c",
        lightBtn: "#3a3a3c",
        btnAccent: "#242426",
    },
    appleLight: {
        bg: "#1c1c1e",
        primary: "#2c2c2e",
        accent: "#3a3a3c",
        lightBtn: "#3a3a3c",
        btnAccent: "#242426",
    },
    classic: {
        bg: "#232323",
        primary: "#2d2d2d",
        accent: "#333333",
        lightBtn: "#373737",
        btnAccent: "#272727",
    },
    oled: {
        bg: "#000000",
        primary: "#0a0a0a",
        accent: "#1c1c1c",
        lightBtn: "#161616",
        btnAccent: "#050505",
    },
    pampa: {
        bg: "#0f1a2b",
        primary: "#15233a",
        accent: "#22365a",
        lightBtn: "#1c2d4a",
        btnAccent: "#12203a",
    },
};

type PresetColors = Pick<
    GameProfile,
    | "themeColor"
    | "textColor"
    | "routeColor"
    | "backgroundColor"
    | "landColor"
    | "roadColor"
    | "arrowColor"
    | "discColor"
    | "rimColor"
    | "glowColor"
>;

export const THEME_PRESETS: Record<UiTheme, PresetColors> = {
    navNight: {
        themeColor: "#1ec8f5",
        textColor: "dark",
        routeColor: "#1ec8f5",
        backgroundColor: "#141b29",
        landColor: "#1a2232",
        roadColor: "#3d5677",
        arrowColor: "#1a73e8",
        discColor: "#1a73e8",
        rimColor: "#ffffff",
        glowColor: "#1ec8f5",
    },
    appleDark: {
        themeColor: "#0a84ff",
        textColor: "light",
        routeColor: "#0a84ff",
        backgroundColor: "#1d3047",
        landColor: "#2a2d33",
        roadColor: "#6b7280",
        arrowColor: "#0a84ff",
        discColor: "#1c1c1e",
        rimColor: "#ffffff",
        glowColor: "#0a84ff",
    },
    appleLight: {
        themeColor: "#0a84ff",
        textColor: "light",
        routeColor: "#0a84ff",
        backgroundColor: "#a5d3f6",
        landColor: "#f2efe8",
        roadColor: "#ffffff",
        arrowColor: "#0a84ff",
        discColor: "#ffffff",
        rimColor: "#d1d1d6",
        glowColor: "#0a84ff",
    },
    classic: {
        themeColor: "#0ea674",
        textColor: "dark",
        routeColor: "#0ea674",
        backgroundColor: "#1A1A1A",
        landColor: "#232323",
        roadColor: "#515151",
        arrowColor: "#0ea674",
        discColor: "#1f1f1f",
        rimColor: "#ffffff",
        glowColor: "#0ea674",
    },
    oled: {
        themeColor: "#0ea674",
        textColor: "dark",
        routeColor: "#12c98c",
        backgroundColor: "#000000",
        landColor: "#0b0b0b",
        roadColor: "#3a3a3a",
        arrowColor: "#12c98c",
        discColor: "#000000",
        rimColor: "#ffffff",
        glowColor: "#12c98c",
    },
    pampa: {
        themeColor: "#f5b301",
        textColor: "dark",
        routeColor: "#74acdf",
        backgroundColor: "#0b1424",
        landColor: "#13213a",
        roadColor: "#3d5a80",
        arrowColor: "#74acdf",
        discColor: "#0f1a2b",
        rimColor: "#ffffff",
        glowColor: "#74acdf",
    },
};
export type ActiveComponents = UiComponent[];
export type LocaleCode =
    | "en"
    | "de"
    | "nl"
    | "cs"
    | "sk"
    | "ko"
    | "ro"
    | "fr"
    | "ru"
    | "zh"
    | "es";

export interface SavedJob {
    key: string;
    initialMinutes: number;
    lastRoute: [number, number][] | null;
}

export interface GameProfile {
    themeColor: string;
    textColor: TextTheme;
    routeColor: string;
    backgroundColor: string;
    landColor: string;
    roadColor: string;
    arrowColor: string;
    discColor: string;
    discEnabled: boolean;
    rimColor: string;
    glowColor: string;
    glowEnabled: boolean;
    outerRimEnabled: boolean;
    units: UnitSystem;
    ownedDlcs: number[];
    lastJob: SavedJob;
    hasTurnNavigation: boolean;
    hasVoiceNavigation: boolean;
    drawTurnNavigation: boolean;
    fontFamily: string;
    activeMod: string | "none";
    routeMode: RouteMode;
}

export interface AppSettingsState {
    selectedGame: GameType;
    savedIP: string | null;
    profiles: {
        ets2: GameProfile;
        ats: GameProfile;
    };
    hudBtnSize: number;
    truckMarkerSize: number;
    compactTripFontSize: number;
    activeUiComponents: ActiveComponents;
    locale: LocaleCode;
    uiTheme: UiTheme;
    recentIPs: string[];
    voiceOutput: "device" | "pc";
    hudStyle: "tracksim" | "classic";
    navZoom: number;
    gearOffset: number;
    voiceEngine: "natural" | "system";
    voicePack: "es-ar-m" | "es-ar-f" | "es-nat" | "system";
    routeTimeMode: RouteTimeMode;
    uiScale: number;
    mapElFontScale: number;
    showBuildings: boolean;
    autoStartNav: boolean;
    fpsLimit: 0 | 30 | 60;
    installedMapHashes: Record<string, string>;
}

const DEFAULT_PROFILE: GameProfile = {
    ...THEME_PRESETS.navNight,
    discEnabled: true,
    glowEnabled: false,
    outerRimEnabled: true,
    units: "metric",
    ownedDlcs: Array.from({ length: 11 }, (_, i) => i + 1),
    lastJob: { initialMinutes: 0, key: "", lastRoute: [] },
    hasTurnNavigation: true,
    hasVoiceNavigation: true,
    drawTurnNavigation: true,
    fontFamily: "Jakarta",
    activeMod: "none",
    routeMode: "best",
};

const DEFAULT_SETTINGS: AppSettingsState = {
    selectedGame: null,
    savedIP: null,
    profiles: {
        ets2: {
            ...DEFAULT_PROFILE,
            units: "metric",
        },
        ats: {
            ...DEFAULT_PROFILE,
            ownedDlcs: Array.from({ length: 18 }, (_, i) => i + 1),
            units: "imperial",
        },
    },
    hudBtnSize: 31,
    truckMarkerSize: 48,
    compactTripFontSize: 2,
    activeUiComponents: ["speedLimit", "speed", "clocks", "details-cards"],
    locale: "es",
    uiTheme: "navNight",
    recentIPs: [],
    voiceOutput: "device",
    hudStyle: "tracksim",
    navZoom: 11.4,
    gearOffset: -2,
    voiceEngine: "natural",
    voicePack: "es-ar-m",
    routeTimeMode: "game",
    uiScale: 100,
    autoStartNav: false,
    mapElFontScale: 0,
    showBuildings: true,
    fpsLimit: 60,
    installedMapHashes: {},
};

const STORAGE_KEY = "truck-nav-settings";

export const useSettings = () => {
    const settings = useState<AppSettingsState>("app-settings", () => ({
        ...DEFAULT_SETTINGS,
    }));

    const activeSettings = computed(() => {
        const game = settings.value.selectedGame || "ets2";
        return settings.value.profiles[game];
    });

    const applySideEffects = () => {
        const palette =
            UI_PALETTES[settings.value.uiTheme] || UI_PALETTES.navNight;
        const rootStyle = document.documentElement.style;
        rootStyle.setProperty("--ui-bg", palette.bg);
        rootStyle.setProperty("--ui-primary", palette.primary);
        rootStyle.setProperty("--ui-accent", palette.accent);
        rootStyle.setProperty("--ui-light-btn", palette.lightBtn);
        rootStyle.setProperty("--ui-btn-accent", palette.btnAccent);
        document.body.style.backgroundColor = palette.bg;

        const scaleMultiplier = (settings.value.uiScale || 100) / 100;
        document.documentElement.style.setProperty(
            "--ui-scale",
            scaleMultiplier.toString(),
        );

        document.documentElement.style.setProperty(
            "--theme-color",
            activeSettings.value.themeColor,
        );

        document.documentElement.style.setProperty(
            "--route-color",
            activeSettings.value.routeColor,
        );

        document.documentElement.style.setProperty(
            "--button-font-weight",
            activeSettings.value.textColor === "dark" ? "700" : "500",
        );

        const isLight = activeSettings.value.textColor === "light";
        document.documentElement.style.setProperty(
            "--main-text-color",
            isLight ? "#f2f2f2" : "#2d2d2d",
        );

        document.documentElement.style.setProperty(
            "--app-font",
            activeSettings.value.fontFamily,
        );

        document.documentElement.style.setProperty(
            "--hud-btn-size",
            `${settings.value.hudBtnSize}px`,
        );

        document.documentElement.style.setProperty(
            "--compact-trip-size",
            `${settings.value.compactTripFontSize}rem`,
        );

        document.documentElement.style.setProperty(
            "--marker-rim-color",
            activeSettings.value.rimColor,
        );

        document.documentElement.style.setProperty(
            "--marker-rim-opacity",
            activeSettings.value.outerRimEnabled ? "1" : "0",
        );

        document.documentElement.style.setProperty(
            "--marker-glow-color",
            activeSettings.value.glowColor,
        );

        document.documentElement.style.setProperty(
            "--marker-glow-opacity",
            activeSettings.value.glowEnabled ? "15px" : "0",
        );

        document.documentElement.style.setProperty(
            "--marker-disc-shadow",
            activeSettings.value.discEnabled
                ? "0px 1px 8px rgba(0, 0, 0, 0.15)"
                : "0 0 transparent",
        );
    };

    const saveSettings = () => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(settings.value));
        applySideEffects();
    };

    const updateGlobal = <K extends keyof Omit<AppSettingsState, "profiles">>(
        key: K,
        value: AppSettingsState[K],
    ) => {
        settings.value[key] = value;
        saveSettings();
    };

    const updateProfile = <K extends keyof GameProfile>(
        key: K,
        value: GameProfile[K],
    ) => {
        const game = settings.value.selectedGame || "ets2";
        settings.value.profiles[game][key] = value;
        saveSettings();
    };

    /** Applies a ready-made theme: UI colors plus map colors for the active game. */
    const applyThemePreset = (theme: UiTheme) => {
        const game = settings.value.selectedGame || "ets2";
        settings.value.uiTheme = theme;
        settings.value.profiles[game] = {
            ...settings.value.profiles[game],
            ...THEME_PRESETS[theme],
        };
        saveSettings();
    };

    /** Remembers a PC IP that connected successfully (most recent first, max 5). */
    const rememberIP = (ip: string) => {
        const list = (settings.value.recentIPs || []).filter((x) => x !== ip);
        settings.value.recentIPs = [ip, ...list].slice(0, 5);
        settings.value.savedIP = ip;
        saveSettings();
    };

    const forgetIP = (ip: string) => {
        settings.value.recentIPs = (settings.value.recentIPs || []).filter(
            (x) => x !== ip,
        );
        if (settings.value.savedIP === ip) {
            settings.value.savedIP = settings.value.recentIPs[0] ?? null;
        }
        saveSettings();
    };

    const initSettings = () => {
        const savedString = localStorage.getItem(STORAGE_KEY);

        if (savedString) {
            try {
                const parsed = JSON.parse(savedString);
                settings.value = { ...DEFAULT_SETTINGS, ...parsed };

                settings.value.profiles = {
                    ets2: {
                        ...DEFAULT_SETTINGS.profiles.ets2,
                        ...(parsed.profiles?.ets2 || {}),
                        fontFamily:
                            parsed.profiles?.ets2?.fontFamily ||
                            DEFAULT_SETTINGS.profiles.ets2.fontFamily,
                    },
                    ats: {
                        ...DEFAULT_SETTINGS.profiles.ats,
                        ...(parsed.profiles?.ats || {}),
                        fontFamily:
                            parsed.profiles?.ats?.fontFamily ||
                            DEFAULT_SETTINGS.profiles.ats.fontFamily,
                    },
                };
            } catch (e) {
                console.error("Corrupt settings found, resetting to defaults.");
                settings.value = { ...DEFAULT_SETTINGS };
            }
        } else {
            settings.value = { ...DEFAULT_SETTINGS };
        }

        applySideEffects();
    };

    const resetGlobalSetting = <
        K extends keyof Omit<AppSettingsState, "profiles">,
    >(
        key: K,
    ) => {
        settings.value[key] = DEFAULT_SETTINGS[key];
        saveSettings();
    };

    const resetProfileSetting = <K extends keyof GameProfile>(key: K) => {
        const game = settings.value.selectedGame || "ets2";
        const defaultValue = DEFAULT_SETTINGS.profiles[game][key];

        settings.value.profiles[game][key] = defaultValue;
        saveSettings();
    };

    const resetSettings = () => {
        const game = settings.value.selectedGame || "ets2";

        const currentJob = settings.value.profiles[game].lastJob;

        const freshProfile = JSON.parse(
            JSON.stringify(DEFAULT_SETTINGS.profiles[game]),
        );
        freshProfile.lastJob = currentJob;

        settings.value.hudBtnSize = DEFAULT_SETTINGS.hudBtnSize;
        settings.value.mapElFontScale = DEFAULT_SETTINGS.mapElFontScale;
        settings.value.showBuildings = DEFAULT_SETTINGS.showBuildings;
        settings.value.truckMarkerSize = DEFAULT_SETTINGS.truckMarkerSize;
        settings.value.compactTripFontSize =
            DEFAULT_SETTINGS.compactTripFontSize;
        settings.value.routeTimeMode = DEFAULT_SETTINGS.routeTimeMode;
        settings.value.uiScale = DEFAULT_SETTINGS.uiScale;
        settings.value.autoStartNav = DEFAULT_SETTINGS.autoStartNav;
        settings.value.fpsLimit = DEFAULT_SETTINGS.fpsLimit;
        settings.value.uiTheme = DEFAULT_SETTINGS.uiTheme;

        settings.value.activeUiComponents = [
            ...DEFAULT_SETTINGS.activeUiComponents,
        ];

        settings.value.profiles[game] = freshProfile;

        saveSettings();
    };

    return {
        settings,
        activeSettings,
        DEFAULT_SETTINGS,
        updateGlobal,
        updateProfile,
        resetGlobalSetting,
        resetProfileSetting,
        initSettings,
        resetSettings,
        applyThemePreset,
        rememberIP,
        forgetIP,
    };
};
