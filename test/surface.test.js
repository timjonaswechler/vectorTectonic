import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import {
  angle,
  area,
  cross,
  greatArc,
  locate,
  motion,
  rotate,
  smallCircle,
  unit,
} from "../src/sphere.js";
import { octant } from "../src/example.js";
import { surface, checkMarks } from "../src/surface.js";
import { sample } from "../src/drawing.js";

const pi = Math.PI;
const X = unit(1, 0, 0),
  Y = unit(0, 1, 0),
  Z = unit(0, 0, 1);
const P = unit(1, 1, 1),
  M = unit(1, 1, 0);
// Gut getrennte Testpunkte, kurze Rechenwege in Float64. Grenzen aus #14,
// Winkel in rad und Raumwinkel in sr. Keine Fangweite für benachbarte Knoten.
function near(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + " statt " + expected);
}

function checkOctant(s) {
  near(s.solidAngles.A, pi / 2);
  near(s.solidAngles.B, (7 * pi) / 2);
  const {
    marks: [m],
    material: [k],
  } = s.data;
  assert.equal(s.locate("A", m.point), "inside");
  assert.equal(s.locate("B", m.point), "outside");
  assert.equal(s.locate("B", m.point.clone().negate()), "inside");
  assert.equal(locate(k.points, m.point), "inside");
  near(area(k.points), 0.3725206071531125); // Unabhängige Winkelrechnung aus #16.
  assert.deepEqual([m.id, m.origin, m.material, m.plate], ["p1", "k1", "K", "A"]);
  for (const a of s.rings.A) {
    const b = s.rings.B.find((ref) => ref.edge === a.edge);
    assert.equal(b.direction, -a.direction);
  }
}

test("Octant and complement share each edge through split and merge", () => {
  const original = octant();
  const split = original.insert("X", "Y", "M");
  const merged = split.remove("M");
  for (const s of [original, split, merged]) checkOctant(s);
  assert.deepEqual(
    [original, split, merged].map((s) => s.edges.length),
    [3, 4, 3],
  );
  assert.deepEqual(split.data.faces, { A: ["X", "M", "Y", "Z"], B: ["Y", "M", "X", "Z"] });
  near(angle(split.data.nodes.M, M), 0);
  near(angle(X, split.data.nodes.M), pi / 4);
  near(angle(split.data.nodes.M, Y), pi / 4);
  assert.equal(split.locate("B", M), "boundary");
  assert.deepEqual(merged.data, original.data);
});

test("Nested refinement from the other side preserves original arc parameters", () => {
  const s = octant().insert("X", "Y", "M").insert("Y", "M", "N", 0.25);
  near(angle(X, s.data.nodes.N), (7 * pi) / 16);
  const next = s.remove("M");
  checkOctant(next);
  assert.equal(next.rings.A[0].edge.source.end, 7 / 8);
  assert.deepEqual(next.remove("N").data, octant().data);
  assert.throws(() => next.remove("X"), /Hilfspunkt/);
});

test("Split before or after crossing 180° and putting P at the pole", () => {
  const base = octant();
  const dateline = rotate(Z, (3 * pi) / 4);
  const polar = rotate(cross(P, Z), Math.acos(P.dot(Z)));
  for (const q of [dateline, polar, rotate(unit(2, -4, 1), 1.37)]) {
    const a = base.insert("X", "Y", "M").rotated(q);
    const b = base.rotated(q).insert("X", "Y", "M");
    for (const s of [a, b, a.remove("M"), b.remove("M")]) {
      checkOctant(s);
      near(angle(s.data.nodes.X, s.data.nodes.Z), pi / 2);
      for (const p of [unit(1, 2, 4), unit(-1, 2, 3), unit(1, -2, 3), unit(2, 1, -1)]) {
        const moved = p.clone().applyQuaternion(q);
        const inside = Math.min(...p) > 0;
        assert.equal(s.locate("A", moved), inside ? "inside" : "outside");
        assert.equal(s.locate("B", moved), inside ? "outside" : "inside");
      }
    }
    near(angle(a.data.nodes.M, b.data.nodes.M), 0);
    if (q === dateline) near(angle(a.data.nodes.M, unit(-1, 0, 0)), 0);
    if (q === polar) near(angle(a.data.marks[0].point, Z), 0);
  }
});

