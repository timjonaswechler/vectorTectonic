import { refineEdges, edgeKey } from "../src/refinement.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { freeEdgeStudy, compareForces, materialMeshes, refineFreeEnds } from "../src/freeEdge.js";
import { initialMesh, subdivideAll } from "../src/specimen.js";
import { solveContact } from "../src/bilateral.js";
import { materialState, transfer } from "../src/material.js";

const narrow = freeEdgeStudy(-5000),
  wide = freeEdgeStudy(-3500);
function near(actual, expected, tol) {
  assert.ok(Math.abs(actual - expected) <= tol, actual + " statt " + expected);
}

test("A small spread is insufficient while both meshes still drift", () => {
  const rows = (forces) => forces.map((force) => ({ force }));
  const now = rows([100, 99]);
  const check = compareForces(now, rows([80, 81]));
  assert.equal(check.spread, 0.01);
  assert.equal(check.change, 0.2);
  assert.equal(check.pass, false);
  assert.equal(compareForces(now, now).pass, true);
  assert.equal(compareForces(now).pass, false);
});

test("Both published free-end cases fall below 1% in two consecutive local refinements", () => {
  // E2.14 reports the initial spreads to two decimal places in percent.
  for (const [run, expected] of [
    [narrow, 12.6],
    [wide, 1.26],
  ]) {
    const { history } = run;
    near(history[0].spread * 100, expected, 0.005);
    assert.equal(run.status, "stable");
    for (const step of history.slice(-2)) {
      assert.ok(step.change !== null && step.change <= 0.01);
      assert.ok(step.spread <= 0.01);
      for (const row of step.rows) {
        assert.ok(row.force > 0 && row.contacts.length > 1);
        // Original balance and gap tolerances of the sliding solver.
        assert.ok(row.residual <= 0.01);
        assert.ok(row.minGap >= -1e-9);
      }
    }
  }
});

test("A sliding edge refines different material addresses and leaves the far side untouched", () => {
  const start = narrow.history[0].rows[0],
    end = narrow.history.at(-1).rows[0];
  // B endet bei +4000 m. Nach −5000 m Versatz liegt das Ende auf
  // Höhe −1000 m von A. Jeweils nur der Nahbereich darf wachsen.
  for (const [side, y] of [
    ["A", -1000],
    ["B", 4000],
  ]) {
    const nodes = end[side].mesh.nodes;
    const added = nodes.slice(start[side].mesh.nodes.length);
    assert.ok(added.length > 0);
    assert.ok(added.every(([d, t]) => Math.hypot(d, t - y) < 2000));
    assert.ok(added.some(([d, t]) => d === 0 && Math.abs(t - y) < 10));
  }
  assert.notEqual(end.A.mesh.faces.length, end.B.mesh.faces.length);
  // Spiegelprobe mit einem belasteten unteren Ende zwischen zwei
  // Materialpunkten. Am unbelasteten oberen Ende bleibt das Netz gleich.
  const edge = [
    { y: 0, address: -2000 },
    { y: 4000, address: 2000 },
  ];
  const mesh = initialMesh();
  const next = refineFreeEnds(
    mesh,
    {
      A: { edge },
      rows: [
        { y: 1000, force: 10 },
        { y: 4000, force: 0 },
      ],
    },
    "A",
    100,
  );
  assert.ok(next.nodes.length > mesh.nodes.length);
  assert.ok(next.nodes.slice(mesh.nodes.length).every(([, t]) => t <= 0));
});

test("The open control has exactly 62.5 mm gap and adds no triangles", () => {
  // 3.5 km from the tip: (3.5/2)² m clearance minus 3 m approach.
  const { status, history } = freeEdgeStudy(-5500);
  assert.equal(status, "unloaded");
  assert.equal(history.length, 1);
  for (const row of history[0].rows) {
    near(row.minGap, 0.0625, 1e-9);
    assert.equal(row.force, 0);
    assert.equal(row.contacts.length, 0);
  }
});

test("Both material maps conserve each plate's volume when the solver mesh changes", () => {
  // 8 km × 8 km, less the integral of (y−2000)²/2000² along A.
  const missing = (2000 ** 3 - (-6000) ** 3) / (3 * 2000 ** 2);
  for (const run of [narrow, wide])
    for (const round of run.history)
      for (const r of round.rows)
        for (const side of ["A", "B"]) {
          const expected = (8000 ** 2 - (side === "A" ? missing : 0)) * 32000;
          // Same relative volume tolerance as in E2.4.
          near(r[side].volume, expected, 1e-11 * expected);
          r[side].layers.forEach((layer, i) => {
            near(layer.volume, expected, 1e-11 * expected);
            assert.equal(layer.stress.length, materialMeshes[i].faces.length);
            assert.equal(layer.change.length, layer.stress.length);
          });
        }
});

test("Area averages preserve the sign and integral of the stress field", () => {
  const mesh = initialMesh(),
    uniform = subdivideAll(mesh),
    [a, b] = uniform.faces[0],
    fine = refineEdges(uniform, new Set([edgeKey(a, b)]));
  const state = materialState(solveContact(fine, { center: null, approach: 0 }), "A");
  // Zwei Achtel mit −6 und −2 MPa, drei Viertelzellen mit 2, 6, 8 MPa.
  // Das Flächenmittel ist 3 MPa. Ein einfaches Mittel ergäbe 1,6 MPa.
  const values = new Float64Array(fine.faces.length);
  values.set([-6e6, -2e6, 2e6, 6e6, 8e6]);
  const { cells } = transfer(state, mesh, undefined, values);
  near(cells[0].mean, 3e6, 1e-8);
  assert.ok(cells.slice(1).every((c) => c.mean === 0));
  assert.throws(() => transfer(state, mesh, undefined, [42]), /Lösungsnetz/);
});
