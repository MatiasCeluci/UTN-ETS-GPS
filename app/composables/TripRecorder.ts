/**
 * Records a job while you drive it and builds the end-of-trip summary
 * (route drawn on a mini-map, pay, tolls, times, stops, fuel, damage).
 */
import type { TelemetryPacket } from "~/types/telemetry";

export interface TripMarker {
    kind: "start" | "pickup" | "fuel" | "rest" | "toll" | "fine" | "end";
    coords: [number, number];
    label?: string;
}

interface TripState {
    active: boolean;
    jobKey: string;
    jobType: string;
    cargoName: string;
    cargoMass: number;
    sourceCompany: string;
    sourceCity: string;
    destCompany: string;
    destCity: string;
    income: number;
    game: string;
    track: [number, number][];
    markers: TripMarker[];
    drivingMin: number;
    stoppedMin: number;
    restMin: number;
    restCount: number;
    fuelStops: number;
    otherStops: number;
    maxSpeed: number;
    fuelUsed: number;
    startOdometer: number;
    lastOdometer: number;
    tolls: number[];
    fines: { amount: number; offence: string }[];
    transport: number;
    startTrailerWear: number;
    lastTrailerWear: number;
    lastGameMin: number | null;
    lastFuel: number | null;
    lastRemaining: number;
    stoppedSince: number | null;
    realStart: number;
    realDrivingMs: number;
    realStoppedMs: number;
    lastRealTs: number | null;
}

export interface TripSummary {
    jobType: string;
    ownTrailer: boolean;
    cargoName: string;
    cargoMassT: number;
    sourceCompany: string;
    sourceCity: string;
    destCompany: string;
    destCity: string;
    revenue: number;
    xp: number;
    tolls: number[];
    fines: { amount: number; offence: string }[];
    transport: number;
    net: number;
    onTime: boolean;
    autoParked: boolean;
    autoLoaded: boolean;
    cargoDamagePct: number;
    trailerWearPct: number;
    distanceKm: number;
    maxSpeed: number;
    drivingMin: number;
    stoppedMin: number;
    restMin: number;
    restCount: number;
    fuelStops: number;
    otherStops: number;
    fuelUsedL: number;
    fuelCapacity: number;
    arrivalGame: string;
    deadlineGame: string;
    arrivalReal: string;
    realDrivingMin: number;
    realStoppedMin: number;
    track: [number, number][];
    markers: TripMarker[];
    currency: string;
}

const STORE_KEY = "utn-trip-recorder";

const blank = (): TripState => ({
    active: false,
    jobKey: "",
    jobType: "",
    cargoName: "",
    cargoMass: 0,
    sourceCompany: "",
    sourceCity: "",
    destCompany: "",
    destCity: "",
    income: 0,
    game: "ets2",
    track: [],
    markers: [],
    drivingMin: 0,
    stoppedMin: 0,
    restMin: 0,
    restCount: 0,
    fuelStops: 0,
    otherStops: 0,
    maxSpeed: 0,
    fuelUsed: 0,
    startOdometer: 0,
    lastOdometer: 0,
    tolls: [],
    fines: [],
    transport: 0,
    startTrailerWear: 0,
    lastTrailerWear: 0,
    lastGameMin: null,
    lastFuel: null,
    lastRemaining: 0,
    stoppedSince: null,
    realStart: Date.now(),
    realDrivingMs: 0,
    realStoppedMs: 0,
    lastRealTs: null,
});

const state: TripState = (() => {
    try {
        if (typeof localStorage === "undefined") return blank();
        const raw = localStorage.getItem(STORE_KEY);
        if (raw) return { ...blank(), ...JSON.parse(raw) };
    } catch {}
    return blank();
})();

export const tripSummary = ref<TripSummary | null>(null);

