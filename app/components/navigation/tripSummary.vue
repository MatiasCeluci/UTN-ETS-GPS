<script lang="ts" setup>
// End-of-trip summary: route on a mini-map, pay, receipt, times, stops, fuel.
const { t } = useTranslations();
const { tripSummary, closeSummary } = useTripSummary();

const s = computed(() => tripSummary.value);
const timeMode = ref<"sim" | "real">("sim");

function money(v: number) {
    const cur = s.value?.currency ?? "€";
    const sign = v < 0 ? "−" : "";
    return `${sign}${cur}${Math.abs(Math.round(v)).toLocaleString("en-US")}`;
}

function dur(mins: number) {
    const v = Math.max(0, Math.round(mins));
    const h = Math.floor(v / 60);
    const m = v % 60;
    return h > 0 ? `${h} h ${m.toString().padStart(2, "0")} min` : `${m} min`;
}

const marketLabel = computed(() => {
    const map: Record<string, string> = {
        freight_market: t("nav.marketFreight"),
        cargo_market: t("nav.marketCargo"),
        external_contracts: t("nav.marketExternal"),
        external_market: t("nav.marketExternal"),
        quick_job: t("nav.marketQuick"),
    };
    return map[s.value?.jobType ?? ""] ?? t("nav.job");
});

// ---------- mini-map (SVG) ----------
const W = 400;
const H = 230;
const PAD = 34;

const proj = computed(() => {
    const pts = [
        ...(s.value?.track ?? []),
        ...(s.value?.markers ?? []).map((m) => m.coords),
    ];
    if (pts.length === 0) return null;
    let minX = Infinity,
        maxX = -Infinity,
        minY = Infinity,
        maxY = -Infinity;
    for (const [x, y] of pts) {
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
    }
    const spanX = Math.max(maxX - minX, 1e-4);
    const spanY = Math.max(maxY - minY, 1e-4);
    const scale = Math.min((W - 2 * PAD) / spanX, (H - 2 * PAD) / spanY);
    const offX = (W - spanX * scale) / 2;
    const offY = (H - spanY * scale) / 2;
    return (c: [number, number]) => [
        offX + (c[0] - minX) * scale,
        H - (offY + (c[1] - minY) * scale),
    ];
});

const trackPath = computed(() => {
    const p = proj.value;
    const tr = s.value?.track ?? [];
    if (!p || tr.length < 2) return "";
    return tr
        .map((c, i) => {
            const [x, y] = p(c);
            return `${i === 0 ? "M" : "L"}${x!.toFixed(1)},${y!.toFixed(1)}`;
        })
        .join(" ");
});

const mapMarkers = computed(() => {
    const p = proj.value;
    if (!p) return [];
    return (s.value?.markers ?? [])
        .filter((m) => ["start", "pickup", "fuel", "toll", "end"].includes(m.kind))
        .map((m) => {
            const [x, y] = p(m.coords);
            return { ...m, x: x!, y: y! };
        });
});

const startPoint = computed(() => mapMarkers.value.find((m) => m.kind === "start"));
const endPoint = computed(() => mapMarkers.value.find((m) => m.kind === "end"));

// ---------- time donut ----------
const totals = computed(() => {
    const v = s.value;
    if (!v) return { driving: 0, stopped: 0, rest: 0, total: 0 };
    if (timeMode.value === "real") {
        const driving = v.realDrivingMin;
        const stopped = v.realStoppedMin;
        return { driving, stopped, rest: 0, total: driving + stopped };
    }
    return {
        driving: v.drivingMin,
        stopped: v.stoppedMin,
        rest: v.restMin,
        total: v.drivingMin + v.stoppedMin + v.restMin,
    };
});

const CIRC = 2 * Math.PI * 34;
const donut = computed(() => {
    const tt = totals.value;
    const total = Math.max(1, tt.total);
    const d = (tt.driving / total) * CIRC;
    const st = (tt.stopped / total) * CIRC;
    const r = (tt.rest / total) * CIRC;
    return [
        { color: "#22d3ee", len: d, off: 0 },
        { color: "#94a3b8", len: st, off: -d },
        { color: "#a78bfa", len: r, off: -(d + st) },
    ];
});

