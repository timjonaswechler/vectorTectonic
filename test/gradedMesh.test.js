import { test } from "node:test";
import assert from "node:assert/strict";
import { gradedMesh, sizing } from "../src/gradedMesh.js";
import { contours, islands, gradedContact, strainSources, minGap } from "../src/meshExperiment.js";
import { bilateral, solveContact } from "../src/bilateral.js";
import { materialState, transfer, locateMark } from "../src/material.js";

// Wie E2.3 und E2.4: 1 nm bei Wegen, 10⁻⁵ m² bei Flächensummen,
// 0,01 N bei Reaktionen und 0,001 Pa im MPa-Bereich für Rundungsfehler.
function near(x, y, tol = 1e-9) {
  assert.ok(Math.abs(x - y) <= tol, x + " statt " + y);
}
function area(polygon) {
  return polygon.reduce((sum, [x, y], i) => {
    const [u, v] = polygon.at(i - 1);
    return sum + (u * y - v * x) / 2;
  }, 0);
}

test("A stronger distant source cannot turn off local resolution", () => {
  const local = { a: [100, 100], b: [300, 100], h: 80 };
  const field = sizing([local, { a: [9000, 9000], h: 10 }], 1000, 0.4);
  near(field(200, 100), 80);
  near(field(200, 300), 160);
  near(field(330, 140), 100); // Nächster Punkt ist das Segmentende, Abstand 50 m.
  near(field(4000, 4000), 1000);
  near(field(9000, 9000), 10);
  assert.throws(() => sizing([{ a: [1, 1], h: 0 }], 1000, 0.4));
  assert.throws(() => gradedMesh([0, 0, 10, 10], [], () => 0), /Punktabstand/);
  assert.throws(
    () =>
      gradedMesh(
        [0, 0, 10, 10],
        [
          [
            [1, 2],
            [3, 4],
            [12, 3],
          ],
        ],
        () => 1,
      ),
    /Kontur/,
  );
});

test("Every bay and island keeps its area, corners and two oppositely oriented neighbours", () => {
  let count = 0;
  for (const growth of [0.6, 0.32, 0.18]) {
    const { nodes, faces, rings, boundary } = islands(growth);
    const directed = new Set();
    let total = 0;
    for (const f of faces) {
      const part = area(f.map((i) => nodes[i]));
      assert.ok(part > 0);
      total += part;
      for (const [j, id] of f.entries()) {
        const edge = id + ":" + f.at(j - 1);
        assert.ok(!directed.has(edge));
        directed.add(edge);
      }
    }
    near(total, 16000 * 8400, 1e-5);
    assert.equal(faces.length, 2 * nodes.length - boundary.length - 2); // Euler für die ganze Scheibe
    for (const [i, ring] of rings.entries()) {
      const points = ring.map((id) => nodes[id]);
      near(area(points), area(contours[i]), 1e-5);
      for (const [x, y] of contours[i]) assert.ok(points.some(([a, b]) => x === a && y === b));
      for (const [j, id] of ring.entries()) {
        const prev = ring.at(j - 1);
        assert.ok(directed.has(id + ":" + prev) && directed.has(prev + ":" + id));
      }
    }
    assert.ok(faces.length > count);
    count = faces.length;
  }
});

test("A constrained diagonal survives even when Delaunay would flip it", () => {
  // Der stumpfe Winkel am oberen Punkt erzwingt ohne Vorgabe die kurze,
  // vertikale Diagonale. Die horizontale Kante ist Teil des Dreiecks.
  const ring = [
    [3, 5],
    [7, 5],
    [5, 6],
  ];
  const m = gradedMesh(
    [0, 0, 10, 10],
    [
      ring,
      [
        [5, 4],
        [4, 2],
        [6, 2],
      ],
    ],
    () => 5,
  );
  const [a, b] = m.rings[0];
  assert.equal(m.faces.filter((f) => f.includes(a) && f.includes(b)).length, 2);
});

