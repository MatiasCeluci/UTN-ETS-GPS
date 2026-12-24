// Feeds every game packet to the trip recorder (end-of-trip summary).
import { recordTelemetry, tripSummary } from "~/composables/TripRecorder";
import { lastTelemetryPacket } from "~/composables/EtsTelemetry";

export default defineNuxtPlugin(() => {
    const { truckCoords, fuelCapacity } = useEtsTelemetry();

    // Layout preview without the game (localStorage "tripDemo" = "1").
    try {
        if (localStorage.getItem("tripDemo") === "1") {
            const track: [number, number][] = [];
            for (let i = 0; i <= 60; i++) {
                const x = -3.7 + (5.8 * i) / 60;
                track.push([x, 40.4 + Math.sin(i / 6) * 0.25 + i * 0.008]);
            }
            tripSummary.value = {
                jobType: "cargo_market", ownTrailer: true,
                cargoName: "Instrumental médico", cargoMassT: 8,
                sourceCompany: "FLE", sourceCity: "Madrid",
                destCompany: "RT Log", destCity: "Barcelona",
                revenue: 33310, xp: 739, tolls: [59], fines: [], transport: 0,
                net: 33251, onTime: true, autoParked: true, autoLoaded: true,
                cargoDamagePct: 4.1, trailerWearPct: 10.2, distanceKm: 552,
                maxSpeed: 156, drivingMin: 303, stoppedMin: 12, restMin: 607,
                restCount: 2, fuelStops: 1, otherStops: 0, fuelUsedL: 248,
                fuelCapacity: 800, arrivalGame: "lun. 8:38 p.m.",
                deadlineGame: "mar. 5:18 a.m.", arrivalReal: "10:25 p.m.",
                realDrivingMin: 41, realStoppedMin: 6, track,
                markers: [
                    { kind: "start", coords: track[0]! },
                    { kind: "fuel", coords: track[14]! },
                    { kind: "toll", coords: track[54]!, label: "1" },
                    { kind: "end", coords: track[60]! },
                ],
                currency: "€",
            };
        }
    } catch {}
    watch(lastTelemetryPacket, (p) => {
        if (!p) return;
        try {
            recordTelemetry(
                p,
                truckCoords.value ? [truckCoords.value[0], truckCoords.value[1]] : null,
                fuelCapacity.value ?? 0,
            );
        } catch (e) {
            console.warn("[trip] record failed", e);
        }
    });
});
