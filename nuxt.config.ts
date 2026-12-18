// https://nuxt.com/docs/api/configuration/nuxt-config
import { readFileSync } from "node:fs";

// Single source of truth for the app version (used by the update check).
const appVersion = JSON.parse(
    readFileSync(new URL("./electron/package.json", import.meta.url), "utf8"),
).version;

export default defineNuxtConfig({
    runtimeConfig: {
        public: {
            appVersion,
            updateRepo: "MatiasCeluci/TruckNav-ES",
        },
    },
    compatibilityDate: "2025-07-15",
    devtools: { enabled: false },
    ssr: false,
    modules: ["@nuxt/icon", "@nuxt/ui", "motion-v/nuxt"],

    css: ["~/assets/css/main.css"],

    icon: {
        mode: "css",

        clientBundle: {
            scan: true,
            sizeLimitKb: 2048,
        },
    },

    vite: {
        css: {
            preprocessorOptions: {
                scss: {
                    additionalData: `@use "~/assets/scss/global/variables.scss" as *;
                     @use "~/assets/scss/global/_mixins.scss" as *;
                     @use "~/assets/scss/global/_fonts.scss" as *;`,
                },
            },
        },
    },

    app: {
        head: {
            title: "UTN ETS GPS",
            meta: [
                {
                    name: "viewport",
                    content:
                        "width=device-width, initial-scale=1, viewport-fit=cover",
                },
            ],
        },
    },

    components: [{ path: "~/components", pathPrefix: false }],
});
