// Generates synthetic .fit runs for smoke-testing the TissueLoad .fit import.
// Usage: node scripts/make_sample_fit.mjs [outDir]
import { mkdirSync, writeFileSync } from "node:fs";
import { Encoder, Profile } from "../web/tissue-load/vendor/garmin-fitsdk/src/index.js";

export function makeRun({ start, km, paceMinKm, cadenceRpm = 85, ascentM = 0, descentM = 0, sport = "running" }) {
  const enc = new Encoder();
  const t0 = new Date(start);
  const totalSec = Math.round(km * paceMinKm * 60);
  const speed = 1000 / (paceMinKm * 60);
  enc.onMesg(Profile.MesgNum.FILE_ID, { type: "activity", manufacturer: "development", product: 0, timeCreated: t0, serialNumber: 1 });
  const step = 30;
  for (let t = 0; t <= totalSec; t += step) {
    enc.onMesg(Profile.MesgNum.RECORD, {
      timestamp: new Date(t0.getTime() + t * 1000),
      distance: t * speed,
      enhancedSpeed: speed,
      enhancedAltitude: 100 + (ascentM - descentM) * (t / totalSec),
      cadence: cadenceRpm,
      heartRate: 145,
    });
  }
  enc.onMesg(Profile.MesgNum.SESSION, {
    timestamp: new Date(t0.getTime() + totalSec * 1000),
    startTime: t0,
    totalElapsedTime: totalSec,
    totalTimerTime: totalSec,
    totalDistance: km * 1000,
    sport,
    subSport: "generic",
    avgSpeed: speed,
    avgCadence: cadenceRpm,
    totalAscent: ascentM,
    totalDescent: descentM,
  });
  return enc.close();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2] || "fixtures/fit";
  mkdirSync(out, { recursive: true });
  // Four easy runs (longest 8.5 km) then a 12 km run: about +41% vs the 30-day longest.
  const runs = [
    ["2026-11-02T07:00:00Z", 8, 6.0, 84],
    ["2026-11-06T07:00:00Z", 6, 5.9, 85],
    ["2026-11-10T07:00:00Z", 8.5, 6.1, 84],
    ["2026-11-15T07:00:00Z", 7, 5.4, 87, 60, 10],
    ["2026-11-22T07:00:00Z", 12, 5.8, 85, 40, 300],
  ];
  runs.forEach(([start, km, pace, cad, up = 0, down = 0], i) => {
    writeFileSync(`${out}/sample-run-${i + 1}.fit`, makeRun({ start, km, paceMinKm: pace, cadenceRpm: cad, ascentM: up, descentM: down }));
  });
  writeFileSync(`${out}/sample-bike.fit`, makeRun({ start: "2026-11-20T07:00:00Z", km: 30, paceMinKm: 2.2, sport: "cycling" }));
  console.log(`wrote ${runs.length + 1} files to ${out}`);
}