function gaugeOffset(pct: number) {
    // half-circle gauge, 0..30 % mapped to full arc
    const ratio = Math.min(1, Math.max(0, pct / 30));
    return 100.5 * (1 - ratio);
}

const tanks = computed(() => {
    const v = s.value;
    if (!v || !v.fuelCapacity) return 0;
    return Math.round((v.fuelUsedL / v.fuelCapacity) * 100) / 100;
});

const consumption = computed(() => {
    const v = s.value;
    if (!v || !v.distanceKm) return 0;
    return Math.round((v.fuelUsedL / v.distanceKm) * 100);
});
</script>

<template>
    <Transition name="summary-fade">
        <div v-if="s" class="trip-summary">
            <!-- Mini-map -->
            <div class="summary-map">
                <svg :viewBox="`0 0 ${W} ${H}`" preserveAspectRatio="xMidYMid meet">
                    <defs>
                        <radialGradient id="tsGlow" cx="50%" cy="40%" r="70%">
                            <stop offset="0%" stop-color="#26324a" />
                            <stop offset="100%" stop-color="#141b29" />
                        </radialGradient>
                    </defs>
                    <rect :width="W" :height="H" fill="url(#tsGlow)" />
                    <path
                        v-if="trackPath"
                        :d="trackPath"
                        fill="none"
                        stroke="#0b5f7a"
                        stroke-width="9"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                    <path
                        v-if="trackPath"
                        :d="trackPath"
                        fill="none"
                        stroke="#22d3ee"
                        stroke-width="5"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                    <g v-for="(m, i) in mapMarkers" :key="i">
                        <template v-if="m.kind === 'start' || m.kind === 'pickup'">
                            <circle :cx="m.x" :cy="m.y" r="11" fill="#22c55e" stroke="#0f172a" stroke-width="2.5" />
                            <path :d="`M${m.x - 3.5},${m.y + 5} V${m.y - 5} L${m.x + 4.5},${m.y - 2.5} L${m.x - 3.5},${m.y}`" fill="#0f172a" />
                        </template>
                        <template v-else-if="m.kind === 'end'">
                            <circle :cx="m.x" :cy="m.y" r="12" fill="#22d3ee" stroke="#ffffff" stroke-width="2.5" />
                            <path :d="`M${m.x - 3.5},${m.y + 5.5} V${m.y - 5.5} L${m.x + 5},${m.y - 2.5} L${m.x - 3.5},${m.y + 0.5}`" fill="#0f172a" />
                        </template>
                        <template v-else-if="m.kind === 'fuel'">
                            <circle :cx="m.x" :cy="m.y" r="9" fill="#4ade80" stroke="#0f172a" stroke-width="2" />
                            <rect :x="m.x - 3" :y="m.y - 4" width="5" height="8" rx="1" fill="#0f172a" />
                        </template>
                        <template v-else-if="m.kind === 'toll'">
                            <circle :cx="m.x" :cy="m.y" r="9" fill="#f87171" stroke="#0f172a" stroke-width="2" />
                            <text :x="m.x" :y="m.y + 3.5" text-anchor="middle" font-size="10" font-weight="800" fill="#0f172a">{{ m.label }}</text>
                        </template>
                    </g>
                    <text
                        v-if="startPoint"
                        :x="startPoint.x + 16"
                        :y="startPoint.y + 5"
                        class="city-label"
                    >{{ s.sourceCity.toUpperCase() }}</text>
                    <text
                        v-if="endPoint"
                        :x="endPoint.x - 16"
                        :y="endPoint.y + 5"
                        text-anchor="end"
                        class="city-label"
                    >{{ s.destCity.toUpperCase() }}</text>
                </svg>

                <div class="summary-title">
                    <p class="kicker">
                        <Icon name="lucide:truck" class="kicker-icon" />
                        {{ marketLabel.toUpperCase() }}<template v-if="s.ownTrailer"> · {{ t("summary.ownTrailer").toUpperCase() }}</template>
                    </p>
                    <h2>{{ t("summary.title") }}</h2>
                </div>
            </div>

            <div class="summary-body">
                <!-- Pay -->
                <div class="pay-row">
                    <span class="pay">{{ money(s.revenue) }}</span>
                    <div class="pay-badges">
                        <span v-if="s.xp" class="badge xp">+{{ s.xp }} XP</span>
                        <span class="badge" :class="s.onTime ? 'ok' : 'late'">
                            {{ s.onTime ? t("summary.onTime") : t("summary.late") }}
                        </span>
                    </div>
                    <div class="mode-switch">
                        <button type="button" :class="{ on: timeMode === 'sim' }" @click="timeMode = 'sim'">SIM</button>
                        <button type="button" :class="{ on: timeMode === 'real' }" @click="timeMode = 'real'">REAL</button>
                    </div>
                </div>

                <!-- Receipt -->
                <div class="receipt">
                    <div class="receipt-head">
                        <div>
                            <p class="receipt-kicker">{{ t("summary.receipt") }}</p>
                            <p class="cargo">
                                <Icon name="lucide:truck" class="cargo-icon" />
                                {{ s.cargoName }}<template v-if="s.cargoMassT"> · {{ s.cargoMassT }} t</template>
                            </p>
                            <p class="route">
                                {{ s.sourceCompany }} ({{ s.sourceCity }}) → {{ s.destCompany }} ({{ s.destCity }})
                            </p>
                            <p v-if="s.autoParked || s.autoLoaded" class="skipped">
                                <template v-if="s.autoParked">{{ t("summary.parkSkipped") }}</template>
                                <template v-if="s.autoParked && s.autoLoaded"> · </template>
                                <template v-if="s.autoLoaded">{{ t("summary.loadSkipped") }}</template>
                            </p>
                        </div>
                        <div class="arrival">
                            <p>
                                {{ t("summary.arrival") }}
                                <strong>{{ timeMode === "sim" ? s.arrivalGame : s.arrivalReal }}</strong>
                            </p>
                            <p v-if="timeMode === 'sim'" class="muted">
                                {{ t("summary.deadline") }} {{ s.deadlineGame }}
                            </p>
                        </div>
                    </div>
                    <div class="receipt-line">
                        <span>{{ t("summary.pay") }}</span>
                        <strong>{{ money(s.revenue) }}</strong>
                    </div>
                    <div v-for="(toll, i) in s.tolls" :key="'t' + i" class="receipt-line minus">
                        <span><span class="num">{{ i + 1 }}</span> {{ t("summary.toll") }}</span>
                        <span>{{ money(-toll) }}</span>
                    </div>
                    <div v-for="(f, i) in s.fines" :key="'f' + i" class="receipt-line minus">
                        <span>{{ t("summary.fine") }}<template v-if="f.offence"> ({{ f.offence }})</template></span>
                        <span>{{ money(-f.amount) }}</span>
                    </div>
                    <div v-if="s.transport" class="receipt-line minus">
                        <span>{{ t("summary.transport") }}</span>
                        <span>{{ money(-s.transport) }}</span>
                    </div>
                    <div class="receipt-total">
                        <span>{{ t("summary.net") }}</span>
                        <strong class="stamp">{{ money(s.net) }}</strong>
                    </div>
                </div>

                <!-- Time + damage -->
                <div class="grid two">
                    <div class="card time-card">
                        <svg viewBox="0 0 80 80" class="donut">
                            <circle cx="40" cy="40" r="34" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="10" />
                            <circle
                                v-for="(seg, i) in donut"
                                :key="i"
                                cx="40"
                                cy="40"
                                r="34"
                                fill="none"
                                :stroke="seg.color"
                                stroke-width="10"
                                :stroke-dasharray="`${seg.len} ${CIRC}`"
                                :stroke-dashoffset="seg.off"
                                transform="rotate(-90 40 40)"
                            />
                        </svg>
                        <div class="time-info">
                            <p class="big">{{ dur(totals.total) }}</p>
                            <p class="muted">
                                {{ t("summary.work") }}<template v-if="timeMode === 'sim' && s.restCount"> · {{ s.restCount }} {{ t("summary.rests") }}</template>
                            </p>
                            <p class="legend"><i style="background:#22d3ee"></i>{{ t("summary.driving") }}<span>{{ dur(totals.driving) }}</span></p>
                            <p class="legend"><i style="background:#94a3b8"></i>{{ t("summary.stopped") }}<span>{{ dur(totals.stopped) }}</span></p>
                            <p v-if="timeMode === 'sim'" class="legend"><i style="background:#a78bfa"></i>{{ t("summary.restsTitle") }}<span>{{ dur(totals.rest) }}</span></p>
                        </div>
                    </div>

                    <div class="card gauges">
                        <div class="gauge">
                            <svg viewBox="0 0 80 46">
                                <path d="M8,40 A32,32 0 0 1 72,40" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8" stroke-linecap="round" />
                                <path d="M8,40 A32,32 0 0 1 72,40" fill="none" stroke="#4ade80" stroke-width="8" stroke-linecap="round" stroke-dasharray="100.5" :stroke-dashoffset="gaugeOffset(s.cargoDamagePct)" />
                                <text x="40" y="39" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">{{ s.cargoDamagePct }} %</text>
                            </svg>
                            <p>{{ t("summary.cargoDamage") }}</p>
                        </div>
                        <div class="gauge">
                            <svg viewBox="0 0 80 46">
                                <path d="M8,40 A32,32 0 0 1 72,40" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="8" stroke-linecap="round" />
                                <path d="M8,40 A32,32 0 0 1 72,40" fill="none" stroke="#f87171" stroke-width="8" stroke-linecap="round" stroke-dasharray="100.5" :stroke-dashoffset="gaugeOffset(s.trailerWearPct)" />
                                <text x="40" y="39" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">+{{ s.trailerWearPct }} %</text>
                            </svg>
                            <p>{{ t("summary.trailerWear") }}</p>
                        </div>
                    </div>
                </div>

                <!-- Distance, stops, fuel -->
                <div class="grid three">
                    <div class="card">
                        <p class="stat"><Icon name="lucide:milestone" class="stat-icon" /><span><strong>{{ s.distanceKm }} km</strong><small>{{ t("summary.traveled") }}</small></span></p>
                        <p class="stat"><Icon name="lucide:gauge" class="stat-icon" /><span><strong>{{ s.maxSpeed }} km/h</strong><small>{{ t("summary.maxSpeed") }}</small></span></p>
                    </div>
                    <div class="card">
                        <p class="big">{{ s.restCount + s.fuelStops + s.otherStops }} {{ t("summary.stops") }}</p>
                        <p class="stop-row rest"><Icon name="lucide:bed" />{{ t("summary.rest") }}<span>{{ s.restCount }}</span></p>
                        <p class="stop-row fuel"><Icon name="lucide:fuel" />{{ t("nav.fuel") }}<span>{{ s.fuelStops }}</span></p>
                        <p class="stop-row other"><Icon name="lucide:circle-pause" />{{ t("summary.other") }}<span>{{ s.otherStops }}</span></p>
                    </div>
                    <div class="card">
                        <div class="tank"><span :style="{ width: `${Math.min(100, tanks * 100)}%` }"></span></div>
                        <p class="big">{{ tanks }} {{ t("summary.tanks") }}</p>
                        <p class="muted">{{ s.fuelUsedL }} L<template v-if="consumption"> · {{ consumption }} L/100 km</template></p>
                    </div>
                </div>
            </div>

            <div class="summary-footer">
                <button type="button" class="continue-btn" @click="closeSummary">
                    {{ t("summary.continue") }}
                </button>
            </div>
        </div>
    </Transition>
