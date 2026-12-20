import { test } from "node:test";
import assert from "node:assert/strict";
import { compress } from "../src/compression.js";
import { createPair, loadPair } from "../src/loadCycle.js";

// Wie in E2.1: 1 nm, 10⁻⁴ Pa und 0,01 N decken Rundungsfehler der
// Dreiecksrechnung sowie der vielen kleinen Lastschritte ab.
function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " statt " + expected);
}

test("Elastic response matches the two E2.1 meshes, including separation", () => {
  let pair = createPair({ yieldA: null, yieldB: null });
  for (const approach of [3, 9, 1, 0, -0.5]) {
    const reference = compress({ approach });
    pair = loadPair(pair, approach);
    near(pair.A.shortening, reference.A.shortening);
    near(pair.B.shortening, reference.B.shortening);
    near(pair.pressure, reference.pressure, 1e-4);
    near(pair.force, reference.B.force, 0.01);
    near(pair.force, -reference.A.force, 0.01);
    near(pair.gap, reference.gap);
    assert.equal(pair.permanent, 0);
  }
});

test("Reaching the initial yield pressure leaves no trace", () => {
  const edge = loadPair(createPair(), 2);
  near(edge.pressure, 4e6, 1e-4);
  near(edge.permanent, 0);
  near(loadPair(edge, 0).gap, 0);
});

test("Holding 3 m, releasing pressure and returning to zero drive are distinct", () => {
  const start = createPair();
  const peak = loadPair(start, 3);
  near(peak.pressure, 5e6, 1e-4);
  near(peak.A.permanent, 0.5);
  near(peak.B.permanent, 0);
  near(peak.elastic, 2.5);
  const held = loadPair(peak, 3);
  near(held.pressure, 5e6, 1e-4);
  const released = loadPair(held, held.permanent);
  near(released.gap, 0);
  near(released.pressure, 0, 1e-4);
  near(released.elastic, 0);
  near(released.permanent, 0.5);
  const open = loadPair(released, 0);
  near(open.gap, 0.5);
  near(open.pressure, 0, 1e-4);
  near(open.A.shortening, 0.5);
  near(start.A.permanent, 0);
});

test("Reloading after a saved state remembers the peak without counting it twice", () => {
  const old = loadPair(loadPair(createPair(), 3), 0);
  const sameDrive = loadPair(JSON.parse(JSON.stringify(old)), 1);
  near(sameDrive.pressure, 1e6, 1e-4);
  near(loadPair(createPair(), 1).pressure, 2e6, 1e-4);
  let state = sameDrive;
  for (let i = 0; i < 100; i++) state = loadPair(loadPair(state, 3), 0);
  near(state.permanent, 0.5);
  near(loadPair(state, 4).permanent, 1);
});

test("At 9 m both sides yield and swapping materials swaps their memory", () => {
  const pair = loadPair(createPair(), 9);
  near(pair.pressure, 10e6, 1e-4);
  near(pair.A.permanent, 3);
  near(pair.B.permanent, 1);
  const reversed = loadPair(
    createPair({ youngA: 60e9, youngB: 30e9, yieldA: 8e6, yieldB: 4e6 }),
    9,
  );
  near(reversed.A.shortening, pair.B.shortening);
  near(reversed.B.shortening, pair.A.shortening);
  near(reversed.A.permanent, pair.B.permanent);
  near(reversed.B.permanent, pair.A.permanent);
  const equal = loadPair(createPair({ yieldB: 4e6 }), 5);
  near(equal.pressure, 6e6, 1e-4);
  near(equal.A.permanent, 1);
  near(equal.B.permanent, 1);
});

test("Splitting a load path preserves force and closure across both yield points", () => {
  let single = createPair(),
    fine = createPair();
  for (const target of [3, 0, 6, 1, 9, -1, 7]) {
    const from = single.approach;
    single = loadPair(single, target);
    for (let i = 1; i <= 200; i++) {
      const before = fine;
      fine = loadPair(fine, from + ((target - from) * i) / 200);
      near(fine.A.shortening + fine.B.shortening - fine.gap, fine.approach);
      assert.ok(fine.gap >= 0 && fine.pressure >= 0 && fine.gap * fine.pressure === 0);
      for (const side of ["A", "B"]) assert.ok(fine[side].permanent >= before[side].permanent);
    }
    near(fine.pressure, single.pressure, 1e-4);
    near(fine.gap, single.gap);
    near(fine.A.permanent, single.A.permanent);
    near(fine.B.permanent, single.B.permanent);
  }
});

test("Invalid stiffness, yield and displacement are rejected", () => {
  for (const options of [{ youngA: 0 }, { yieldB: -1 }, { hardening: 0 }, { youngB: NaN }])
    assert.throws(() => createPair(options), /Materialwerte/);
  for (const d of [NaN, Infinity, -11, 11])
    assert.throws(() => loadPair(createPair(), d), /Vorschub/);
});
