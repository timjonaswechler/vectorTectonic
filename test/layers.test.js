import { test } from "node:test";
import assert from "node:assert/strict";
import { contactModel, solveLayers, pressureLayer, thicknessLayer } from "../src/layers.js";
import { locateMark } from "../src/material.js";
import { initialMesh, subdivideAll } from "../src/specimen.js";

function near(x, y, eps) {
  assert.ok(Math.abs(x - y) <= eps, x + " statt " + y);
}

test("A saved contact model restores the material inputs without a mesh, load or solver result", () => {
  const model = contactModel(null);
  model.B.origin = "Kruste 7";
  model.B.marks[0] = { id: "P", address: [4000, 0] };
  model.B.thickness = 24000;
  model.B.young = 30e9;
  const json = JSON.stringify(model);
  const loaded = JSON.parse(json);
  assert.deepEqual(Object.keys(loaded).sort(), ["A", "B", "center", "format"]);
  assert.deepEqual(Object.keys(loaded.B).sort(), ["marks", "origin", "thickness", "young"]);
  const s = solveLayers(loaded);
  assert.equal(JSON.stringify(loaded), json);
  assert.equal(s.B.material.volume, 8000 ** 2 * 24000);
  // Zwei gleich steife Blöcke verkürzen sich jeweils um 1,5 m.
  // P in der Mitte folgt dem halben Weg. Rundungsreserve 1 nm bzw.
  // 0,01 N bei Kräften um 10¹⁰ N wie in der E2.3-Gleichgewichtsprüfung.
  loaded.B.marks[0].address[0] = 0;
  const p = locateMark(s.B, s.B.material.marks[0]);
  assert.equal(p.id, "P");
  assert.equal(p.origin, "Kruste 7");
  near(p.dx, -0.75, 1e-9);
  near(s.sample.force, 30e9 * 1.5, 0.01);
  assert.throws(() => locateMark(s.A, p), /Herkunft/);
});

test("The model rejects ambiguous identities and addresses before solving", () => {
  const m = contactModel();
  m.B.marks[0].id = "A1";
  assert.throws(() => solveLayers(m), /Kennung/);
  m.B.marks[0].id = "B1";
  m.B.marks[0].address = [-1, 0];
  assert.throws(() => solveLayers(m), /außerhalb/);
});

test("A boundary bin receives only the intersecting fraction of each force", () => {
  // 1, 3 und 2 N/m. Von der mittleren Zelle liegen 3 km links und 1 km rechts.
  const sample = {
    rim: [
      { lo: -4000, hi: -3000, force: 1000 },
      { lo: -3000, hi: 1000, force: 12000 },
      { lo: 1000, hi: 4000, force: 6000 },
    ],
  };
  assert.deepEqual(pressureLayer({ sample }, 2), [
    { lo: -4000, hi: 0, force: 10000, pressure: 2.5 },
    { lo: 0, hi: 4000, force: 9000, pressure: 2.25 },
  ]);
  assert.throws(() => pressureLayer({ sample }, 0), /Abschnitt/);
});

test("A straight joint keeps 7.5 MPa even with unequal source cells and unmatched bins", () => {
  const s = solveLayers(contactModel(null));
  // 3 m / (8 km / 30 GPa + 8 km / 60 GPa). 0,001 Pa entspricht
  // weniger als 2 × 10⁻¹⁰ relativ, für die Rundung des Gleichgewichts.
  for (const n of [1, 7, 32, 63]) for (const b of pressureLayer(s, n)) near(b.pressure, 7.5e6, 0.001);
  near(s.sample.force, 60e9, 0.01);
});

test("Independent layers preserve force, volume and point motion while cell averages change", () => {
  const s = solveLayers(contactModel());
  const snapshot = JSON.stringify(s.sample);
  const coarse = thicknessLayer(s, initialMesh());
  const fine = thicknessLayer(s, subdivideAll(initialMesh()));
  for (const n of [8, 31, 64]) {
    const bins = pressureLayer(s, n);
    near(
      bins.reduce((sum, b) => sum + b.pressure * (b.hi - b.lo), 0),
      s.sample.force,
      0.01,
    );
  }
  assert.equal(s.sample.width, 4125);
  for (const side of ["A", "B"]) {
    const original = s[side];
    for (const layer of [coarse[side], fine[side]]) {
      // Wie in der Materialbilanz bleibt 10⁻¹¹ relativ für Schnittpolygone.
      const volume = layer.cells.reduce((sum, c) => sum + c.thickness * c.current, 0);
      near(volume, original.material.volume, original.material.volume * 1e-11);
      for (const mark of original.material.marks) {
        const a = locateMark(original, mark),
          b = locateMark(layer, mark);
        assert.deepEqual([a.dx, a.dy], [b.dx, b.dy]);
      }
    }
  }
  const mean = (layer) => layer.A.cells[locateMark(layer.A, s.A.material.marks[0]).cells[0]].thickness;
  assert.ok(Math.abs(mean(coarse) - mean(fine)) > 1);
  assert.equal(JSON.stringify(s.sample), snapshot);
  const other = solveLayers(contactModel(), { method: "edge" });
  assert.equal(other.sample.width, 4312.5);
  assert.deepEqual(other.A.material, s.A.material);
});

test("Unloading removes pressure and thickening on both sides", () => {
  const s = solveLayers(contactModel(), { approach: 0 });
  assert.equal(s.sample.width, 0);
  assert.ok(pressureLayer(s, 32).every((b) => b.force === 0));
  for (const layer of Object.values(thicknessLayer(s, initialMesh())))
    for (const c of layer.cells) near(c.thickness, 32000, 1e-9);
});
