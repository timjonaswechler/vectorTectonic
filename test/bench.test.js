import { test } from "node:test";
import assert from "node:assert/strict";
import { bench, drive, steps } from "../src/bench.js";
import { mapSvg, project, projectRing, stressField } from "../src/benchMap.js";
import { cross } from "../src/overlay.js";
import { equilibrium } from "../src/elasticity.js";
import { opposite } from "../src/sliding.js";

const model = bench();
// Ein Nanometer wie bei der Neuzuordnung in E2.14.
function near(actual, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " statt " + expected);
}

test("Both meshes fill their own irregular outlines and keep the rims in material order", () => {
  for (const mesh of [model.A, model.B]) {
    const { ring, nodes, faces, rim } = mesh;
    const area = ring.reduce((s, j, i) => s + cross([0, 0], nodes[ring.at(i - 1)], nodes[j]), 0);
    let sum = 0;
    for (const f of faces) {
      const twice = cross(...f.map((i) => nodes[i]));
      assert.ok(twice > 0);
      sum += twice;
    }
    // Doppelte Fläche in m². Rundung der unterschiedlichen Summationsfolgen.
    near(sum, Math.abs(area), 1e-6);
    assert.equal(rim.length, 33);
    rim.forEach((j, i) => near(nodes[j][1], -4000 + 250 * i));
  }
});

test("With no push, the two moving shapes remain rigid and carry no pressure", () => {
  for (const i of [0, 50, 100, 150, steps]) {
    const frame = model.frame(i, 1, 0);
    assert.equal(frame.force, 0);
    assert.deepEqual(frame.contacts, []);
    for (const side of ["A", "B"]) {
      const b = frame[side];
      for (const p of b.points) {
        near(p.dx, ((side === "A" ? 1 : -1) * frame.approach) / 2);
        near(p.dy, side === "A" ? 0 : -2000 + 20 * i);
      }
      assert.ok(b.stress.every((x) => x === 0));
    }
  }
});

test("The same closure can load A1 and then release it while contact continues elsewhere", () => {
  const before = model.frame(80),
    after = model.frame(120);
  near(before.approach, after.approach);
  assert.ok(before.force > 0 && after.force > 0);
  near(before.marks.gap, 0);
  assert.ok(after.marks.gap > 0.1);
  assert.ok(before.marks.partner > 1000 && after.marks.partner < 1000);
  // Umkehr der Bewegung am selben Vorschub reproduziert die vorige Lage.
  const reversed = model.frame(120, -1);
  near(reversed.force, before.force, 0.01);
  near(reversed.marks.partner, before.marks.partner);
  for (const frame of [before, after])
    for (const p of frame.contacts) {
      near(opposite(frame.A.edge, p.y).x, p.x);
      near(opposite(frame.B.edge, p.y).x, p.x);
    }
  assert.equal(model.frame(steps).force, 0);
});

test("Reusing unit responses agrees with an independent full elastic solve on both surfaces", () => {
  const frame = model.frame(87);
  for (const side of ["A", "B"]) {
    const { nodes, faces, fixed, rim } = model[side];
    const sign = side === "A" ? -1 : 1,
      young = side === "A" ? 30e9 : 60e9;
    const triangles = faces.map((corners) => ({ corners, young, poisson: 0.25, thickness: 1 }));
    const loads = new Map();
    for (const row of frame.rows)
      for (const [i, w] of side === "A" ? row.a : row.b) {
        const k = 2 * rim[i];
        loads.set(k, (loads.get(k) ?? 0) + sign * w * row.force);
      }
    const direct = equilibrium(nodes, triangles, fixed, undefined, loads);
    const body = frame[side];
    assert.ok(body.stress.some((v) => v > 1e6));
    body.points.forEach(({ dx, dy }, i) => {
      near(dx + (sign * frame.approach) / 2, direct.u[2 * i]);
      near(dy - (side === "B" ? frame.slide : 0), direct.u[2 * i + 1]);
    });
    // Auf die Endlage nachgeführte Lastpunkte und Summationsreihenfolge
    // erlauben 0,01 Pa bei Spannungen im MPa-Bereich.
    direct.strains.forEach(({ xx, yy }, i) =>
      near(body.stress[i], (-young * (xx + yy / 4) * 16) / 15, 0.01),
    );
  }
});

test("The lens preserves shared edges at both scale transitions", () => {
  const path = projectRing(
    [
      [-12, -120],
      [12, 120],
    ],
    true,
    false,
  );
  assert.deepEqual(
    path,
    [
      [-12, -120],
      [-6, -60],
      [6, 60],
      [12, 120],
    ].map((p) => project(p, true)),
  );
  near(project([1, 0], true)[0] - project([0, 0], true)[0], 400 * 0.035);
  near(project([9, 0], true)[0] - project([8, 0], true)[0], 0.035);
  near(project([2, 0], false)[0] - project([1, 0], false)[0], 0.035);
});

test("Changing layers and rewinding leave marks, pressure and both meshes unchanged", () => {
  const frame = model.frame(80);
  const snapshot = structuredClone(frame);
  const plain = mapSvg(model, frame, {});
  const options = { lens: true, net: true, marks: true, pressure: true, reference: true };
  const svg = mapSvg(model, frame, options);
  assert.notEqual(svg, plain);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity/);
  assert.match(svg, />A1</);
  assert.doesNotMatch(plain, />A1</);
  assert.deepEqual(frame, snapshot);
  model.frame(185, -1, 4);
  assert.deepEqual(model.frame(80), snapshot);
  assert.equal(mapSvg(model, frame, options), svg);
});

test("Display smoothing respects triangle areas, stress sign and the Pa to MPa conversion", () => {
  const mesh = {
    nodes: [
      [0, 0],
      [1, 0],
      [0, 2],
      [0, -1],
    ],
    faces: [
      [0, 1, 2],
      [1, 0, 3],
    ],
  };
  const values = stressField(mesh, { stress: [6e6, -3e6] });
  assert.deepEqual([...values], [3, 3, 6, -3]);
  assert.throws(() => drive(201));
});