</template>

<style lang="scss" scoped>
.trip-summary {
    position: fixed;
    inset: 0;
    z-index: 9000;
    display: flex;
    flex-direction: column;
    background: #161d2b;
    color: #ffffff;
    overflow-y: auto;
    font-variant-numeric: tabular-nums;
}

.summary-map {
    position: relative;
    flex-shrink: 0;

    svg {
        display: block;
        width: 100%;
        max-height: 42vh;
    }

    .city-label {
        fill: #e2e8f0;
        font-size: 13px;
        font-weight: 800;
        paint-order: stroke;
        stroke: #141b29;
        stroke-width: 4px;
    }
}

.summary-title {
    position: absolute;
    top: max(1.6rem, env(safe-area-inset-top));
    left: 1.8rem;

    .kicker {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: rgba(255, 255, 255, 0.6);
        font-size: 1.15rem;
        font-weight: 800;
        letter-spacing: 0.04em;
    }

    .kicker-icon {
        width: 1.4rem;
        height: 1.4rem;
    }

    h2 {
        margin-top: 0.2rem;
        font-size: 2.6rem;
        font-weight: 800;
    }
}

.summary-body {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
    padding: 0 1.4rem 1.4rem;
}

.pay-row {
    display: flex;
    align-items: center;
    gap: 1rem;

    .pay {
        color: #22d3ee;
        font-size: 4.6rem;
        font-weight: 300;
        line-height: 1;
    }
}