let lastSave = 0;
function save(force = false) {
    if (!force && Date.now() - lastSave < 20000) return;
    lastSave = Date.now();
    try {
        localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {}
}

function weekMinutes(iso: string): number | null {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    return d.getUTCDay() * 1440 + d.getUTCHours() * 60 + d.getUTCMinutes();
}

function absMinutes(iso: string): number | null {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    return Math.floor(d.getTime() / 60000);
}

const DAYS_ES = ["dom.", "lun.", "mar.", "mié.", "jue.", "vie.", "sáb."];
function fmtGameClock(totalMin: number) {
    const t = ((Math.round(totalMin) % 10080) + 10080) % 10080;
    const di = Math.floor(t / 1440);
    const h = Math.floor((t % 1440) / 60);
    const m = t % 60;
    const suffix = h >= 12 ? "p.m." : "a.m.";
    const hh = h % 12 === 0 ? 12 : h % 12;
    return `${DAYS_ES[di]} ${hh}:${m.toString().padStart(2, "0")} ${suffix}`;
}

function trailerWear(p: TelemetryPacket) {
    const d = p.trailers?.[0]?.damage as any;
    if (!d) return 0;
    const parts = [d.chassis, d.wheels, d.body, d.cargo]
        .map(Number)
        .filter((n) => !isNaN(n));
    return parts.length ? Math.max(Number(d.chassis) || 0, Number(d.wheels) || 0) : 0;
}

function dist2(a: [number, number], b: [number, number]) {
    const dx = a[0] - b[0];
    const dy = a[1] - b[1];
    return dx * dx + dy * dy;
}

let prevTollFlag = false;
let prevFineFlag = false;
let prevFerryFlag = false;
let prevTrainFlag = false;
let prevDelivered = false;
let prevCancelled = false;
let prevLoaded: boolean | undefined = undefined;

function startTrip(p: TelemetryPacket, coords: [number, number] | null) {
    Object.assign(state, blank());
    state.active = true;
    state.jobKey = `${p.job.citySourceId}|${p.job.companySourceId}|${p.job.cityDestinationId}|${p.job.companyDestinationId}|${p.job.cargo?.name}`;
    state.jobType = p.job.jobType;
    state.cargoName = p.job.cargo?.name ?? "";
    state.cargoMass = p.job.cargo?.mass ?? 0;
    state.sourceCompany = p.job.companySource;
    state.sourceCity = p.job.citySource;
    state.destCompany = p.job.companyDestination;
    state.destCity = p.job.cityDestination;
    state.income = p.job.income ?? 0;
    state.game = String(p.game).toLowerCase();
    state.startOdometer = p.truck.current.dashboard.odometer ?? 0;
    state.lastOdometer = state.startOdometer;
    state.startTrailerWear = trailerWear(p);
    state.lastTrailerWear = state.startTrailerWear;
    state.lastGameMin = absMinutes(p.common.gameTime);
    state.lastFuel = p.truck.current.dashboard.fuelAmount;
    state.realStart = Date.now();
    if (coords) {
        state.track.push(coords);
        state.markers.push({ kind: "start", coords });
    }
    save(true);
}

/** Call with every packet. */
export function recordTelemetry(
    p: TelemetryPacket,
    coords: [number, number] | null,
    fuelCapacity: number,
) {
    if (!p?.job || p.paused) {
        state.lastRealTs = null;
        return;
    }

    const onJob =
        p.specialEvents?.onJob ||
        (!!p.job.citySourceId && !!p.job.cityDestinationId && p.job.cargoLoaded === false);
    const jobKey = `${p.job.citySourceId}|${p.job.companySourceId}|${p.job.cityDestinationId}|${p.job.companyDestinationId}|${p.job.cargo?.name}`;

    // Delivery: build the summary from the game's delivery data.
    const delivered = !!p.specialEvents?.jobDelivered;
    if (delivered && !prevDelivered && state.active) {
        finishTrip(p, coords, fuelCapacity);
    }
    prevDelivered = delivered;

    const cancelled = !!p.specialEvents?.jobCancelled;
    if (cancelled && !prevCancelled) {
        Object.assign(state, blank());
        save(true);
    }
    prevCancelled = cancelled;

    if (!onJob) return;
    if (!state.active || state.jobKey !== jobKey) {
        startTrip(p, coords);
    }

    const dash = p.truck.current.dashboard;
    const speed = Math.abs(dash.speedKph ?? 0);
    state.maxSpeed = Math.max(state.maxSpeed, speed);
    state.lastOdometer = dash.odometer ?? state.lastOdometer;
    state.lastTrailerWear = trailerWear(p);
    state.lastRemaining = p.job.remainingDeliveryTime ?? state.lastRemaining;

    // Track (keep it light: a point every ~0.003°).
    if (coords) {
        const last = state.track[state.track.length - 1];
        if (!last || dist2(last, coords) > 9e-6) {
            state.track.push(coords);
            if (state.track.length > 3000) {
                state.track = state.track.filter((_, i) => i % 2 === 0);
            }
        }
    }

    // Picked up the cargo.
    if (prevLoaded === false && p.job.cargoLoaded === true && coords) {
        state.markers.push({ kind: "pickup", coords });
    }
    prevLoaded = p.job.cargoLoaded;

    // Game time: driving / stopped / rest (a big jump in game time = sleeping).
    const gm = absMinutes(p.common.gameTime);
    if (gm !== null && state.lastGameMin !== null) {
        const dGame = gm - state.lastGameMin;
        if (dGame >= 45) {
            state.restMin += dGame;
            state.restCount++;
            if (coords) state.markers.push({ kind: "rest", coords });
        } else if (dGame > 0) {
            if (speed > 3) state.drivingMin += dGame;
            else state.stoppedMin += dGame;
        }
    }
    state.lastGameMin = gm;

    // Real time spent.
    const now = Date.now();
    if (state.lastRealTs !== null) {
        const dt = Math.min(now - state.lastRealTs, 5000);
        if (speed > 3) state.realDrivingMs += dt;
        else state.realStoppedMs += dt;
    }
    state.lastRealTs = now;

    // Fuel: drops are consumption, jumps are refuels.
    const fuel = dash.fuelAmount;
    if (state.lastFuel !== null && fuel !== undefined) {
        const d = fuel - state.lastFuel;
        if (d < 0 && d > -50) state.fuelUsed += -d;
        if (d > 5) {
            state.fuelStops++;
            if (coords) state.markers.push({ kind: "fuel", coords });
        }
    }
    state.lastFuel = fuel ?? state.lastFuel;

    // Long stops that aren't fuel or rest.
    if (speed <= 1) {
        if (state.stoppedSince === null) state.stoppedSince = gm ?? null;
    } else if (state.stoppedSince !== null && gm !== null) {
        if (gm - state.stoppedSince >= 15 && gm - state.stoppedSince < 45) {
            state.otherStops++;
        }
        state.stoppedSince = null;
    }

    // Tolls, fines, ferries and trains (edge-triggered events).
    const ev = p.specialEvents ?? ({} as any);
    const gp = (p as any).gamePlayEvents ?? {};
    if (ev.tollgate && !prevTollFlag) {
        const amount = Number(gp.tollgatePayment) || 0;
        if (amount > 0) {
            state.tolls.push(amount);
            if (coords) {
                state.markers.push({
                    kind: "toll",
                    coords,
                    label: `${state.tolls.length}`,
                });
            }
        }
    }
    prevTollFlag = !!ev.tollgate;
    if (ev.fined && !prevFineFlag) {
        const amount = Number(gp.finedData?.payAmount) || 0;
        if (amount > 0) {
            state.fines.push({ amount, offence: String(gp.finedData?.offence ?? "") });
            if (coords) state.markers.push({ kind: "fine", coords });
        }
    }
    prevFineFlag = !!ev.fined;
    if (ev.ferry && !prevFerryFlag) state.transport += Number(gp.ferryData?.payAmount) || 0;
    prevFerryFlag = !!ev.ferry;
    if (ev.train && !prevTrainFlag) state.transport += Number(gp.trainData?.payAmount) || 0;
    prevTrainFlag = !!ev.train;

    save();
}

function finishTrip(
    p: TelemetryPacket,
    coords: [number, number] | null,
    fuelCapacity: number,
) {
    const del = (p as any).gamePlayEvents?.jobDelivered ?? {};
    if (coords) state.markers.push({ kind: "end", coords });

    const revenue = Number(del.revenue) || state.income || 0;
    const tollTotal = state.tolls.reduce((a, b) => a + b, 0);
    const fineTotal = state.fines.reduce((a, b) => a + b.amount, 0);
    const odoKm = Math.max(0, state.lastOdometer - state.startOdometer);
    const distanceKm = Number(del.distanceKm) || odoKm;
    const gm = weekMinutes(p.common.gameTime) ?? 0;
    const now = new Date();
    const hh = now.getHours();
    const realClock = `${hh % 12 === 0 ? 12 : hh % 12}:${now
        .getMinutes()
        .toString()
        .padStart(2, "0")} ${hh >= 12 ? "p.m." : "a.m."}`;

    tripSummary.value = {
        jobType: state.jobType,
        ownTrailer: state.jobType === "cargo_market",
        cargoName: state.cargoName,
        cargoMassT: Math.round((state.cargoMass / 1000) * 10) / 10,
        sourceCompany: state.sourceCompany,
        sourceCity: state.sourceCity,
        destCompany: state.destCompany,
        destCity: state.destCity,
        revenue,
        xp: Number(del.earnedXp) || 0,
        tolls: [...state.tolls],
        fines: [...state.fines],
        transport: state.transport,
        net: revenue - tollTotal - fineTotal - state.transport,
        onTime: state.lastRemaining >= 0,
        autoParked: !!del.autoParker,
        autoLoaded: !!del.autoLoaded,
        cargoDamagePct: Math.round((Number(del.cargoDamage) || 0) * 1000) / 10,
        trailerWearPct:
            Math.round(Math.max(0, state.lastTrailerWear - state.startTrailerWear) * 1000) / 10,
        distanceKm: Math.round(distanceKm),
        maxSpeed: Math.round(state.maxSpeed),
        drivingMin: Math.round(state.drivingMin),
        stoppedMin: Math.round(state.stoppedMin),
        restMin: Math.round(state.restMin),
        restCount: state.restCount,
        fuelStops: state.fuelStops,
        otherStops: state.otherStops,
        fuelUsedL: Math.round(state.fuelUsed),
        fuelCapacity,
        arrivalGame: fmtGameClock(gm),
        deadlineGame: fmtGameClock(gm + Math.max(0, state.lastRemaining)),
        arrivalReal: realClock,
        realDrivingMin: Math.round(state.realDrivingMs / 60000),
        realStoppedMin: Math.round(state.realStoppedMs / 60000),
        track: [...state.track],
        markers: [...state.markers],
        currency: state.game === "ats" ? "$" : "€",
    };

    Object.assign(state, blank());
    save(true);
}

export function useTripSummary() {
    return {
        tripSummary,
        closeSummary: () => (tripSummary.value = null),
    };
}
