import { test } from "node:test";
import assert from "node:assert/strict";
import { freeEdgeRounds, forceResult } from "../src/freeEdge.js";
import { initialMesh, subdivideAll } from "../src/specimen.js";
import { cornerStress, compareStress, stressStudy } from "../src/stressWindows.js";

test("A window cutting two triangles counts partial areas and signed stress", () => {
  const mesh = {
    nodes: [
      [0, 3000],
      [1000, 3000],
      [1000, 4000],
      [0, 4000],
    ],
    faces: [
      [0, 1, 2],
      [0, 2, 3],
    ],
  };
  const B = { mesh, stress: [-2e6, 6e6] };
  // Unter der Diagonalen liegen 500²/2 von 750² m², also 2/9 Zug.
  // Nur Rundung der Division in Pa zulassen.
  const result = cornerStress(B, 750);
  assert.equal(result.area, 750 ** 2);
  assert.ok(Math.abs(result.mean - (38 / 9) * 1e6) < 1e-8);
  assert.equal(result.peak, 6e6);
  assert.throws(() => cornerStress(B, 1100), /Messfläche/);
  assert.throws(() => cornerStress({ mesh, stress: [1] }, 250), /Spannungsfeld/);
});

test("Uniform tension is independent of window size and mesh refinement", () => {
  const coarse = initialMesh();
  for (const mesh of [coarse, subdivideAll(coarse)]) {
    const B = { mesh, stress: mesh.faces.map(() => -3e6) };
    for (const length of [125, 250, 500, 837]) {
      const { mean, peak } = cornerStress(B, length);
      assert.equal(peak, -3e6);
      assert.equal(mean, -3e6);
    }
  }
});

test("The stress check requires two consecutive passes and handles a sign change", () => {
  const first = compareStress([100, 99]);
  assert.equal(first.pass, false);
  const second = compareStress([100, 99], first);
  assert.equal(second.pass, true);
  assert.equal(second.stable, false);
  assert.equal(compareStress([100, 99], second).stable, true);
  assert.equal(compareStress([-100, -99], second).change, 2);
  assert.equal(compareStress([-100, 100], second).spread, 2);
});

test("At −5 km the 500 m mean still fails across meshes after the force has settled", () => {
  const rounds = [...freeEdgeRounds(-5000)];
  const forces = forceResult(rounds);
  assert.equal(forces.history.length, 6);
  const windows = stressStudy(rounds);
  assert.deepEqual(
    windows.map((w) => w.length),
    [125, 250, 500],
  );
  assert.deepEqual(
    windows.map((w) => w.history.at(-1).stable),
    [true, true, false],
  );
  const [, medium, wide] = windows;
  assert.equal(medium.history.length, 7);
  const end = medium.history.at(-1);
  // Bericht auf 0,001 MPa bzw. 0,001 Prozentpunkte gerundet.
  assert.ok(Math.abs(end.values[1] / 1e6 - 10.192) < 0.0005);
  assert.ok(Math.abs(end.peaks[1] / 1e6 - 131.033) < 0.0005);
  assert.ok(Math.abs(end.spread * 100 - 0.338) < 0.0005);
  assert.ok(Math.abs(wide.history.at(-1).spread * 100 - 1.122) < 0.0005);
  assert.ok(wide.history.at(-1).change < 0.001);
  assert.equal(wide.history[4].pass, true);
  assert.equal(wide.history[5].pass, false);
  // Die Auswertung darf den Abbruch von E2.15 nicht verschieben.
  assert.deepEqual(forceResult(rounds), forces);
});

test("At −3.5 km all three windows meet both criteria through round six", () => {
  for (const { history } of stressStudy(freeEdgeRounds(-3500))) {
    assert.equal(history.length, 7);
    assert.equal(history.at(-1).stable, true);
    assert.ok(history.at(-1).peaks[1] > history[0].peaks[1]);
  }
});

test("The open gap has zero stress without a spurious convergence claim", () => {
  for (const { history } of stressStudy(freeEdgeRounds(-5500))) {
    assert.equal(history.length, 1);
    assert.deepEqual(history[0].values, [0, 0]);
    assert.deepEqual(history[0].peaks, [0, 0]);
    assert.equal(history[0].spread, 0);
    assert.equal(history[0].stable, false);
  }
});
