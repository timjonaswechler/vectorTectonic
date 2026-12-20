import { test } from "node:test";
import assert from "node:assert/strict";
import { adaptiveContact } from "../src/adaptiveContact.js";
import { solveContact } from "../src/bilateral.js";
import { materialState, recalculate, locateMark } from "../src/material.js";
import { gradedContact } from "../src/meshExperiment.js";
import { initialMesh } from "../src/specimen.js";

// Rundungsgrenzen aus E2.3–4 bei Wegen, Reaktionen und Volumen.
// 1 nm ist deutlich kleiner als die Zieltoleranz von 1 mm.
function near(x, y, eps = 1e-9) {
  assert.ok(Math.abs(x - y) <= eps, x + " statt " + y);
}
const standard = adaptiveContact();

test("Midpoint overlap of the closed parabolic rim quarters on each bisection", () => {
  assert.equal(standard.status, "reached");
  assert.equal(standard.steps.length, 3);
  for (const [pass, { sample, overlap, split, intervals }] of standard.steps.entries()) {
    const h = 500 / 2 ** pass;
    // Zwischen geschlossenen Knoten beträgt der maximale Sehnenfehler
    // einer Parabel genau ihr Funktionswert im Abstand h/2 von der Spitze.
    near(overlap, (h / 4000) ** 2);
    assert.equal(split.length === 0, pass === 2);
    const widths = intervals.map((i) => i.b.y - i.a.y);
    for (let i = 1; i < widths.length; i++)
      assert.ok(Math.max(widths[i - 1], widths[i]) <= 2 * Math.min(widths[i - 1], widths[i]));
    assert.equal(Math.min(...widths), h);
    near(sample.centerOfForce, 0);
    // Unabhängig vom Lückenprüfer die Materialbewegung zwischen den Knoten
    // auswerten, einschließlich der offenen Flanken.
    const a = sample.A.points.filter((p) => p.depth === 0).sort((a, b) => a.y - b.y);
    const b = sample.B.points.filter((p) => p.depth === 0).sort((a, b) => a.y - b.y);
    assert.deepEqual(
      a.map((p) => p.y),
      b.map((p) => p.y),
    );
    for (let j = 1; j < a.length; j++)
      for (let k = 0; k <= 16; k++) {
        const lerp = (p, q) => p + ((q - p) * k) / 16;
        const y = lerp(a[j - 1].y, a[j].y);
        const gap = (y / 2000) ** 2 + lerp(b[j - 1].dx, b[j].dx) - lerp(a[j - 1].dx, a[j].dx);
        assert.ok(gap >= -overlap - 1e-9);
      }
  }
});

test("Only marked segments and their grading transitions get new rim nodes", () => {
  for (let i = 1; i < standard.steps.length; i++) {
    const prev = standard.steps[i - 1],
      next = standard.steps[i].sample;
    const before = prev.sample.mesh.nodes,
      added = next.mesh.nodes.slice(before.length);
    assert.deepEqual(next.mesh.nodes.slice(0, before.length), before);
    const expected = prev.split.map(({ a, b }) => (a.y + b.y) / 2);
    assert.deepEqual(
      added.filter(([x]) => x === 0).map((p) => p[1]),
      expected,
    );
    assert.ok(added.every(([x, y]) => x <= 250 && Math.abs(y) <= 2500));
    // Der äußere, stets offene Kilometer bleibt beidseits unverändert.
    for (const p of next.rim.filter((p) => Math.abs(p.y) >= 3000)) {
      assert.ok(p.gap > 0);
      near(p.force, 0, 0.01);
      assert.equal(p.y % 500 === 0, true);
    }
  }
});

test("Each pass solves the same elastic load again and conserves both material volumes", () => {
  for (const side of ["A", "B"]) {
    const initial = materialState(standard.steps[0].sample, side);
    for (const { sample } of standard.steps) {
      const result = recalculate(initial, sample);
      near(result.volume, initial.material.volume, 0.5);
      for (const m of initial.material.marks) assert.ok(locateMark(result, m).cells.length);
      const outer = sample[side].points.filter((p) => p.depth === 8000);
      for (const p of outer) near(p.dx, side === "A" ? 1.5 : -1.5);
      near(
        outer.reduce((f, p) => f + p.fx, 0),
        side === "A" ? sample.force : -sample.force,
        0.01,
      );
      for (const r of sample.rim) {
        const a = sample.A.points[r.a / 2],
          b = sample.B.points[r.a / 2];
        near(a.fx + b.fx, 0, 0.01);
        assert.ok(r.gap >= -1e-9 && b.fx >= -0.01);
        if (r.gap > 1e-9) near(b.fx, 0, 0.01);
      }
    }
  }
  // E2.3: 2 % Kraft und 500 m Breite sind Vergleichsgrenzen für 3 m Vorschub.
  const fine = solveContact(gradedContact(solveContact(initialMesh()), 125));
  const last = standard.steps.at(-1).sample;
  assert.ok(last.rim.length < fine.rim.length && last.mesh.faces.length < fine.mesh.faces.length);
  assert.ok(Math.abs(last.force / fine.force - 1) < 0.02);
  assert.ok(Math.abs(last.width - fine.width) <= 500);
});

test("A gap away from the midpoint triggers refinement even if both endpoints pass", () => {
  const { steps, status } = adaptiveContact({ approach: 0.1, tolerance: 0.004 });
  const { violations } = steps[0];
  assert.ok(violations.length > 0);
  for (const { a, b } of violations) {
    assert.ok(a.gap >= -1e-9 && b.gap >= -1e-9);
    const midpointGap = (a.gap + b.gap) / 2 - 0.015625;
    assert.ok(midpointGap > -0.004);
  }
  assert.equal(status, "reached");
  assert.ok(steps.at(-1).overlap <= 0.004);
});

test("Recheck the full rim when equilibrium shifts to previously unmarked neighbours", () => {
  const { steps, status } = adaptiveContact({ approach: 1.5, tolerance: 0.00025 });
  assert.equal(status, "reached");
  // Bei 1,5 m wandert die tragende Zone in zwei Übergangsabschnitte.
  // Eine feste Anzahl Durchgänge oder Abbruch beim ersten Plateau wäre falsch.
  assert.ok(
    steps.some(
      (step, i) =>
        i > 0 && step.overlap > 0.00025 && Math.abs(step.overlap - steps[i - 1].overlap) < 1e-9,
    ),
  );
  assert.ok(steps.at(-1).overlap <= 0.00025);
});

test("Flat contact, unloading, separation and a sufficient tolerance require no extra nodes", () => {
  for (const opts of [
    { center: null },
    { approach: 0 },
    { approach: -1 },
    { tolerance: 0.015625 },
    { spacing: 125 },
  ]) {
    const { steps, status } = adaptiveContact(opts);
    assert.equal(status, "reached");
    assert.equal(steps.length, 1);
    if (opts.center === null) near(steps[0].sample.force, 60e9, 0.01);
    if (opts.approach <= 0) near(steps[0].sample.force, 0, 0.01);
  }
});

test("A finer target than the resolution limit reports the unresolved intervals", () => {
  const { steps, status } = adaptiveContact({ tolerance: 0.0001 });
  const last = steps.at(-1);
  assert.equal(status, "limit");
  assert.ok(last.violations.length > 0);
  assert.equal(last.split.length, 0);
  near(last.overlap, (62.5 / 4000) ** 2);
  for (const tolerance of [0, -1, NaN, Infinity])
    assert.throws(() => adaptiveContact({ tolerance }), /Toleranz/);
});