test("Corrupted independent rings expose overlap and gap before import", () => {
  const offset = (d) => unit(Math.cos(d) * M.x, Math.cos(d) * M.y, Math.sin(d));
  for (const d of [1e-4, -1e-4]) {
    const probe = offset(d / 2);
    const a = [X, M, Y, Z];
    const count = (b) => [a, b].filter((r) => locate(r, probe) === "inside").length;
    assert.equal(count([Y, M, X, Z]), 1);
    assert.equal(count([Y, offset(d), X, Z]), d > 0 ? 2 : 0);
  }
});

test("One-sided, reversed and displaced splits fail without mutating the source", () => {
  const s = octant().insert("X", "Y", "M");
  const data = s.data;
  assert.throws(() => surface({ ...data, faces: { ...data.faces, B: ["Y", "X", "Z"] } }), /Offene/);
  assert.throws(() => surface({ ...data, faces: { ...data.faces, B: data.faces.A } }), /Gegenrichtung/);
  assert.throws(
    () => surface({ ...data, nodes: { ...data.nodes, M: unit(1, 1, 1e-4) } }),
    /Ausgangsbogen/,
  );
  assert.throws(() => s.insert("M", "Y", "X"), /Teilung/);
  assert.throws(() => s.insert("M", "Y", "N", 0), /Teilung/);
  checkOctant(s);
});

test("Four neighbouring faces share only the selected edge", () => {
  const t = surface({
    nodes: { X, Y, Z, D: unit(-1, -1, -1) },
    faces: {
      A: ["X", "Y", "Z"],
      B: ["Y", "X", "D"],
      C: ["Z", "Y", "D"],
      F: ["X", "Z", "D"],
    },
  });
  const next = t.insert("Z", "X", "L");
  assert.deepEqual(next.data.faces.B, t.data.faces.B);
  assert.deepEqual(next.data.faces.C, t.data.faces.C);
  assert.deepEqual(next.data.faces.F, ["X", "L", "Z", "D"]);
  near(next.solidAngles.A, pi / 2);
  near(next.solidAngles.C, (7 * pi) / 6);
});

test("Crossing edges and degenerate arcs are rejected", () => {
  assert.throws(() => greatArc(X, X), /Bogen/);
  assert.throws(() => greatArc(X, unit(-1, 0, 0)), /Bogen/);
  assert.throws(
    () =>
      surface({
        nodes: { a: [1, -1, -1], b: [1, 1, 1], c: [1, -1, 1], d: [1, 1, -1] },
        faces: { A: ["a", "b", "c", "d"], B: ["d", "c", "b", "a"] },
      }),
    /kreuzen/,
  );
});

test("A missing, copied, renamed or reassigned marker fails its own check", () => {
  const [m] = octant().data.marks;
  for (const after of [
    [],
    [m, m],
    [{ ...m, id: "p2" }],
    [{ ...m, origin: "k2" }],
    [{ ...m, plate: "B" }],
  ])
    assert.throws(() => checkMarks([m], after), /Materialmarke/);
});

test("Drawing resolution cannot change the model", () => {
  const s = octant().insert("X", "Y", "M");
  const before = JSON.stringify(s.data);
  const ring = s.data.faces.A.map((k) => s.data.nodes[k]);
  for (const n of [8, 128]) assert.equal(sample(ring, n).coordinates[0].length, 4 * n + 1);
  assert.equal(JSON.stringify(s.data), before);
  checkOctant(s);
});

test("60° cap uses the small circle, including the midpoint between east and north", () => {
  const cap = smallCircle(X, unit(1, Math.sqrt(3), 0));
  const mid = cap.point(pi / 4);
  near(cap.area, pi);
  near(angle(mid, unit(0.5, Math.sqrt(6) / 4, Math.sqrt(6) / 4)), 0);
  const chord = greatArc(cap.point(0), cap.point(pi / 2)).point(0.5);
  near(angle(chord, mid) * 6371, 1026.4982429907823, 1e-8);
  const zero = new Vector3();
  // #17 gives independent analytic values in mm/year for the entire boundary.
  for (let i = 0; i < 360; i++) {
    const phi = (i * pi) / 180,
      p = cap.point(phi);
    for (const speed of [-20, 0, 20])
      for (const w of [-5, 0, 5]) {
        const r = motion(p, cap.tangent(p), zero, new Vector3(0, 0, speed / 6371), w);
        near(r.normal, speed * Math.cos(phi), 1e-10);
        near(r.parallel, -speed * 0.5 * Math.sin(phi), 1e-10);
        near(r.approachA, -w, 1e-10);
        near(r.approachB, w - speed * Math.cos(phi), 1e-10);
      }
  }
});