.pay-badges {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
}

.badge {
    white-space: nowrap;
    padding: 0.2rem 0.9rem;
    border-radius: 999px;
    font-size: 1.3rem;
    font-weight: 700;

    &.xp {
        background: rgba(34, 211, 238, 0.15);
        color: #67e8f9;
    }

    &.ok {
        background: rgba(34, 197, 94, 0.18);
        color: #86efac;
    }

    &.late {
        background: rgba(239, 68, 68, 0.18);
        color: #fca5a5;
    }
}

.mode-switch {
    margin-left: auto;
    align-self: flex-end;
    display: flex;
    gap: 0.4rem;

    button {
        padding: 0.3rem 0.8rem;
        border-radius: 6px;
        border: 1px solid rgba(255, 255, 255, 0.25);
        background: transparent;
        color: rgba(255, 255, 255, 0.7);
        font-size: 1.2rem;
        font-weight: 800;
        cursor: pointer;

        &.on {
            background: #b7791f;
            border-color: #f5b301;
            color: #fde68a;
        }
    }
}

.receipt {
    padding: 1.4rem 1.6rem;
    background:
        radial-gradient(circle at 20% 10%, rgba(255, 255, 255, 0.15), transparent 60%),
        #d9c9a3;
    color: #2a2418;
    border-top: 3px dotted #2a2418;
    border-bottom: 3px dotted #2a2418;
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
    font-size: 1.35rem;
}

