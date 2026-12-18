import { darkenColor, lightenColor } from "~/assets/utils/shared/colors";

export const generateTruckIcon = (
    arrowColor: string,
    discColor: string,
    discEnabled: boolean,
): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const dark = darkenColor(arrowColor, 0.05);

        // Scale by 3 for perfectly crisp rendering on Retina/high-DPI displays
        const scale = 3;
        const size = 40;

        // Blue disc with white ring and white arrow (dedicated-GPS look).
        const disc = discEnabled ? arrowColor : "transparent";
        const discDark = darkenColor(arrowColor, 0.25);
        void dark;
        void discColor;
        const svgString = `
            <svg width="${size * scale}" height="${size * scale}" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <radialGradient id="g" cx="50%" cy="35%" r="70%">
                        <stop offset="0%" stop-color="${disc}"/>
                        <stop offset="100%" stop-color="${discEnabled ? discDark : "transparent"}"/>
                    </radialGradient>
                    <filter id="s" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow dx="0" dy="1.5" stdDeviation="1.6" flood-color="#000" flood-opacity="0.45"/>
                    </filter>
                </defs>
                <g filter="url(#s)">
                    <circle cx="32" cy="32" r="27" fill="url(#g)" stroke="#ffffff" stroke-width="4"/>
                    <path d="M32 14 L44.5 42.5 L32 36.5 L19.5 42.5 Z" fill="#ffffff" stroke="#ffffff" stroke-width="2.5" stroke-linejoin="round"/>
                </g>
            </svg>
        `;

        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src =
            "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString);
    });
};

export const generateDestinationIcon = (
    baseColor: string,
): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const dark = darkenColor(baseColor, 0.2);
        const lightInner = lightenColor(baseColor, 0.05);

        // Also scale the destination pin so it perfectly matches the crispness of the truck
        const scale = 3;
        const width = 28;
        const height = 36;

        const svgString = `
        <svg width="${width * scale}" height="${
            height * scale
        }" viewBox="-4 -4 40 50" fill="none" xmlns="http://www.w3.org/2000/svg">
            <defs>
                <filter id="pin-shadow" x="-30%" y="-30%" width="160%" height="160%">
                    <feDropShadow dx="0" dy="4" stdDeviation="3" flood-color="#000000" flood-opacity="0.25"/>
                </filter>
            </defs>
            <g filter="url(#pin-shadow)">
                <path d="M16 42 C16 42 32 26 32 16 C32 7.6 24.837 0 16 0 C7.6 0 0 7.6 0 16 C0 26 16 42 16 42 Z" fill="${lightInner}" />
                
                <!-- Middle Darker Ring -->
                <circle cx="16" cy="16" r="11" fill="${dark}" />
                
                <!-- Innermost White Circle -->
                <circle cx="16" cy="16" r="4.5" fill="#fafafa" />
            </g>
        </svg>`;

        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src =
            "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svgString);
    });
};
