import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRound, contactRounds, nextMesh } from "../src/contactRounds.js";
import { contactSamples, spread } from "../src/contactStudy.js";
import { solveContact } from "../src/bilateral.js";
import { checkEnds } from "../src/contactEnds.js";
import { initialMesh } from "../src/specimen.js";

test("An unchanged mesh spread cannot mask a moving solution or a profile violation", () => {
  function levels(force, width) {
    return [0.001, 0.00025].map((tolerance) => {
      const rows = Array.from({ length: 3 }, () => ({ force, width, overlap: tolerance }));
      return { tolerance, rows, spread: spread(rows) };
    });
  }
  const now = levels(100, 500);
  assert.equal(checkRound(now).pass, false);
  // Beide Grenzwerte sind einschließlich. Nur der sechste Lauf
  // überschreitet im nächsten Vergleich jeweils eine Grenze.
  const prior = levels(99, 375);
  assert.ok(checkRound(now, prior).pass);
  prior[1].rows[2].width = 374;
  assert.equal(checkRound(now, prior).pass, false);
  prior[1].rows[2] = { force: 98, width: 500 };
  assert.equal(checkRound(now, prior).pass, false);
  now[1].rows[2].overlap = 0.000251;
  assert.equal(checkRound(now, now).pass, false);
  const unequal = [levels(100, 500)[0], levels(98, 500)[1]];
  assert.equal(checkRound(unequal, unequal).pass, false);
});

test("Even a loaded interval with no transition is bisected if its profile overlaps", () => {
  const s = solveContact(initialMesh(), { approach: 3 });
  const mid = s.rim.findIndex((p) => p.y === 0);
  assert.ok(s.rim[mid].force > 0 && s.rim[mid + 1].force > 0);
  // Quadratische Fuge, geschlossene Enden. Auf 1 km beträgt
  // der Sehnenfehler exakt (1000/4000)² m = 62,5 mm.
  const count = (t) => nextMesh(s, t).nodes.filter(([d, y]) => d === 0 && y === 500).length;
  assert.equal(count(0.063), 0);
  assert.equal(count(0.062), 1);
});

test("Uniform pressure and unloading finish without inventing a comparison round", () => {
  for (const flat of [true, false]) {
    const run = contactRounds(contactSamples(flat ? { center: null } : { approach: 0 }));
    assert.equal(run.status, "unchanged");
    assert.equal(run.history.length, 1);
    const [start] = run.history;
    assert.equal(start.change, null);
    for (const level of start.levels)
      for (const r of level.rows) {
        // 7,5 MPa auf 8000 m × 1 m. Rundungsreserve 0,01 N wie in E2.3.
        assert.ok(Math.abs(r.force - (flat ? 60e9 : 0)) <= 0.01);
        assert.equal(r.width, flat ? 8000 : 0);
        assert.equal(r.overlap, 0);
      }
  }
});

test("Weak contact needs two consecutive passes across six meshes and their previous states", () => {
  const input = contactSamples({ approach: 0.1 });
  const blocked = contactRounds(input, { nodes: 800 });
  assert.equal(blocked.status, "nodeLimit");
  assert.ok(blocked.required > blocked.limit);
  assert.equal(blocked.history.length, 1);
  const limited = contactRounds(input, { rounds: 1 });
  assert.equal(limited.status, "roundLimit");
  assert.equal(limited.history.length, 2);
  const run = contactRounds(input);
  assert.equal(run.status, "stable");
  assert.deepEqual(run.history.slice(0, 2), limited.history);
  // Unabhängiger Anschluss an E2.10, gerundet auf 0,001 Prozentpunkte.
  assert.equal((run.history[1].peak.force * 100).toFixed(3), "4.755");
  let passes = 0;
  for (const [i, step] of run.history.entries()) {
    if (!i) continue;
    const prev = run.history[i - 1];
    let maxForce = 0,
      maxWidth = 0;
    for (const [k, l] of step.levels.entries())
      for (const [j, row] of l.rows.entries()) {
        const old = prev.levels[k].rows[j];
        assert.equal(old.count + row.added.length, row.count);
        // Bei einer zusammenhängenden Kontaktzone muss die nächste
        // Teilung genau an den zuletzt geschätzten Enden liegen.
        assert.equal(old.bands.length, 1);
        const ys = row.added.filter(([d]) => d === 0).map((p) => p[1]);
        assert.ok(ys.includes(old.bands[0].from) && ys.includes(old.bands[0].to));
        assert.ok(row.residual <= 0.01 && row.overlap <= l.tolerance);
        maxForce = Math.max(maxForce, Math.abs(row.force - old.force) / Math.max(row.force, old.force));
        maxWidth = Math.max(maxWidth, Math.abs(row.width - old.width));
      }
    assert.deepEqual(step.change, { force: maxForce, width: maxWidth });
    const ok = step.peak.force <= 0.01 && step.peak.width <= 125 && maxForce <= 0.01 && maxWidth <= 125;
    passes = ok ? passes + 1 : 0;
    assert.equal(passes === 2, i === run.history.length - 1);
  }
  assert.equal(passes, 2);
  // Die pauschalen 125 m erlauben hier einen Sprung über 5 % der
  // schmaleren Druckzone. E2.12 muss denselben Vergleich ablehnen.
  const ends = checkEnds(run.history.at(-1).levels, run.history.at(-2).levels);
  assert.ok(ends.net.pass);
  assert.ok(ends.change.width.delta > ends.change.width.limit);
  assert.equal(ends.pass, false);
});
