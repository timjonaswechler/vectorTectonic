import { test } from "node:test";
import assert from "node:assert/strict";
import { advance, R } from "../src/contact.js";
import { unit } from "../src/sphere.js";
import { headland } from "../src/contactExamples.js";
import { compress, contactDrive } from "../src/compression.js";
import { equilibrium } from "../src/elasticity.js";

// Affine Lösung auf linearen Dreiecken. Spielraum für Rundung bei der
// Elimination: 1 nm für Wege, 0,01 N bei Kräften um 10¹⁰ N, 10⁻⁴ Pa für Druck.
function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " statt " + expected);
}
test("E2.1: 100 years of remaining E1 drive give 3 m, independently of ID order", () => {
  for (const reverse of [false, true]) {
    const pieces = headland();
    if (reverse) pieces[0].id = "Z";
    const step = advance(pieces, 2);
    const drive = contactDrive(step, 100);
    near(drive.approach, 3);
    near(drive.slide, 0);
    near(drive.remainingYears, 499900);
    near(compress(drive).A.shortening, 2);
    near(step.remaining, 0.5);
    assert.throws(() => contactDrive(step, 500001), /Restzeit/);
  }
  assert.throws(() => contactDrive(advance(headland(), 1), 100), /Treffer/);
});
test("After E1, oblique motion separates normal drive from sliding along the arc", () => {
  const step = advance(headland(), 2);
  // Am Äquator zeigt die Tangente aus Sicht der Spitze nach Norden.
  // Ab Kontakt treibt B mit 10 mm/Jahr nach Norden und 5 mm/Jahr nach Westen.
  const [a, b] = step.pieces;
  a.omega.set(0, 0, 0);
  b.omega
    .set(0, 0, -5 / R)
    .addScaledVector(step.contacts[0].point.clone().cross(unit(0, 0, 1)), 10 / R);
  const drive = contactDrive(step, 100);
  near(drive.approach, 0.5);
  near(drive.slide, 1);
  near(compress(drive).pressure, 1e6, 1e-4);
});

