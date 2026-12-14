import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
    appId: "com.munteanrares.ets2gps",
    appName: "UTN ETS GPS",
    webDir: ".output/public",
    server: { androidScheme: "http" },
    plugins: {
        CapacitorHttp: {
            enabled: false,
        },
        Keyboard: {
            resizeOnFullScreen: false,
        },
    },
};

export default config;
