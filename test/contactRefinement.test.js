import { test } from "node:test";
import assert from "node:assert/strict";
import { contactSamples, limits } from "../src/contactStudy.js";
import { refineInterior, refinementStudy } from "../src/contactRefinement.js";
import { cross } from "../src/overlay.js";

test("A jump on B alone splits two interior edges once and keeps the rim intact", () => {
  // Dreieck 0 grenzt an die Fuge und an zwei Dreiecke mit anderer
  // Dehnung. Die dritte Innenkante hat beidseitig denselben Wert.
  const mesh = {
    nodes: [
      [0, 0],
      [4, 2],
      [0, 6],
      [8, 0],
    ],
    faces: [
      [0, 1, 2],
      [0, 3, 1],
      [1, 3, 2],
    ],
  };
  const field = (values) => ({ strains: values.map((xx) => ({ xx, xy: 0, yy: 0 })) });
  const result = refineInterior({ mesh, A: field([0, 0, 0]), B: field([0, 1e-4, 1e-4]) });
  assert.deepEqual(result.nodes.slice(4).sort(), [
    [2, 1],
    [2, 4],
  ]);
  assert.equal(result.faces.length, 7);
  assert.ok(result.faces.some((f) => f.includes(0) && f.includes(2)));
  let area = 0;
  for (const face of result.faces) {
    const twice = cross(...face.map((i) => result.nodes[i]));
    assert.ok(twice > 0);
    area += twice / 2;
  }
  assert.equal(area, 24);
  for (const [a, b] of [
    [0, 1],
    [1, 2],
  ]) {
    assert.ok(!result.faces.some((f) => f.includes(a) && f.includes(b)));
  }
});

test("A straight joint and unloading need no extra nodes on either level", () => {
  for (const flat of [true, false]) {
    const study = refinementStudy(contactSamples(flat ? { center: null } : { approach: 0 }));
    for (const v of study.variants)
      for (const l of v.levels)
        for (const r of l.rows) {
          assert.deepEqual(r.added, []);
          // 7,5 MPa × 8 km × 1 m. Rundungsreserve 0,01 N wie in E2.3.
          assert.ok(Math.abs(r.force - (flat ? 60e9 : 0)) <= 0.01);
          assert.equal(r.width, flat ? 8000 : 0);
          assert.ok(v.profile);
        }
  }
});

for (const approach of [3, 1.5, 0.1]) {
  test("Joint refinement checks both scales and the full rim at " + approach + " m", () => {
    const study = refinementStudy(contactSamples({ approach }));
    const [base, rim, inside, both] = study.variants;
    assert.deepEqual(
      both.levels.map((l) => l.spacing),
      [125, 62.5],
    );
    for (const [k, level] of both.levels.entries()) {
      assert.equal(level.rows.length, 3);
      for (const [j, row] of level.rows.entries()) {
        const original = base.levels[k].rows[j];
        const extra = rim.levels[k].rows[j].added;
        const inner = inside.levels[k].rows[j];
        assert.deepEqual(
          inner.rim.map((p) => p.y),
          original.rim.map((p) => p.y),
        );
        assert.ok(inner.added.length > 0 && inner.added.every(([d]) => d > 0));
        // Beide Flanken der zusammenhängenden Kontaktzone halbieren,
        // auch wenn der ursprüngliche Abstand schon 62,5 m beträgt.
        assert.equal(original.bands.length, 1);
        assert.deepEqual(extra, [
          [0, original.bands[0].from],
          [0, original.bands[0].to],
        ]);
        assert.deepEqual(row.added, [...inner.added, ...extra]);
        assert.equal(row.faces, original.faces + 2 * inner.added.length + extra.length);
        assert.ok(row.residual <= 0.01);
        assert.ok(row.overlap <= level.tolerance);
      }
    }
    // Netzempfindlichkeit der Probe, keine bekannte exakte Kraft.
    assert.ok(both.peak.force < base.peak.force);
    assert.ok(both.peak.width <= limits.width);
    assert.equal(both.stable.force, approach !== 0.1);
    assert.ok(both.profile);
    if (approach === 1.5) {
      // Ohne neue Randpunkte wandert Last auf eine 250-m-Kante.
      // Sehnenfehler der Parabel in m, bis auf 1 nm Rundung.
      const r = inside.levels[0].rows[0];
      assert.ok(Math.abs(r.overlap - (250 / 4000) ** 2) < 1e-9);
      assert.ok(!inside.profile && !inside.stable.width);
      assert.ok(!rim.stable.force);
    }
    if (approach === 3) assert.ok(!base.stable.width && !rim.stable.width);
  });
}