test("Flat contact: series spring result, free transverse strain and balanced nodal forces", () => {
  for (const rows of [2, 4, 8]) {
    const { A, B, gap, pressure } = compress({ approach: 3, rows });
    near(gap, 0);
    near(A.shortening, 2);
    near(B.shortening, 1);
    // 30 GPa × 2 m / 10000 m = 6 MPa. Querschnitt 5000 m².
    near(pressure, 6e6, 1e-4);
    near(A.force, -30e9, 0.01);
    near(B.force, 30e9, 0.01);
    for (const [j, p] of A.rim.entries()) {
      const q = B.rim[j];
      near(p.x, q.x);
      near(p.fx + q.fx, 0, 0.01);
      near(p.fy, 0, 0.01);
      near(q.fy, 0, 0.01);
      // Eckknoten tragen je eine halbe Kantenlänge.
      near(q.fx, (30e9 / rows) * (j === 0 || j === rows ? 0.5 : 1), 0.01);
    }
    for (const [body, strain] of [
      [A, 0.0002],
      [B, 0.0001],
    ]) {
      for (const { x, y, dx, dy } of body.points) {
        near(dx, -0.5 - strain * x);
        near(dy, 0.25 * strain * y);
      }
    }
  }
});
test("Stiffness swap reverses shortening, common stiffening only doubles pressure", () => {
  const swapped = compress({ approach: 3, youngA: 60e9, youngB: 30e9 });
  near(swapped.A.shortening, 1);
  near(swapped.B.shortening, 2);
  near(swapped.pressure, 6e6, 1e-4);
  const stiff = compress({ approach: 3, youngA: 60e9, youngB: 120e9 });
  near(stiff.A.shortening, 2);
  near(stiff.B.shortening, 1);
  near(stiff.pressure, 12e6, 1e-4);
  const equal = compress({ approach: 3, youngB: 30e9 });
  near(equal.A.shortening, 1.5);
  near(equal.B.shortening, 1.5);
});
test("Hold, unload, open and reload from the same reference without adhesion", () => {
  for (const [approach, a, b, mpa, gap] of [
    [3, 2, 1, 6, 0],
    [3, 2, 1, 6, 0],
    [1.5, 1, 0.5, 3, 0],
    [0, 0, 0, 0, 0],
    [-2, 0, 0, 0, 2],
    [3, 2, 1, 6, 0],
  ]) {
    const state = compress({ approach });
    near(state.A.shortening, a);
    near(state.B.shortening, b);
    near(state.pressure, mpa * 1e6, 1e-4);
    near(state.gap, gap);
    if (approach <= 0)
      for (const [piece, dx] of [
        [state.A, approach / 2],
        [state.B, -approach / 2],
      ]) {
        for (const p of piece.points) {
          near(p.dx, dx);
          near(p.dy, 0);
        }
        assert.equal(piece.force, 0);
      }
  }
});
test("Tangential slip is free at touch and under load", () => {
  for (const approach of [0, 3]) {
    const { A, B, pressure } = compress({ approach, slide: 2 });
    near(pressure, approach === 0 ? 0 : 6e6, 1e-4);
    for (const [piece, shift] of [
      [A, -1],
      [B, 1],
    ]) {
      for (const p of piece.rim) near(p.fy, 0, 0.01);
      for (const p of piece.points.filter((p) => p.y === 0)) near(p.dy, shift);
    }
  }
});
test("Simple shear in one triangle uses the shear modulus and engineering shear strain", () => {
  // 2 m hohe Kante, 2 mm Versatz, G=12 GPa. 12 MPa auf
  // die 1 m lange, 1 m dicke Grundfläche, halbe Kraft je Eckknoten.
  const nodes = [
    [0, 0],
    [1, 0],
    [0, 2],
  ];
  const triangles = [{ corners: [0, 1, 2], young: 30e9, poisson: 0.25, thickness: 1 }];
  const fixed = new Map([0, 0, 0, 0, 0.002, 0].map((v, i) => [i, v]));
  const { forces } = equilibrium(nodes, triangles, fixed);
  near(forces[0], -6e6, 0.01);
  near(forces[4], 6e6, 0.01);
  near(forces[3], 12e6, 0.01);
});
test("Reject incompatible material and a full geological step in the small-strain probe", () => {
  for (const params of [
    { youngA: 0 },
    { youngB: NaN },
    { poisson: 0.5 },
    { rows: 1 },
    { approach: 15000 },
  ]) {
    assert.throws(() => compress({ approach: 3, ...params }), /Ungültige|kleine/);
  }
});

test("Eliminating interior nodes preserves coupled loads across a nonuniform patch", () => {
  // Vorgegebene, nicht affine Wege bestimmen die Lasten direkt über K·u
  // ohne freie Unbekannte. Mit diesen Lasten muss die freie Rechnung
  // dieselben Wege finden, auch bei neuen Kopplungen während der Elimination.
  const nodes = [
    [0, 0],
    [2, 0],
    [4, 0],
    [0, 2],
    [1, 1],
    [4, 2],
    [0, 3],
    [2, 4],
    [4, 4],
  ];
  const faces = [
    [0, 1, 4],
    [0, 4, 3],
    [1, 2, 5],
    [1, 5, 4],
    [3, 4, 7],
    [4, 5, 7],
    [3, 7, 6],
    [5, 8, 7],
  ];
  const triangles = faces.map((corners, i) => ({
    corners,
    young: (20 + i) * 1e9,
    poisson: 0.25,
    thickness: 1,
  }));
  const expected = nodes.flatMap(([x, y]) => [x * y * 0.0001, (x * x - y) * 0.0002]);
  const all = new Map(expected.map((v, i) => [i, v]));
  const { forces } = equilibrium(nodes, triangles, all);
  const fixed = new Map([0, 1, 5].map((i) => [i, expected[i]]));
  const loads = new Map(forces.map((f, i) => [i, f]));
  const actual = equilibrium(
    nodes,
    triangles,
    fixed,
    new Map([[8, 16]]),
    loads,
    new Map([[8, expected[8] - expected[16]]]),
  );
  for (const [i, u] of actual.u.entries()) {
    near(u, expected[i]);
    near(actual.forces[i], forces[i], 0.01);
  }
});
