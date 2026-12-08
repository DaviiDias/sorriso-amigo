import test from "node:test";
import assert from "node:assert/strict";
import { getChecklistStats } from "../src/services/checklist-store.js";

function queryWithRows(rows) {
  return async () => ({ rows, rowCount: rows.length });
}

async function statsFor(rows, month = "2026-02") {
  return getChecklistStats(queryWithRows(rows), 7, month);
}

test("stats returns zero independent resistance days when no records exist", async () => {
  const stats = await statsFor([]);

  assert.equal(stats.entries, 0);
  assert.deepEqual(stats.resistance, { none: 0, light: 0, moderate: 0, severe: 0 });
  assert.deepEqual(stats.caregiverResistance, { none: 0, light: 0, moderate: 0, severe: 0 });
});

test("stats does not count none or light resistance as high resistance days", async () => {
  const stats = await statsFor([
    { brushing_morning: false, brushing_afternoon: false, brushing_night: false, resistance_level: "none", caregiver_resistance_level: "light" },
    { brushing_morning: false, brushing_afternoon: false, brushing_night: false, resistance_level: "light", caregiver_resistance_level: "none" }
  ]);

  assert.equal(stats.resistance.moderate + stats.resistance.severe, 0);
  assert.equal(stats.caregiverResistance.moderate + stats.caregiverResistance.severe, 0);
});

test("stats counts moderate and severe days independently for person and caregiver", async () => {
  const stats = await statsFor([
    { brushing_morning: true, brushing_afternoon: true, brushing_night: true, resistance_level: "moderate", caregiver_resistance_level: "severe" },
    { brushing_morning: false, brushing_afternoon: false, brushing_night: false, resistance_level: "severe", caregiver_resistance_level: "moderate" },
    { brushing_morning: false, brushing_afternoon: false, brushing_night: false, resistance_level: "none", caregiver_resistance_level: "none" }
  ]);

  assert.deepEqual(stats.resistance, { none: 1, light: 0, moderate: 1, severe: 1 });
  assert.deepEqual(stats.caregiverResistance, { none: 1, light: 0, moderate: 1, severe: 1 });
  assert.equal(stats.entries, 3);
});

test("stats treats absent or null caregiver resistance as not informed, not none", async () => {
  const stats = await statsFor([
    { brushing_morning: false, brushing_afternoon: false, brushing_night: false, resistance_level: "moderate", caregiver_resistance_level: null },
    { brushing_morning: false, brushing_afternoon: false, brushing_night: false, resistance_level: "severe" }
  ]);

  assert.equal(stats.resistance.moderate + stats.resistance.severe, 2);
  assert.deepEqual(stats.caregiverResistance, { none: 0, light: 0, moderate: 0, severe: 0 });
});

test("one row with both people resistant remains one entry and one day per person", async () => {
  const stats = await statsFor([
    { brushing_morning: true, brushing_afternoon: true, brushing_night: true, resistance_level: "severe", caregiver_resistance_level: "severe" }
  ]);

  assert.equal(stats.entries, 1);
  assert.equal(stats.resistance.severe, 1);
  assert.equal(stats.caregiverResistance.severe, 1);
  assert.equal(stats.completedBrushings, 3);
});

test("stats query receives the selected month bounds", async () => {
  let receivedParams;
  const query = async (_sql, params) => {
    receivedParams = params;
    return { rows: [], rowCount: 0 };
  };

  const stats = await getChecklistStats(query, 7, "2024-02");

  assert.equal(stats.month, "2024-02");
  assert.deepEqual(receivedParams, [7, "2024-02-01", "2024-02-29"]);
});