.receipt-head {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding-bottom: 0.8rem;
    border-bottom: 1px dashed rgba(42, 36, 24, 0.4);

    .receipt-kicker {
        font-size: 1.05rem;
        font-weight: 800;
        letter-spacing: 0.05em;
    }

    .cargo {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        margin-top: 0.2rem;
        font-size: 1.7rem;
        font-weight: 800;
    }

    .cargo-icon {
        width: 1.6rem;
        height: 1.6rem;
    }

    .route,
    .skipped {
        margin-top: 0.2rem;
        font-size: 1.25rem;
    }

    .arrival {
        text-align: right;
        font-size: 1.2rem;

        .muted {
            margin-top: 0.3rem;
            opacity: 0.75;
        }
    }
}

.receipt-line,
.receipt-total {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.6rem 0;
    border-bottom: 1px dashed rgba(42, 36, 24, 0.35);

    &.minus span:last-child {
        color: #9b1c1c;
    }

    .num {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 1.6rem;
        height: 1.6rem;
        border-radius: 50%;
        border: 1px solid #9b1c1c;
        color: #9b1c1c;
        font-size: 0.95rem;
        font-weight: 800;
    }
}

.receipt-total {
    border-bottom: none;
    border-top: 2px solid #2a2418;
    font-size: 1.9rem;
    font-weight: 800;

    .stamp {
        padding: 0.1rem 0.6rem;
        border: 2px solid #1e3a8a;
        border-radius: 6px;
        color: #1e3a8a;
        transform: rotate(-1.5deg);
    }
}