const ref = bilateral();
const graded = [500, 250, 125].map((h) => solveContact(gradedContact(ref.coarse, h)));

test("Reproducible grading responds to load inside the mesh even at fixed rim spacing", () => {
  const idle = bilateral({ approach: 0 }).coarse;
  assert.equal(strainSources(idle, 250).length, 0);
  const mesh = gradedContact(idle);
  assert.deepEqual(gradedContact(ref.coarse), graded[1].mesh);
  const inner = (m) => m.nodes.filter(([x, y]) => x >= 1000 && x < 8000 && Math.abs(y) < 4000).length;
  assert.ok(inner(graded[1].mesh) > inner(mesh));
  assert.throws(() => gradedContact(ref.coarse, 0));
});

test("Straight contact reproduces uniform stress and both analytical displacement fields", () => {
  const center = null,
    base = bilateral({ center }).coarse;
  assert.equal(strainSources(base, 250).length, 0);
  const s = solveContact(gradedContact(base), { center });
  near(s.force, 60e9, 0.01);
  near(s.width, 8000);
  near(minGap(s), 0);
  for (const p of s.rim) near(p.pressure, 7.5e6, 0.001);
  for (const [body, strain] of [
    [s.A, 2 / 8000],
    [s.B, 1 / 8000],
  ]) {
    for (const p of body.points) near(p.dx, -0.5 - p.x * strain);
    for (const stress of body.stress) near(stress, 7.5e6, 0.001);
  }
});

test("The tip balances forces at nodes but its parabolic profile overlaps between them", () => {
  for (const [i, s] of graded.entries()) {
    near(s.centerOfForce, 0);
    for (const p of s.rim) {
      const a = s.A.points[p.a / 2],
        b = s.B.points[p.a / 2];
      assert.ok(p.gap >= -1e-9 && p.force >= -0.01);
      near(a.fx + b.fx, 0, 0.01);
      if (p.gap > 1e-9) near(b.fx, 0, 0.01);
    }
    // Vergleichsgrenzen aus E2.3, kein Beweis für Konvergenz.
    assert.ok(Math.abs(s.force / ref.uniform.force - 1) < 0.02);
    assert.ok(Math.abs(s.width - ref.uniform.width) <= 500);
    // Bei 500 m ist die Sehne in der Mitte um (250/2000)² m zu hoch.
    near(minGap(s), -0.015625 / 4 ** i);
    const unloaded = solveContact(s.mesh, { approach: 0 });
    near(unloaded.force, 0);
    near(minGap(unloaded), 0);
    for (const side of ["A", "B"]) near(materialState(unloaded, side).thickness, 32000, 1e-6);
  }
  // Ungleiche Endlücken. Das Minimum von t² - 0,5t liegt bei 1/4.
  near(
    minGap({
      center: 0,
      rim: [
        { y: 0, gap: 0 },
        { y: 2000, gap: 0.5 },
      ],
    }),
    -0.0625,
  );
});

test("Transferring the same field preserves all markers, solving again may change their paths", () => {
  for (const side of ["A", "B"]) {
    const src = materialState(ref.regional2, side);
    for (const s of graded) {
      const transferred = transfer(src, s.mesh),
        fresh = materialState(s, side);
      near(transferred.current, src.current, 1e-5);
      const back = transfer(fresh, src.mesh);
      near(back.current, fresh.current, 1e-5);
      near(back.volume, src.material.volume, 0.5);
      for (const m of [transferred, fresh]) {
        near(m.reference, side === "A" ? 64e6 - 32000 / 3 : 64e6, 1e-5);
        near(m.volume, src.material.volume, 0.5);
      }
      for (const mark of src.material.marks) {
        const a = locateMark(src, mark),
          b = locateMark(transferred, mark);
        near(a.dx, b.dx);
        near(a.dy, b.dy);
        assert.equal(locateMark(fresh, mark).origin, mark.origin);
      }
    }
  }
});
