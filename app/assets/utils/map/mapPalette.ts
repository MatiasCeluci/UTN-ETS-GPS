/**
 * Apple-Maps-like palette derived from the profile's main colors.
 * Works for light and dark maps: casings, halos, label and area colors
 * are picked automatically from how light the land color is.
 */
export interface MapPalette {
    isLight: boolean;
    sea: string;
    land: string;
    countryTint: string;
    countryTintOpacity: number;
    stateBorder: string;
    road: string;
    roadCasing: string;
    areas: string;
    prefabArea: string;
    prefabCompany: string;
    building: string;
    companyBuilding: string;
    labelCity: string;
    labelCapital: string;
    labelVillage: string;
    labelCountry: string;
    labelHalo: string;
    route: string;
    routeCasing: string;
}

function hexToRgb(hex: string): [number, number, number] {
    let h = (hex || "#000000").replace("#", "");
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    const n = parseInt(h.slice(0, 6), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number) {
    const c = (v: number) =>
        Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    return `#${c(r)}${c(g)}${c(b)}`;
}

export function mix(a: string, b: string, t: number) {
    const [r1, g1, b1] = hexToRgb(a);
    const [r2, g2, b2] = hexToRgb(b);
    return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

export function luminance(hex: string) {
    const [r, g, b] = hexToRgb(hex).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function getMapPalette(p: {
    backgroundColor: string;
    landColor: string;
    roadColor: string;
    routeColor: string;
    themeColor: string;
}): MapPalette {
    const isLight = luminance(p.landColor) > 0.35;
    let look = "apple";
    try {
        look = useSettings().settings.value.uiTheme === "navNight" ? "nav" : "apple";
    } catch {}

    if (look === "nav") {
        // Dedicated truck-GPS look: navy map, steel-blue roads, orange yards.
        return {
            isLight: false,
            sea: p.backgroundColor,
            land: p.landColor,
            countryTint: mix(p.landColor, "#000000", 0.08),
            countryTintOpacity: 0.35,
            stateBorder: mix(p.landColor, "#ffffff", 0.15),
            road: p.roadColor,
            roadCasing: mix(p.landColor, "#000000", 0.35),
            areas: mix(p.landColor, p.roadColor, 0.3),
            prefabArea: mix(p.landColor, p.roadColor, 0.45),
            prefabCompany: "#e9a23b",
            building: mix(p.landColor, p.roadColor, 0.5),
            companyBuilding: "#f6c57a",
            labelCity: "#e8edf5",
            labelCapital: "#ffffff",
            labelVillage: "#9fb0c8",
            labelCountry: "#8ea1bd",
            labelHalo: mix(p.landColor, "#000000", 0.4),
            route: p.routeColor,
            routeCasing: mix(p.routeColor, "#000000", 0.55),
        };
    }

    if (isLight) {
        return {
            isLight,
            sea: p.backgroundColor,
            land: p.landColor,
            countryTint: mix(p.landColor, "#000000", 0.06),
            countryTintOpacity: 0.35,
            stateBorder: "#b9b3a8",
            road: p.roadColor,
            roadCasing: mix(p.landColor, "#000000", 0.2),
            areas: mix(p.landColor, "#000000", 0.05),
            prefabArea: mix(p.landColor, "#8e7cc3", 0.12),
            prefabCompany: mix(p.landColor, "#8e7cc3", 0.22),
            building: mix(p.landColor, "#000000", 0.09),
            companyBuilding: mix(p.landColor, "#8e7cc3", 0.3),
            labelCity: "#1c1c1e",
            labelCapital: "#000000",
            labelVillage: "#5b5b60",
            labelCountry: "#7c7c82",
            labelHalo: "#ffffff",
            route: p.routeColor,
            routeCasing: mix(p.routeColor, "#000000", 0.3),
        };
    }

    return {
        isLight,
        sea: p.backgroundColor,
        land: p.landColor,
        countryTint: mix(p.landColor, "#ffffff", 0.03),
        countryTintOpacity: 0.4,
        stateBorder: mix(p.landColor, "#ffffff", 0.18),
        road: p.roadColor,
        roadCasing: mix(p.landColor, "#000000", 0.45),
        areas: mix(p.landColor, "#ffffff", 0.05),
        prefabArea: mix(p.landColor, "#ffffff", 0.07),
        prefabCompany: mix(p.landColor, p.themeColor, 0.16),
        building: mix(p.landColor, "#ffffff", 0.1),
        companyBuilding: mix(p.landColor, p.themeColor, 0.28),
        labelCity: "#f2f2f7",
        labelCapital: "#ffffff",
        labelVillage: "#a1a1aa",
        labelCountry: "#8e8e93",
        labelHalo: mix(p.landColor, "#000000", 0.35),
        route: p.routeColor,
        routeCasing: mix(p.routeColor, "#000000", 0.35),
    };
}

/** Re-applies the palette to an existing map (used when theme/colors change). */
export function applyMapPalette(map: any, pal: MapPalette) {
    const set = (layer: string, prop: string, value: any) => {
        if (map?.getLayer(layer)) map.setPaintProperty(layer, prop, value);
    };
    set("background", "background-color", pal.sea);
    set("water", "fill-color", pal.land);
    set("country-borders", "fill-color", pal.countryTint);
    set("country-borders", "fill-opacity", pal.countryTintOpacity);
    set("state-borders", "line-color", pal.stateBorder);
    set("roads-casing", "line-color", pal.roadCasing);
    set("roads", "line-color", pal.road);
    set("maparea-zones", "fill-color", pal.areas);
    set("prefab-zones", "fill-color", [
        "match",
        ["get", "color"],
        2,
        pal.prefabCompany,
        pal.prefabArea,
    ]);
    set("footprints-3d", "fill-extrusion-color", pal.building);
    set("prefab-buildings-3d", "fill-extrusion-color", pal.companyBuilding);
    for (const [layer, color] of [
        ["village-labels", pal.labelVillage],
        ["city-labels", pal.labelCity],
        ["capital-major-labels", pal.labelCapital],
        ["country-labels", pal.labelCountry],
    ] as const) {
        set(layer, "text-color", color);
        set(layer, "text-halo-color", pal.labelHalo);
    }
    set("route-line-casing", "line-color", pal.routeCasing);
    set("route-line", "line-color", pal.route);
}
