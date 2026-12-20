import { test } from "node:test";
import assert from "node:assert/strict";
import { freshLocal, localStep } from "../src/localCycle.js";
import { createPair, loadPair } from "../src/loadCycle.js";
import { length } from "../src/compression.js";
import { size } from "../src/specimen.js";
import { solveContact, loadThreshold } from "../src/bilateral.js";

const sides = ["A", "B"];
const minGap = (s) => Math.min(...s.rim.map((p) => p.gap));

// Wie in E2.3: 1 nm für Wege, 0,01 N bei Kräften um 10¹⁰ N.
// Für Stauchungen entspricht 10⁻¹² einem Nanometer auf 1 km.
function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " statt " + expected);
}
function balance(s) {
  for (const p of s.rim) {
    assert.ok(p.gap >= -1e-9 && p.force >= -loadThreshold);
    if (p.force > loadThreshold) near(p.gap, 0);
  }
  for (const side of sides) {
    const support = s[side].points
      .filter((p) => p.depth === size)
      .reduce((sum, p) => sum + p.fx, 0);
    near(support, side === "A" ? s.force : -s.force, 0.01);
  }
}

test("A flat 8 km pair matches E2.17 at equal strain through both yield points", () => {
  let memory = freshLocal(null),
    ref = createPair();
  for (const d of [2, 3, 0, 1, 7, 0]) {
    ref = loadPair(ref, d);
    const s = localStep(memory, (d * size) / length, 0);
    memory = s.memory;
    balance(s);
    near(s.force, ref.pressure * size, 0.01);
    near(minGap(s), (ref.gap * size) / length);
    for (const k of sides) {
      for (const b of memory[k]) near(b, ref[k].permanent / length, 1e-12);
      for (const p of s[k].pressure) near(p, ref.pressure, 0.001);
    }
  }
});

test("An elastic headland reproduces E2.3 and unloads without a trace", () => {
  const peak = localStep(freshLocal(2000, true), 3);
  const control = solveContact(peak.mesh, { center: 2000, approach: 3 });
  near(peak.force, control.force, 0.01);
  const open = localStep(peak.memory, 0);
  for (const side of sides) {
    assert.ok(open.memory[side].every((b) => b === 0));
    for (const p of open[side].points) near(Math.hypot(p.dx, p.dy), 0);
  }
  near(minGap(open), 0);
});

test("A released tip stays shorter locally, changing the next contact", () => {
  const fresh = freshLocal();
  const peak = localStep(fresh, 3);
  const held = localStep(peak.memory, 3);
  const released = localStep(JSON.parse(JSON.stringify(held.memory)), 0);
  const waiting = localStep(released.memory, 0.5);
  const reloaded = localStep(waiting.memory, 1);
  const virgin = localStep(fresh, 1);
  for (const s of [peak, held, released, waiting, reloaded, virgin]) balance(s);
  assert.deepEqual(reloaded.memory, peak.memory);
  assert.ok(fresh.A.every((b) => b === 0));
  for (const side of sides) {
    const b = peak.memory[side];
    assert.ok(b[32] > 0 && b[32] > b[39]); // am Rand und 7 km dahinter
    assert.equal(b[0], 0); // entfernte Flanke
    for (const [i, p] of peak[side].pressure.entries()) {
      // Aktive Zellen liegen auf ihrer Grenze, alle anderen darunter.
      const limit = (side === "A" ? 4e6 : 8e6) + 20e9 * b[i];
      if (b[i] > 0) near(p, limit, 0.001);
      else assert.ok(p <= limit + 0.001);
    }
  }
  // Bericht auf 0,001 m bzw. 0,001 GN gerundet.
  near(minGap(released), 0.531, 0.0005);
  near(minGap(waiting), 0.031, 0.0005);
  near(waiting.force, 0, 0.01);
  near(reloaded.force / 1e9, 4.745, 0.0005);
  near(virgin.force / 1e9, 10.752, 0.0005);
  assert.ok(localStep(fresh, 0.5).force > 0);
});

test("Mirroring the headland mirrors the permanent field on both sides", () => {
  const left = localStep(freshLocal(-2000), 3);
  const right = localStep(freshLocal(2000), 3);
  near(left.force, right.force, 0.01);
  for (const k of sides)
    for (let y = 0; y < 8; y++)
      for (let d = 0; d < 8; d++)
        near(left.memory[k][8 * y + d], right.memory[k][8 * (7 - y) + d], 1e-12);
});

test("Refining the solver keeps the material addresses and exposes residual force sensitivity", () => {
  const forces = [];
  let firstMask;
  for (const level of [0, 1, 2]) {
    const peak = localStep(freshLocal(), 3, level);
    const open = localStep(peak.memory, 0, level);
    const second = localStep(open.memory, 1, level);
    for (const s of [peak, open, second]) balance(s);
    assert.deepEqual(open.memory, peak.memory);
    assert.deepEqual(
      sides.map((k) => open.memory[k].filter((b) => b > 0).length),
      [50, 2],
    );
    // Spalte auf Millimeter und Kräfte auf Meganewton gerundet.
    near(minGap(open), [0.501, 0.531, 0.539][level], 0.0005);
    near(second.force / 1e9, [5.143, 4.745, 4.579][level], 0.0005);
    const mask = sides.map((k) => open.memory[k].map((b) => b > 0));
    firstMask ??= mask;
    assert.deepEqual(mask, firstMask);
    forces.push(second.force);
    if (level === 0) assert.deepEqual(localStep(open.memory, 0, 1).memory, open.memory);
  }
  assert.ok(Math.abs(forces[2] - forces[1]) / forces[1] > 0.01);
});

test("Substeps on the central loading path do not accumulate extra shortening", () => {
  let s = freshLocal();
  for (const d of [0.5, 1, 1.5, 2, 2.5, 3]) s = localStep(s, d).memory;
  const direct = localStep(freshLocal(), 3);
  for (const side of sides) s[side].forEach((b, i) => near(b, direct.memory[side][i], 1e-12));
});

test("Reject damaged cell history and unsupported solver levels", () => {
  const m = freshLocal();
  assert.throws(() => localStep(m, 1, 3), /Netzstufe/);
  m.A[2] = -1;
  assert.throws(() => localStep(m, 1), /Materialgeschichte/);
  m.B.pop();
  assert.throws(() => localStep(m, 1), /Zellzahl/);
});
