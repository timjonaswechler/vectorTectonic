import { test } from "node:test";
import assert from "node:assert/strict";
import { bilateral } from "../src/bilateral.js";
import { initialMesh, subdivideAll } from "../src/specimen.js";
import { materialState, transfer, recalculate, locateMark, thickness } from "../src/material.js";

// 1e-5 m² bei 64 Mio. m² und 1e-6 m bei 32 km erlauben Summationsfehler
// über Hunderte von Teilflächen, weit unter dem Sehnenfehler von mehreren m².
function near(v, expected, tol = 1e-5) {
  assert.ok(Math.abs(v - expected) <= tol, v + " statt " + expected);
}
const loaded = bilateral(),
  relaxed = bilateral({ approach: 0 });
function affine(map) {
  const mesh = initialMesh();
  const points = mesh.nodes.map(([x, y]) => {
    const [u, v] = map(x, y);
    return { dx: u - x, dy: v - y };
  });
  return materialState({ mesh, B: { points }, center: null }, "B");
}
test("B5: 800 km² of visible ground alone cannot determine thickness", () => {
  const area = 1000e6,
    visible = 800e6,
    volume = area * 32000;
  near(thickness(volume, visible), 40000);
  near(thickness(volume, visible + 200e6), 32000);
  // Dieselbe Verkürzung mit und ohne seitlichen Ausgleich.
  const compressed = affine((x, y) => [0.8 * x, y]);
  near(compressed.current, 51.2e6);
  near(compressed.thickness, 40000, 1e-6);
  const spread = affine((x, y) => [0.8 * x, 1.25 * y]);
  near(spread.current, 64e6);
  near(spread.thickness, 32000, 1e-6);
});
test("Rotation, translation and simple shear conserve area, inversion fails", () => {
  for (const map of [(x, y) => [15 - y, x + 10], (x, y) => [x + 0.125 * y, y]]) {
    const state = affine(map);
    near(state.current, 64e6);
    for (const c of state.cells) near(c.thickness, 32000, 1e-6);
  }
  assert.throws(() => affine((x, y) => [-x, y]), /Umgekehrte/);
  assert.throws(() => thickness(10, 0), /Fläche/);
});
test("The parabolic headland has one area across resolutions even when chord samples change", () => {
  // Integral y²/2000² von -4000 bis +4000. Trapezfehler bei 8 bzw. 16 Intervallen.
  const area = 64e6 - 32000 / 3;
  const a = materialState(relaxed.coarse, "A");
  near(a.reference, area);
  near(a.reference - a.chordArea, 1000 / 3);
  near(transfer(a, loaded.uniform.mesh).chordArea, area - 250 / 3);
  for (const { mesh } of Object.values(loaded)) {
    const state = transfer(a, mesh);
    near(state.current, area);
    near(state.reference, area);
    for (const c of state.cells) near(c.thickness, 32000, 1e-6);
  }
  const offset = materialState(bilateral({ center: 2000, approach: 0 }).coarse, "A");
  near(offset.reference, area - 8000);
});
test("Flat E2.3 solution uses the area ratio including the free transverse strain", () => {
  const flat = bilateral({ center: null }).regional;
  for (const [side, strain] of [
    ["A", 2 / 8000],
    ["B", 1 / 8000],
  ]) {
    const s = materialState(flat, side);
    const factor = (1 - strain) * (1 + 0.25 * strain);
    near(s.current, 64e6 * factor);
    near(s.thickness, 32000 / factor, 1e-6);
  }
});
test("Loaded material survives regional, uniform and coarse remaps without smoothing or drift", () => {
  for (const side of ["A", "B"]) {
    const first = materialState(loaded.regional2, side);
    let s = first;
    const area = side === "A" ? 64e6 - 32000 / 3 : 64e6;
    assert.ok(first.current < area && first.thickness > 32000);
    for (const key of ["uniform", "regional", "coarse", "regional2"]) {
      s = transfer(s, loaded[key].mesh);
      assert.equal(s.material, first.material);
      near(s.volume, area * 32000, 0.5);
      near(s.current, first.current);
      near(
        s.cells.reduce((sum, c) => sum + c.thickness * c.current, 0),
        area * 32000,
        0.5,
      );
      for (const mark of first.material.marks) {
        const p = locateMark(s, mark),
          old = locateMark(first, mark);
        assert.equal(p.id, mark.id);
        assert.equal(p.origin, "K-" + side);
        near(p.x + p.dx, old.x + old.dx, 1e-9);
        near(p.y + p.dy, old.y + old.dy, 1e-9);
      }
    }
    for (const [i, c] of s.cells.entries()) {
      near(c.volume, first.cells[i].volume, 0.01);
      near(c.current, first.cells[i].current);
    }
  }
});
test("Unloading removes thickening and reloading preserves marker identity", () => {
  const start = materialState(loaded.regional2, "A");
  const p = start.material.marks[0];
  const off = recalculate(start, relaxed.coarse);
  near(off.thickness, 32000, 1e-6);
  near(locateMark(off, p).dx, 0);
  const on = recalculate(off, loaded.regional2);
  assert.equal(on.material.marks[0], p);
  near(on.thickness, start.thickness, 1e-6);
  assert.throws(() => recalculate(on, { ...loaded.regional2, center: null }), /Ausgangsform/);
  assert.throws(() => locateMark(on, { ...p, origin: "K-B" }), /Herkunft/);
  assert.throws(() => locateMark(on, { ...p, address: [9000, 0] }), /außerhalb/);
});
test("An edge marker has one location even with reversed cell order", () => {
  const state = affine((x, y) => [x - y / 4, y + x / 8]);
  const mark = { origin: "K-B", id: "on-edge", address: [500, -3500] };
  for (const mesh of [state.mesh, { ...state.mesh, faces: [...state.mesh.faces].reverse() }]) {
    const p = locateMark(transfer(state, mesh), mark);
    assert.equal(p.cells.length, 2);
    near(p.x + p.dx, 1375, 1e-9);
    near(p.y + p.dy, -3437.5, 1e-9);
  }
});
test("Mixed coarse cells preserve spatially varying mass when diagonals change", () => {
  const mesh = initialMesh();
  // Linke Hälfte wird um 10 % schmaler, rechte um 10 % breiter.
  const s = affine((x, y) => [x - 0.1 * Math.min(x, 8000 - x), y]);
  const across = {
    nodes: [
      [0, -4000],
      [8000, -4000],
      [8000, 4000],
      [0, 4000],
    ],
    faces: [
      [0, 1, 3],
      [1, 2, 3],
    ],
  };
  const mixed = transfer(s, across);
  near(mixed.current, 64e6);
  // Das erste Dreieck liegt zu 3/4 links und 1/4 rechts.
  near(mixed.cells[0].current, 32e6 * 0.95);
  near(mixed.cells[1].current, 32e6 * 1.05);
  const again = transfer(mixed, subdivideAll(mesh));
  near(again.cells[0].thickness, 32000 / 0.9, 1e-6);
  near(again.cells.at(-1).thickness, 32000 / 1.1, 1e-6);
});
test("A missing triangle and a duplicate cannot cancel in a whole-area check", () => {
  const s = materialState(loaded.coarse, "A");
  const faces = s.mesh.faces.slice();
  faces[0] = faces[1];
  assert.throws(() => transfer(s, { ...s.mesh, faces }), /Doppelte Kante/);
  assert.throws(() => transfer(s, { ...s.mesh, faces: faces.slice(2) }), /Offene Innenkante/);
});
test("Mesh change and new solve are distinct even at identical drive", () => {
  const start = materialState(loaded.regional2, "A");
  const frozen = transfer(start, loaded.coarse.mesh);
  const recomputed = recalculate(frozen, loaded.coarse);
  const mark = start.material.marks[0];
  const p = locateMark(start, mark),
    q = locateMark(frozen, mark);
  near(frozen.thickness, start.thickness, 1e-6);
  assert.notEqual(p.cells[0], q.cells[0]);
  assert.ok(Math.abs(start.cells[p.cells[0]].thickness - frozen.cells[q.cells[0]].thickness) > 1e-6);
  // Die diskreten Lösungen am Vorsprung unterscheiden sich noch messbar.
  assert.ok(Math.abs(frozen.thickness - recomputed.thickness) > 1e-6);
  near(recomputed.thickness, materialState(loaded.coarse, "A").thickness, 1e-6);
  near(recomputed.volume, start.volume, 0.5);
});
test("A curved boundary with a uniform imposed displacement gradient uses both components", () => {
  const mesh = initialMesh();
  // x' = x + a·y, y' = b·y. Die Scherung trägt nichts zur Flächenänderung bei.
  const a = 0.01,
    b = 0.98;
  const points = mesh.nodes.map(([, y]) => ({ dx: a * y, dy: (b - 1) * y }));
  const state = materialState({ mesh, A: { points }, center: 0 }, "A");
  const fine = transfer(state, loaded.regional2.mesh);
  near(fine.current, b * (64e6 - 32000 / 3));
  for (const cell of fine.cells) near(cell.thickness, 32000 / b, 1e-6);
});
