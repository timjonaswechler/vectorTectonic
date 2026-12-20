import { test } from "node:test";
import assert from "node:assert/strict";
import { opposite, slidingExperiment } from "../src/sliding.js";

const flat = slidingExperiment();
const edgeMark = (state, address) => state.edge.find((p) => p.address === address);
// 1 nm für Wege wie in E2.3. Bei den unabhängig aufsummierten
// Auflagerreaktionen lassen wir wie dort 0,01 N bei rund 10¹⁰ N zu.
function near(x, y, tol = 1e-9) {
  assert.ok(Math.abs(x - y) <= tol, x + " statt " + y);
}

test("A rigid 375 m slide maps between nodes, preserves both ends and reverses without drift", () => {
  for (const slide of [0, 250, 375, -375, 0]) {
    const r = flat({ slide, approach: 0 });
    near(r.overlap, 8000 - Math.abs(slide));
    near(r.force, 0);
    for (const address of [-4000, 0, 4000]) {
      const other = opposite(r.B.edge, edgeMark(r.A, address).y);
      if (Math.abs(address - slide) > 4000) assert.equal(other, null);
      else near(other.address, address - slide);
    }
    const a = opposite(r.A.edge, edgeMark(r.B, 0).y);
    near(a.address, slide);
  }
});

test("An opening or a lone shared endpoint cannot transmit force", () => {
  for (const [slide, approach, length] of [
    [250, -1, 7750],
    [8000, 3, 0],
    [-9000, 3, 0],
  ]) {
    const r = flat({ approach, slide });
    near(r.overlap, length);
    near(r.force, 0);
    near(r.A.reaction, 0);
    near(r.B.reaction, 0);
    if (length) near(opposite(r.B.edge, 0).x - opposite(r.A.edge, 0).x, 1);
  }
});

test("Aligned straight rims converge on the 125 m mesh, including lateral expansion", () => {
  const fine = slidingExperiment({ spacing: 125 });
  const r = fine();
  // E2.3 bei ebener, durchgehend gedrückter Fuge. 2 m Stauchung
  // auf A und 1 m auf B ergeben 7,5 MPa × 8000 m² = 60 GN.
  // B dehnt sich um 0,25 m quer. Am äußersten Rand endet die
  // gemeinsame Projektion früher als A. 1 ppm lässt den Randeffekt zu.
  near(r.force, 60e9, 60e3);
  near(r.overlap, 8000.25, 0.008);
  near(edgeMark(r.A, 0).y, 0);
  near(edgeMark(r.B, 0).y, 0);
  assert.ok(r.delta <= 1e-9);
});

test("Projected contact keeps gaps nonnegative and returns forces at matching lever arms", () => {
  const r = flat({ slide: 375 });
  assert.ok(r.force > 0 && r.force < 60e9);
  near(r.A.reaction, r.force, 0.01);
  near(r.B.reaction, -r.force, 0.01);
  for (const { a, b, y, force } of r.rows) {
    assert.ok(force >= 0);
    for (const [w, side] of [
      [a, r.A],
      [b, r.B],
    ]) {
      near(
        w.reduce((s, [, f]) => s + f, 0),
        1,
      );
      near(
        w.reduce((s, [i, f]) => s + side.edge[i].y * f, 0),
        y,
      );
    }
    if (force > 0) near(opposite(r.A.edge, y).x, opposite(r.B.edge, y).x);
  }
  for (const p of [...r.A.edge, ...r.B.edge]) {
    const a = opposite(r.A.edge, p.y),
      b = opposite(r.B.edge, p.y);
    if (a && b) assert.ok(b.x - a.x >= -1e-9);
  }
  // Unter Last dehnen sich A und B verschieden. Eine reine Subtraktion
  // des starren Versatzes würde die folgende Rückabbildung verfehlen.
  const mark = edgeMark(r.A, 0),
    partner = opposite(r.B.edge, mark.y);
  assert.ok(Math.abs(partner.address + 375) > 0.1);
  const left = edgeMark(r.B, -500),
    right = edgeMark(r.B, -250);
  near(left.y + ((right.y - left.y) * (partner.address + 500)) / 250, mark.y);
});

test("Mirroring the slide reverses partner addresses while conserving material on both sides", () => {
  const start = flat(),
    plus = flat({ slide: 1250 }),
    minus = flat({ slide: -1250 });
  near(plus.force, minus.force, 0.01);
  near(plus.overlap, minus.overlap);
  for (const p of plus.A.edge) {
    const q = edgeMark(minus.A, -p.address);
    near(p.y, -q.y);
    const a = opposite(plus.B.edge, p.y),
      b = opposite(minus.B.edge, q.y);
    if (a) near(a.address, -b.address);
    else assert.equal(b, null);
  }
  for (const r of [plus, minus, flat({ slide: 8250 })])
    for (const side of ["A", "B"]) {
      const body = r[side];
      assert.strictEqual(body.material, start[side].material);
      assert.equal(body.material.origin, "K-" + side);
      // Vollständige Materialkarte auch wenn die Ränder einander ganz
      // verfehlen. Relative Summationstoleranz 10⁻¹¹ aus der Materialbilanz.
      const expected = 8000 * 8000 * 32000;
      near(body.volume, expected, expected * 1e-11);
    }
});

test("The raised tip can lose its opposite while other sections still transmit force", () => {
  const run = slidingExperiment({ center: 2000 });
  const left = run({ slide: -3500 }),
    right = run({ slide: 3500 });
  assert.equal(opposite(left.B.edge, edgeMark(left.A, 2000).y), null);
  assert.ok(opposite(right.B.edge, edgeMark(right.A, 2000).y));
  assert.ok(left.force > 0 && left.force < right.force);
  near(left.A.volume, right.A.volume, left.A.volume * 1e-11);
  near(left.B.volume, right.B.volume, left.B.volume * 1e-11);
});

test("The last flank can unload despite 2.5 km of opposing material and 3 m of approach", () => {
  for (const spacing of [250, 125]) {
    const run = slidingExperiment({ center: 2000, spacing });
    // Bei −5 km liegt das Ende von B bei −1 km. Der kleinste
    // Rücksprung ist (3/2)² m = 2,25 m. Bei −5,5 km endet B bei
    // −1,5 km, also (3,5/2)² m = 3,0625 m Abstand vor dem Vorschub.
    assert.ok(run({ slide: -5000 }).force > 0);
    const open = run({ slide: -5500 });
    near(open.overlap, 2500);
    near(open.force, 0);
    near(open.B.edge.at(-1).x - opposite(open.A.edge, -1500).x, 0.0625);
  }
});
