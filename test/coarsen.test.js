import { test } from "node:test";
import assert from "node:assert/strict";
import { bilateral } from "../src/bilateral.js";
import { materialState, locateMark, transfer } from "../src/material.js";
import { compact, decode } from "../src/coarsen.js";

const local = bilateral().regional2;
const state = materialState(local, "A");
const saved = compact(state);
const restored = decode(saved.json);
function near(v, x, e) {
  assert.ok(Math.abs(v - x) <= e, v + " statt " + x);
}

test("A snapshot retains only surviving nodes, faces and motions, with no background field", () => {
  const doc = JSON.parse(saved.json);
  assert.deepEqual(Object.keys(doc).sort(), ["material", "mesh", "motion", "version"]);
  assert.deepEqual(Object.keys(doc.mesh).sort(), ["faces", "nodes"]);
  assert.equal(doc.motion.length, doc.mesh.nodes.length);
  assert.ok(doc.mesh.nodes.length < local.mesh.nodes.length);
  assert.ok(doc.mesh.faces.length < local.mesh.faces.length);
  assert.equal(restored.field.patches.length, doc.mesh.faces.length);
  assert.deepEqual(restored.material, state.material);
  assert.notEqual(restored.material, state.material);
  // Die Datei muss auch nach dem Löschen der Eingabedaten genügen.
  const input = materialState(local, "B");
  const { json } = compact(input);
  const old = input.current;
  input.field.patches.length = 0;
  near(decode(json).current, old, 1e-5);
});

test("Boundary, contact, markers and material budget survive a standalone reload", () => {
  for (const side of ["A", "B"]) {
    const original = materialState(local, side);
    const after = decode(compact(original).json);
    near(after.current, original.current, 1e-5);
    near(after.volume, original.volume, 0.5);
    for (const mark of original.material.marks) {
      const p = locateMark(original, mark),
        q = locateMark(after, mark);
      near(p.x + p.dx, q.x + q.dx, 1e-9);
      near(p.y + p.dy, q.y + q.dy, 1e-9);
    }
    for (const [i, [d, y]] of local.mesh.nodes.entries()) {
      const p = local[side].points[i];
      const q = locateMark(after, { address: [d, y], origin: original.material.origin });
      const edge = d === 0 || d === 8000 || Math.abs(y) === 4000;
      // Originalknoten sind unabhängige Stützwerte. 1 nm Rundungsspielraum.
      near(Math.hypot(p.dx - q.dx, p.dy - q.dy), 0, edge ? 1e-9 : 0.010000001);
      if (edge) assert.ok(after.mesh.nodes.some(([a, b]) => d === a && y === b));
    }
    // Zusätzlich die Schwerpunkte der feinen Dreiecke prüfen.
    for (const [i, f] of local.mesh.faces.entries()) {
      const pts = f.map((k) => local[side].points[k]);
      const mean = (k) => pts.reduce((s, p) => s + p[k], 0) / 3;
      const mark = { address: [mean("depth"), mean("y")], origin: original.material.origin };
      const q = locateMark(after, mark);
      near(Math.hypot(mean("dx") - q.dx, mean("dy") - q.dy), 0, 0.010000001);
      for (const j of q.cells) near(after.cells[j].thickness, original.cells[i].thickness, 2.000001);
    }
  }
});

test("Stricter limits retain local detail, uniform compression admits almost exact removal", () => {
  const strict = decode(compact(state, { shift: 1e-10, thickness: 1e-6 }).json);
  assert.ok(strict.mesh.nodes.length > restored.mesh.nodes.length);
  const flat = materialState(bilateral({ center: null }).uniform, "A");
  const reduced = decode(compact(flat, { shift: 1e-9, thickness: 1e-6 }).json);
  assert.ok(reduced.mesh.nodes.length < flat.mesh.nodes.length);
  for (const cell of reduced.cells)
    near(cell.thickness, 32000 / ((1 - 2 / 8000) * (1 + (0.25 * 2) / 8000)), 1e-6);
  assert.throws(() => compact(transfer(state, flat.mesh)), /Lösungsnetz/);
  assert.throws(() => compact(state, { shift: -1, thickness: 1 }), /Fehlergrenze/);
});

test("Incomplete snapshots and corrupt origins fail at import", () => {
  for (const corrupt of [
    (d) => d.motion.pop(),
    (d) => d.material.marks.pop(),
    (d) => (d.material.marks[0].origin = "K-B"),
    (d) => (d.material.marks[0].id = d.material.marks[1].id),
    (d) => (d.material.volume *= 2),
    (d) => d.mesh.faces.pop(),
    (d) => d.version++,
    (d) => (d.mesh.nodes[0][0] = null),
    (d) => d.mesh.faces[0].push(0),
    (d) => (d.motion[0][0] = null),
  ]) {
    const doc = JSON.parse(saved.json);
    corrupt(doc);
    assert.throws(() => decode(JSON.stringify(doc)));
  }
});