.grid {
    display: grid;
    gap: 1rem;

    &.two {
        grid-template-columns: 1fr 1fr;
    }

    &.three {
        grid-template-columns: 1fr 1fr 1fr;
    }
}

.card {
    padding: 1.2rem;
    border-radius: 14px;
    background: #1f2738;
    font-size: 1.25rem;

    .big {
        font-size: 1.9rem;
        font-weight: 800;
    }

    .muted {
        color: rgba(255, 255, 255, 0.55);
    }
}

.time-card {
    display: flex;
    align-items: center;
    gap: 1rem;

    .donut {
        width: 7rem;
        height: 7rem;
        flex-shrink: 0;
    }

    .time-info {
        flex: 1;
        min-width: 0;
    }

    .legend {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        font-size: 1.15rem;

        i {
            width: 0.7rem;
            height: 0.7rem;
            border-radius: 50%;
        }

        span {
            margin-left: auto;
            white-space: nowrap;
        }
    }
}

.gauges {
    display: flex;
    justify-content: space-around;
    align-items: center;
    text-align: center;

    .gauge svg {
        width: 8rem;
    }

    p {
        color: rgba(255, 255, 255, 0.7);
        font-size: 1.15rem;
    }
}

.stat {
    display: flex;
    align-items: center;
    gap: 0.8rem;

    & + & {
        margin-top: 0.8rem;
    }

    .stat-icon {
        width: 2rem;
        height: 2rem;
        color: rgba(255, 255, 255, 0.7);
    }

    span {
        display: flex;
        flex-direction: column;
    }

    strong {
        font-size: 1.7rem;
    }

    small {
        color: rgba(255, 255, 255, 0.55);
        font-size: 1.1rem;
    }
}

.stop-row {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    margin-top: 0.3rem;

    span {
        margin-left: auto;
        font-weight: 800;
    }

    &.rest {
        color: #c4b5fd;
    }

    &.fuel {
        color: #86efac;
    }

    &.other {
        color: rgba(255, 255, 255, 0.45);
    }
}

.tank {
    width: 4.2rem;
    height: 2rem;
    border: 2px solid rgba(255, 255, 255, 0.6);
    border-radius: 6px;
    overflow: hidden;
    margin-bottom: 0.6rem;

    span {
        display: block;
        height: 100%;
        background: #22d3ee;
    }
}

.summary-footer {
    position: sticky;
    bottom: 0;
    padding: 1.2rem 1.4rem calc(1.2rem + env(safe-area-inset-bottom));
    background: linear-gradient(transparent, #161d2b 30%);
}

.continue-btn {
    width: 100%;
    padding: 1.4rem;
    border: none;
    border-radius: 14px;
    background: #2f8cf0;
    color: #ffffff;
    font-size: 1.9rem;
    font-weight: 800;
    cursor: pointer;
}

@media (max-width: 560px) {
    .grid.two {
        grid-template-columns: 1fr;
    }

    .grid.three {
        grid-template-columns: 1fr 1fr;

        .card:first-child {
            grid-column: 1 / -1;
            display: flex;
            justify-content: space-around;

            .stat + .stat {
                margin-top: 0;
            }
        }
    }

    .pay-row .pay {
        font-size: 3.8rem;
    }

    .stat strong {
        white-space: nowrap;
    }
}

@media (orientation: landscape) and (min-width: 900px) {
    .summary-body {
        max-width: 90rem;
        margin: 0 auto;
    }
}

.summary-fade-enter-active,
.summary-fade-leave-active {
    transition: opacity 0.3s ease;
}

.summary-fade-enter-from,
.summary-fade-leave-to {
    opacity: 0;
}
</style>
