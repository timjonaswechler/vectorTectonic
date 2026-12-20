import { test } from "node:test";
import assert from "node:assert/strict";
import { assess, contactBands, contactStudy, splitTransitions, spread } from "../src/contactStudy.js";
import { adaptiveContact } from "../src/adaptiveContact.js";

// Wie E2.3: 0,01 N bei Kräften um 10¹⁰ N. Bei Koordinaten und
// Restlücken in m bleibt 1 nm Abstand für Rundungsfehler.
function near(x, y, eps = 1e-9) {
  assert.ok(Math.abs(x - y) <= eps, x + " statt " + y);
}

test("A missing reaction separates two loaded bands even on a nonuniform rim", () => {
  const rim = [
    [-500, 2],
    [-200, 0],
    [0, 2],
    [125, 4],
    [250, 0.01],
    [500, 0],
  ].map(([y, force]) => ({ y, force }));
  assert.deepEqual(contactBands(rim), [
    { from: -500, to: -350 },
    { from: -100, to: 187.5 },
  ]);
  assert.deepEqual(
    contactBands([
      { y: 0, force: 0 },
      { y: 10, force: 2 },
    ]),
    [{ from: 5, to: 10 }],
  );
});

test("Stability requires agreement across methods and across levels independently", () => {
  const stage = (force, width) => {
    const rows = [
      { force, width },
      { force, width },
      { force, width },
    ];
    return { rows, spread: spread(rows) };
  };
  assert.deepEqual(
    spread([
      { force: 0, width: 0 },
      { force: 0, width: 0 },
    ]),
    { force: 0, width: 0 },
  );
  // Bei exakt 1 % und 125 m sind beide Grenzen eingehalten.
  const a = stage(100, 500);
  assert.deepEqual(assess([a, stage(99, 375)]).stable, { force: true, width: true });
  assert.deepEqual(assess([a, stage(98, 500)]).stable, { force: false, width: true });
  const rows = [
    { force: 100, width: 500 },
    { force: 100, width: 600 },
    { force: 100, width: 700 },
  ];
  const b = { rows, spread: spread(rows) };
  assert.deepEqual(assess([b, b]).stable, { force: true, width: false });
  assert.deepEqual(assess([b, stage(100, 600)]).stable, { force: true, width: false });
});

test("Flat analytical pressure and unloaded rim hold on every interior and edge mesh", () => {
  for (const center of [null, 0]) {
    const flat = center === null;
    const study = contactStudy({ center, approach: flat ? 3 : 0 });
    for (const stage of study.stages) {
      for (const row of stage.rows) {
        // 7,5 MPa auf 8000 m × 1 m aus der parallelen E2.3-Probe.
        near(row.force, flat ? 60e9 : 0, 0.01);
        near(row.width, flat ? 8000 : 0);
        near(row.overlap, 0);
        assert.equal(row.bands.length, flat ? 1 : 0);
      }
      assert.equal(stage.probe, null);
    }
    assert.deepEqual(study.stable, { force: true, width: true });
  }
});

test("Transition probe changes only boundary triangles and preserves old node identities", () => {
  const sample = adaptiveContact().steps.at(-1).sample;
  const { nodes, faces } = sample.mesh;
  const split = splitTransitions(sample);
  assert.deepEqual(split.nodes.slice(0, nodes.length), nodes);
  const inserted = split.nodes.slice(nodes.length);
  assert.equal(inserted.length, 2);
  for (const [d, y] of inserted) {
    near(d, 0);
    const i = sample.rim.findIndex((p) => p.y > y);
    const a = sample.rim[i - 1],
      b = sample.rim[i];
    near(y, (a.y + b.y) / 2);
    assert.notEqual(a.force > 0.01, b.force > 0.01);
  }
  assert.equal(split.faces.length, faces.length + 2);
  assert.equal(faces.filter((f) => !split.faces.includes(f)).length, 2);
});

test("The graded comparison uses the same rim coordinates and checks both support reactions", () => {
  const study = contactStudy();
  assert.deepEqual(
    study.stages.map((s) => s.spacing),
    [500, 250, 125, 62.5],
  );
  for (const { spacing, rows, probe, tolerance } of study.stages) {
    const [, edge, inside] = rows;
    const expected = Array.from({ length: 8000 / spacing + 1 }, (_, i) => -4000 + i * spacing);
    for (const r of [edge, inside])
      assert.deepEqual(
        r.rim.map((p) => p.y),
        expected,
      );
    assert.ok(inside.faces > edge.faces);
    for (const row of rows) {
      assert.ok(row.overlap <= tolerance);
      // Unabhängige Kontrolle am mittigen Vorsprung mit geschlossenen Randpunkten.
      near(row.overlap, (spacing / 4000) ** 2);
      near(row.residual, 0, 0.01);
      assert.equal(row.bands.length, 1);
      near(row.bands[0].from, -row.bands[0].to);
    }
    assert.equal(probe.rim.length, rows[0].rim.length + 2);
  }
  // Befund aus #28: ein anderer Innenaufbau kann die Kraft ändern,
  // obwohl am feinsten Rand dieselben Punkte Druck tragen.
  const [local, edge, inside] = study.stages.at(-1).rows;
  assert.ok(Math.abs(edge.force - inside.force) > 0.01);
  assert.deepEqual(edge.bands, inside.bands);
  assert.ok(local.width < edge.width);
  // Bei identischem 62,5-m-Abstand am Übergang ändert ein weiterer
  // tragender Knoten pro Flanke die geschätzte Breite um 125 m.
  const probe = study.stages.at(-1).probe;
  near(edge.width - probe.width, 2 * 62.5);
  assert.ok(probe.width > local.width);
  assert.deepEqual(study.stable, { force: true, width: false });
});

test("At weaker drive similar widths do not guarantee stable force", () => {
  const study = contactStudy({ approach: 1.5 });
  assert.deepEqual(study.stable, { force: false, width: true });
  assert.ok(study.changes.every((c) => c.force < 0.01));
  assert.ok(study.stages.at(-1).spread.force > 0.01);
});
