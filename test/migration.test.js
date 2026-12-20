import { test } from "node:test";
import assert from "node:assert/strict";
import { migrationChange, migrationStudy } from "../src/migration.js";

const runs = migrationStudy();
function series(center, spacing, youngB = 60e9) {
  return runs.find((r) => r.center === center && r.spacing === spacing && r.youngB === youngB).steps;
}
// Rundung beim Lösen und Summieren. 1 nm ist weit unterhalb der Netzauflösung.
function near(value, expected, tolerance = 1e-9) {
  assert.ok(Math.abs(value - expected) <= tolerance, value + " statt " + expected);
}

test("Unloaded touch has no pressure location, even when the tip is off center", () => {
  for (const {
    steps: [zero, first],
  } of runs) {
    assert.equal(zero.zone, null);
    assert.deepEqual(zero.profile, []);
    const change = migrationChange(zero, first);
    assert.equal(change.zone, null);
    zero.marks.forEach((m, i) => {
      assert.equal(m.loaded, false);
      near(m.a, 0);
      near(m.b, 0);
      near(change.marks[i].relative, first.marks[i].b - first.marks[i].a);
    });
  }
});

test("Pressure cells recover the two boundaries and force moment at every load", () => {
  for (const { spacing, steps } of runs)
    for (const { zone, profile, overlap } of steps.slice(1)) {
      // Sehnenfehler der Parabel bei halbem Knotenabstand, plus Rundung in m.
      assert.ok(overlap <= (spacing / 4000) ** 2 + 1e-9);
      near(zone.from, profile[0][0]);
      near(zone.to, profile.at(-1)[1]);
      near(zone.middle, (zone.from + zone.to) / 2);
      let force = 0,
        moment = 0;
      for (const [lo, hi, p] of profile) {
        force += p * (hi - lo);
        moment += (p * (hi ** 2 - lo ** 2)) / 2;
      }
      near(zone.centroid, moment / force);
    }
});

test("Mirroring the tip swaps the ends and reverses the signed motion of each matching mark", () => {
  for (const { spacing, youngB, center, steps } of runs.filter((r) => r.center === 2000)) {
    const mirror = series(-center, spacing, youngB);
    for (const [i, step] of steps.entries()) {
      const a = migrationChange(steps[1], step),
        b = migrationChange(mirror[1], mirror[i]);
      if (step.zone) {
        near(a.zone.from, -b.zone.to);
        near(a.zone.to, -b.zone.from);
        near(a.zone.centroid, -b.zone.centroid);
        near(a.zone.middle, -b.zone.middle);
      }
      for (const [j, m] of a.marks.entries()) {
        const other = b.marks[2 - j];
        near(m.a, -other.a);
        near(m.b, -other.b);
        near(m.relative, -other.relative);
      }
    }
    assert.throws(() => migrationChange(steps[1], mirror[3]), /Marken|marken/);
  }
});

test("Symmetric pressure stays centered while previously unloaded flank marks move", () => {
  for (const { steps } of runs.filter((r) => r.center === 0)) {
    const first = steps[1],
      last = steps.at(-1);
    assert.deepEqual(
      first.marks.map((m) => m.loaded),
      [false, true, false],
    );
    assert.deepEqual(
      last.marks.map((m) => m.loaded),
      [true, true, true],
    );
    const {
      marks: [left, tip, right],
      zone,
    } = migrationChange(first, last);
    near(zone.centroid, 0);
    near(zone.middle, 0);
    near(tip.a, 0);
    near(tip.b, 0);
    assert.ok(left.a > 0 && left.b > 0);
    near(left.a, -right.a);
    near(left.b, -right.b);
  }
});

test("Increasing approach from 0.5 to 3 m moves the pressure left while both tip marks move right", () => {
  for (const h of [125, 62.5]) {
    const steps = series(2000, h);
    const { marks, zone } = migrationChange(steps[1], steps[3]);
    // Beobachtete Regression auf zwei Netzen. 10 m decken die Differenz
    // der Schwerpunkte (7,14 m), 2 mm die der Spitzenwege (< 1 mm).
    near(zone.centroid, -445, 10);
    near(zone.from, -1625);
    near(zone.to, 750);
    near(zone.middle, -437.5);
    near(marks[1].a, 0.84, 0.002);
    near(marks[1].b, 0.42, 0.002);
    near(marks[1].relative, -0.42, 0.002);
    const equal = series(2000, h, 30e9);
    const control = migrationChange(equal[1], equal[3]);
    near(control.zone.centroid, -445, 10);
    // Die gekrümmte und die gerade Seite unterscheiden sich geometrisch.
    // 1 mm trennt fast gleichläufige Marken vom Dezimeter-Versatz der Hauptprobe.
    for (const m of control.marks) near(m.relative, 0, 0.001);
  }
});