test("Velocity on XY ignores storage order, shared rotation and edge subdivision", () => {
  const s = octant(),
    zero = new Vector3();
  const omega = new Vector3(0, 20 / 6371, 15 / 6371);
  const reversed = surface({ ...s.data, faces: { B: s.data.faces.B, A: s.data.faces.A } });
  const q = rotate(unit(1, 2, 3), 1.2);
  const values = [
    s.measure("A", 0, 0, zero, omega),
    reversed.measure("A", 0, 0, zero, omega),
    s.insert("X", "Y", "M").measure("A", 0, 0, zero, omega),
    s.rotated(q).measure("A", 0, 0, zero, omega.clone().applyQuaternion(q)),
  ];
  for (const r of values) {
    near(r.normal, 20);
    near(r.parallel, 15);
    assert.equal(r.approachA, null);
    assert.equal(r.approachB, null);
  }
  near(s.measure("A", 0, 0.5, omega, omega).normal, 0);
});

test("A fixed location can change plate while p1 follows its original crust", () => {
  const s = octant();
  const expected = { plates: ["A"], crust: [{ id: "K", origin: "k1" }] };
  assert.deepEqual(s.inspect(P), expected);
  assert.deepEqual(s.inspect(M), { plates: ["A", "B"], crust: [] });
  const moved = s.rotated(rotate(Z, (3 * pi) / 4));
  assert.deepEqual(moved.inspect(P), { plates: ["B"], crust: [] });
  assert.deepEqual(moved.inspect(moved.data.marks[0].point), expected);
  assert.deepEqual(moved.inspect(unit(-1, 0, 0)).plates, ["A", "B"]);
});

test("Every arc including the closing edge can be split and joined in all poses", () => {
  let s = octant();
  for (const [a, b] of [
    ["X", "Y"],
    ["Y", "Z"],
    ["Z", "X"],
  ]) {
    const split = s.insert(a, b, "M", 0.37);
    const q = rotate(unit(-3, 4, 7), 2.1);
    const moved = split.rotated(q);
    checkOctant(moved);
    assert.deepEqual(moved.inspect(moved.data.nodes.M).plates, ["A", "B"]);
    near(angle(moved.data.nodes[a], moved.data.nodes.M), (0.37 * pi) / 2);
    s = moved.remove("M");
    checkOctant(s);
  }
});

test("A bay on the first face belongs to its complement", () => {
  const s = surface({
    nodes: { X, Y, Z, Q: unit(1, 1, 0.3) },
    faces: { A: ["X", "Q", "Y", "Z"], B: ["Y", "Q", "X", "Z"] },
  });
  assert.deepEqual(s.inspect(unit(1, 1, 0.1)).plates, ["B"]);
  assert.deepEqual(s.inspect(unit(1, 1, 0.4)).plates, ["A"]);
  assert.ok(s.solidAngles.A < pi / 2);
  assert.throws(() => s.remove("Q"), /Hilfspunkt/);
});

test("The polygon map refuses an unsupported curve instead of moving a cap edge", () => {
  assert.throws(() => surface({ ...octant().data, curve: "smallCircle" }), /Großkreisbögen/);
});

test("Rotating the reference frame leaves velocities relative to a moving boundary unchanged", () => {
  const s = octant();
  const a = new Vector3(1, -2, 7).divideScalar(6371);
  const b = new Vector3(4, 8, -3).divideScalar(6371);
  const frame = new Vector3(3, 5, 10).divideScalar(6371);
  // Bei X zeigt die Normale des Bogens XY nach -Z. Die Drehung des
  // Bezugssystems trägt hier +5 mm/Jahr in Normalenrichtung bei.
  const before = s.measure("A", 0, 0, a, b, 4);
  const after = s.measure("A", 0, 0, a.clone().sub(frame), b.clone().sub(frame), 4 - 5);
  for (const field of ["normal", "parallel", "approachA", "approachB"])
    near(after[field], before[field]);
  near(before.approachA + before.approachB, -before.normal);
});
