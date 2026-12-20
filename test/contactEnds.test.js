import { test } from "node:test";
import assert from "node:assert/strict";
import { refineEdges, edgeKey } from "../src/refinement.js";
import { checkEnds, flankIntervals } from "../src/contactEnds.js";
import { sampledBands, contactSamples } from "../src/contactStudy.js";
import { contactRounds } from "../src/contactRounds.js";

test("Equal diagonals in a twice split face preserve mirror symmetry", () => {
  // Gleiche Schenkellängen. Die Mittelpunkte der Schenkel lassen
  // zwei gleich lange Diagonalen zu. Spiegeln kehrt den Umlauf um.
  function triangles(sign) {
    const nodes = [
      [0, 0],
      [2, sign * 2],
      [0, sign * 4],
    ];
    const faces = sign > 0 ? [[0, 1, 2]] : [[2, 1, 0]];
    const mesh = refineEdges({ nodes, faces }, new Set([edgeKey(0, 1), edgeKey(1, 2)]));
    return mesh.faces
      .map((face) =>
        face
          .map((i) => {
            const [x, y] = mesh.nodes[i];
            return [x, Math.abs(y)].join();
          })
          .sort()
          .join(" "),
      )
      .sort();
  }
  assert.deepEqual(triangles(1), triangles(-1));
});

// Erzeuge eine bekannte Abtastung mit dem Lastwechsel genau zwischen
// zwei Knoten. Die übergebenen Grenzen sind Mittelpunkte in Metern.
function row(zones, step = 2) {
  const rim = zones.flatMap(([a, b]) => [
    { y: a - step / 2, loaded: false },
    { y: a + step / 2, loaded: true },
    { y: b - step / 2, loaded: true },
    { y: b + step / 2, loaded: false },
  ]);
  return { rim, bands: zones.map(([from, to]) => ({ from, to })) };
}

function levels(first, last = first) {
  return [{ rows: [first, first, first] }, { rows: [first, first, last] }];
}

test("A rigid shift moves both ends even if the width is unchanged", () => {
  const base = row([[-300, 300]]);
  const shifted = row([[-284, 316]]);
  const check = checkEnds(levels(base, shifted), levels(base));
  for (const result of [check.net, check.change]) {
    assert.equal(result.width.delta, 0);
    assert.equal(result.left.delta, 16);
    assert.equal(result.right.delta, 16);
    assert.equal(result.left.limit, 15);
    assert.equal(result.pass, false);
  }
  assert.ok(checkEnds(levels(base), levels(row([[-285, 315]]))).pass);
});

test("The narrower band sets the limit in both directions and wide zones keep the absolute ceiling", () => {
  const short = row([[-300, 300]]),
    large = row([[-315.5, 315.5]]);
  for (const [a, b] of [
    [short, large],
    [large, short],
  ]) {
    const c = checkEnds(levels(a), levels(b));
    assert.equal(c.change.width.limit, 30);
    assert.equal(c.change.width.delta, 31);
    assert.equal(c.pass, false);
  }
  const cap = checkEnds(levels(row([[-2000, 2000]])), levels(row([[-2063, 2063]])));
  assert.equal(cap.change.width.limit, 125);
  assert.equal(cap.change.left.limit, 62.5);
  assert.equal(cap.pass, false);
});

test("A small separate band cannot hide behind an unchanged large band", () => {
  const prior = levels(
    row([
      [-2000, 0],
      [100, 200],
    ]),
  );
  const now = levels(
    row([
      [-2000, 0],
      [103, 203],
    ]),
  );
  const c = checkEnds(now, prior);
  assert.equal(c.change.left.limit, 2.5);
  assert.equal(c.pass, false);
  const empty = levels(row([]));
  assert.ok(checkEnds(empty, empty).pass);
  for (const changed of [
    empty,
    levels(row([[-2000, 200]])),
    levels(
      row([
        [-2000, 0],
        [300, 400],
      ]),
    ),
  ]) {
    assert.equal(checkEnds(changed, prior).change.matched, false);
    assert.equal(checkEnds(prior, changed).pass, false);
  }
});

