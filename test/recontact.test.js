import { test } from "node:test";
import assert from "node:assert/strict";
import { freshLocal, localStep, localStepOn } from "../src/localCycle.js";
import { meshes, recontactStudy } from "../src/recontact.js";
import { cross } from "../src/overlay.js";
import { size } from "../src/specimen.js";

function near(actual, expected, tolerance) {
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + " statt " + expected);
}

test("A strip adds conforming edges per side without changing the material area", () => {
  assert.deepEqual(
    meshes.map((m) => m.faces.length),
    [512, 528, 720, 912, 2048],
  );
  for (const [index, mesh] of meshes.entries()) {
    const boundary = new Set();
    let area = 0;
    for (const face of mesh.faces) {
      area += cross(...face.map((i) => mesh.nodes[i])) / 2;
      for (const [j, a] of face.entries()) {
        const b = face.at(j - 1);
        if (!boundary.delete(b + ":" + a)) boundary.add(a + ":" + b);
      }
    }
    assert.equal(area, size ** 2);
    for (const edge of boundary) {
      const [[x, y], [u, v]] = edge.split(":").map((i) => mesh.nodes[i]);
      assert.ok((x === u && (x === 0 || x === size)) || (y === v && Math.abs(y) === size / 2));
    }
    assert.equal(mesh.nodes.filter(([x]) => !x).length, index ? 33 : 17);
  }
});

test("The crossed histories reproduce E2.18 and isolate both phases of the load path", () => {
  const { matrix, rows } = recontactStudy(1000);
  // Die Kraft ist im Bericht auf 0,001 GN und der Spalt auf 1 mm gerundet.
  const expected = [
    [4.745, 4.643],
    [4.681, 4.579],
  ];
  for (const [i, row] of matrix.entries())
    for (const [j, r] of row.entries()) {
      near(r.force / 1e9, expected[i][j], 0.0005);
      assert.ok(r.residual <= 0.01);
    }
  near(rows[0].gap, 0.531, 0.0005);
  near(rows.at(-1).gap, 0.539, 0.0005);
  assert.deepEqual(
    rows.map((r) => r.pass),
    [false, false, true, true, true],
  );
  assert.ok(rows[1].difference > rows[0].difference);
  near(rows[3].difference * 100, 0.134, 0.0005);
});

test("Smaller material cells change the force on the very same solver mesh", () => {
  const { rows } = recontactStudy(500);
  assert.deepEqual(
    rows.map((r) => r.pass),
    [false, false, true, true, true],
  );
  for (const r of rows) {
    assert.equal(r.memory.A.length, 256);
    assert.ok(r.residual <= 0.01);
  }
  near(rows[2].difference * 100, 0.78, 0.0005);
  near(rows[4].force / 1e9, 4.426, 0.0005);
  near(rows[4].gap, 0.561, 0.0005);
});

test("A flat margin returns to the analytical force independently of local refinement", () => {
  // Bei 3 m bleiben 0,7 m. Die restlichen 0,3 m bei 1 m Vorschub
  // erzeugen 0,75 MPa auf 8000 m². 1 nm und 0,01 N wie in E2.18.
  for (const cellSize of [1000, 500]) {
    const peak = localStepOn(meshes[0], freshLocal(null, false, cellSize), 3);
    const open = localStepOn(meshes[3], peak.memory, 0);
    const second = localStepOn(meshes[3], open.memory, 1);
    near(Math.min(...open.rim.map((p) => p.gap)), 0.7, 1e-9);
    near(open.force, 0, 0.01);
    near(second.force, 6e9, 0.01);
    assert.deepEqual(second.memory, peak.memory);
  }
});

test("Old E2.18 states retain 1 km cells and inconsistent memory is rejected", () => {
  const old = freshLocal();
  delete old.cellSize;
  near(localStep(old, 1).force / 1e9, 10.752, 0.0005);
  assert.throws(() => freshLocal(0, false, 750), /Materialzellgröße/);
  // E2.21 erlaubt inzwischen mehrere Zellen im gleichen Dreieck.
  assert.equal(localStep(freshLocal(0, false, 500), 1, 0).memory.A.length, 256);
  assert.throws(() => localStep({ ...old, cellSize: 500 }, 1), /Zellzahl/);
});