test("A coarse transition fails even if the two midpoint estimates coincide", () => {
  const coarse = levels(row([[-300, 300]], 32));
  const c = checkEnds(coarse, coarse);
  assert.ok(c.net.pass && c.change.pass);
  assert.equal(c.sampling.step.limit, 30);
  assert.ok(!c.pass);
  const fixed = sampledBands([
    { y: 0, force: 1 },
    { y: 5, force: 1 },
    { y: 15, force: 0 },
  ]);
  assert.deepEqual(fixed, [{ from: 0, to: 10, leftStep: 0, rightStep: 10 }]);
});

test("Flat and unloaded contacts need no end refinement", () => {
  for (const options of [{ center: null }, { approach: 0 }]) {
    const run = contactRounds(contactSamples(options), { relative: true });
    assert.equal(run.status, "unchanged");
    const start = run.history[0];
    assert.ok(start.ends.net.pass && start.ends.sampling.pass);
    for (const l of start.levels)
      for (const r of l.rows) {
        assert.equal(r.width, options.center === null ? 8000 : 0);
        // 7,5 MPa × 8 km × 1 m bei gerader Fuge, wie in E2.3.
        assert.ok(Math.abs(r.force - (options.center === null ? 60e9 : 0)) <= 0.01);
      }
  }
});

test("Weak symmetric contact keeps mirrored ends and confirms both limits twice", () => {
  const run = contactRounds(contactSamples({ approach: 0.1 }), { relative: true });
  assert.equal(run.status, "stable");
  let confirmations = 0;
  for (const [i, s] of run.history.entries()) {
    const rows = s.levels.flatMap((l) => l.rows);
    assert.equal(rows.length, 6);
    for (const r of rows) {
      assert.equal(r.bands.length, 1);
      const zone = r.bands[0];
      // Symmetrische Referenzkoordinaten sind dyadische Bruchteile
      // von 1 km. Die Mitte und ihre Spiegelung sind exakt darstellbar.
      assert.equal(zone.from, -zone.to);
      assert.ok(r.residual <= 0.01);
    }
    if (!i) continue;
    const prev = run.history[i - 1].levels.flatMap((l) => l.rows);
    // Unabhängige Kontrolle direkt an den gemessenen Intervallen.
    function agrees(a, b) {
      const limit = Math.min(125, Math.min(a.width, b.width) / 20);
      return (
        Math.abs(a.width - b.width) <= limit &&
        Math.abs(a.bands[0].from - b.bands[0].from) <= limit / 2 &&
        Math.abs(a.bands[0].to - b.bands[0].to) <= limit / 2
      );
    }
    const pairs = [
      [0, 1],
      [0, 2],
      [1, 2],
      [3, 4],
      [3, 5],
      [4, 5],
      [0, 3],
      [1, 4],
      [2, 5],
    ];
    const sampled = rows.every((r) =>
      r.rim.slice(1).every((p, k) => p.loaded === r.rim[k].loaded || p.y - r.rim[k].y <= r.width / 20),
    );
    const ok =
      pairs.every(([a, b]) => agrees(rows[a], rows[b])) &&
      rows.every((r, j) => agrees(r, prev[j])) &&
      sampled;
    assert.equal(s.ends.pass, ok);
    const pass = ok && s.peak.force <= 0.01 && s.change.force <= 0.01 && s.profile;
    confirmations = pass ? confirmations + 1 : 0;
    assert.equal(confirmations === 2, i === run.history.length - 1);
  }
  assert.equal(confirmations, 2);
});

test("Only long immediate neighbors of the current transition get extra points", () => {
  // Geschätzte Zone von 0 bis 600 m. Höchstens 30 m Knotenabstand,
  // die beiden Übergänge selbst behandelt die Regel aus E2.11.
  const rim = [-300, -100, -10, 10, 40, 550, 590, 610, 650, 900].map((y) => ({
    y,
    force: y > 0 && y < 600 ? 1 : 0,
  }));
  const gaps = rim.slice(1).map((b, i) => ({ a: rim[i], b }));
  const extra = flankIntervals({ rim }, gaps);
  assert.deepEqual(
    [...extra].map((g) => [g.a.y, g.b.y]),
    [
      [-100, -10],
      [550, 590],
      [610, 650],
    ],
  );
});
