import { test } from "node:test";
import assert from "node:assert/strict";
import { bilateral, driveFromTip } from "../src/bilateral.js";
import { localLoad } from "../src/localLoad.js";

// 1 nm bei Wegen und 0,01 N bei Kräften um 10¹⁰ N wie in E2.1.
// 0,001 Pa Spielraum für die Mittelung von Spannungen im MPa-Bereich.
function near(v, expected, tol = 1e-9) {
  assert.ok(Math.abs(v - expected) <= tol, v + " statt " + expected);
}
const central = bilateral({ approach: driveFromTip(0, 100).approach });
const top = bilateral({ center: 2000 });
test("E1: 45 km at 30 mm/year gives 1.5 Myr to first touch and 3 m in 100 more years", () => {
  for (const center of [-2000, 0, 2000]) {
    const drive = driveFromTip(center, 100);
    near(drive.time, 1.5);
    near(drive.approach, 3);
    near(drive.slide, 0);
    near(drive.remainingYears, 499900);
  }
  assert.throws(() => driveFromTip(0, 500001), /Restzeit/);
});
test("Full edge, E2.2: linearly decreasing displacement, same 6 MPa and 200 mm per km throughout", () => {
  const { regional: s } = localLoad({ center: null });
  s.nodes.forEach(([x], i) => near(s.u[2 * i], 1.6 * (1 - x / 8000)));
  for (const g of s.gauges) near(g.shortening, 0.2);
  for (const { xx, yy } of s.strains) near((-30e9 * (xx + 0.25 * yy)) / (1 - 0.25 ** 2), 6e6, 0.001);
});
test("Flat parallel margins recover 2 m and 1 m at equal stress although displacements differ", () => {
  for (const s of Object.values(bilateral({ center: null }))) {
    near(s.width, 8000);
    // 30 GPa × 2 m / 8000 m = 7,5 MPa. Querschnitt 8000 m².
    near(s.force, 60e9, 0.01);
    near(s.centerOfForce, 0);
    for (const p of s.rim) near(p.pressure, 7.5e6, 0.001);
    for (const [body, strain] of [
      [s.A, 2 / 8000],
      [s.B, 1 / 8000],
    ]) {
      for (const p of body.points) near(p.dx, -0.5 - p.x * strain);
      for (const g of body.gauges) {
        near(g.stress, 7.5e6, 0.001);
        near(g.shortening, 1000 * strain);
      }
    }
  }
});
test("Frictionless contact: nonnegative gaps, no tension, independent opposite reactions, free flanks", () => {
  for (const results of [central, top])
    for (const s of Object.values(results)) {
      const a = s.A.points.filter((p) => p.depth === 0),
        b = s.B.points.filter((p) => p.depth === 0);
      let load = 0;
      for (const r of s.rim) {
        const p = a.find((v) => v.y === r.y),
          q = b.find((v) => v.y === r.y);
        const gap = q.x + q.dx - (p.x + p.dx);
        assert.ok(gap >= -1e-9 && q.fx >= -0.01);
        near(r.gap, gap);
        near(p.fx + q.fx, 0, 0.01);
        near(p.fy, 0, 0.01);
        near(q.fy, 0, 0.01);
        if (gap > 1e-9) near(q.fx, 0, 0.01);
        load += q.fx;
      }
      near(s.force, load, 0.01);
      assert.ok(s.rim.some((r) => r.gap > 0.1));
      assert.ok(s.rim.some((r) => r.force > 0.01 && r.initial > 0));
      // Mindestens ein bei starrem Vorschub überdecktes Paar bleibt frei.
      assert.ok(s.rim.some((r) => r.initial < 3 && r.gap > 0.01));
      for (const [body, sign] of [
        [s.A, 1],
        [s.B, -1],
      ]) {
        const reaction = body.points.filter((p) => p.depth === 8000).reduce((f, p) => f + p.fx, 0);
        near(reaction, sign * load, 0.01);
      }
    }
});
test("A protrusion concentrates stress near the tip and shortens both sides into the interior", () => {
  for (const s of Object.values(central)) {
    near(s.centerOfForce, 0);
    for (const body of [s.A, s.B]) {
      const [front, mid, rear] = body.gauges.filter((g) => g.y === 0);
      assert.ok(front.stress > mid.stress && mid.stress > rear.stress && rear.stress > 0);
      assert.ok(
        front.shortening > mid.shortening && mid.shortening > rear.shortening && rear.shortening > 0,
      );
      assert.ok(front.shortening > body.gauges[0].shortening);
      near(body.gauges[0].shortening, body.gauges[6].shortening);
    }
  }
});
test("Swapping stiffness reverses which side shortens more without welding tangential motion", () => {
  const swapped = bilateral({ youngA: 60e9, youngB: 30e9 });
  for (const key of Object.keys(central)) {
    const s = central[key],
      t = swapped[key];
    assert.ok(s.A.gauges[3].shortening > s.B.gauges[3].shortening);
    assert.ok(t.A.gauges[3].shortening < t.B.gauges[3].shortening);
    assert.ok(
      s.rim.some(
        (r) => r.force > 0.01 && Math.abs(s.A.points[r.a / 2].dy - s.B.points[r.a / 2].dy) > 1e-5,
      ),
    );
  }
});
test("Move the tip across the centre: mirror the contact force, gaps and measured strains", () => {
  const bottom = bilateral({ center: -2000 });
  for (const key of Object.keys(top)) {
    const a = top[key],
      b = bottom[key];
    assert.ok(a.centerOfForce > 0);
    near(a.centerOfForce, -b.centerOfForce);
    near(a.width, b.width);
    for (const p of a.rim) {
      const q = b.rim.find((u) => u.y === -p.y);
      near(p.force, q.force, 0.01);
      near(p.gap, q.gap);
    }
    for (const side of ["A", "B"])
      for (const g of a[side].gauges) {
        const h = b[side].gauges.find((v) => v.depth === g.depth && v.y === -g.y);
        near(g.shortening, h.shortening);
        near(g.stress, h.stress, 0.001);
      }
  }
});
test("Smaller drive narrows the contact, touch and opening remove the load", () => {
  const small = bilateral({ approach: 0.75 });
  for (const key of Object.keys(central)) {
    assert.ok(small[key].width < central[key].width && small[key].force < central[key].force);
  }
  for (const approach of [0, -1])
    for (const s of Object.values(bilateral({ approach }))) {
      near(s.force, 0);
      assert.equal(s.centerOfForce, null);
      near(s.width, 0);
      for (const r of s.rim) near(r.gap, r.initial - approach);
      for (const g of [...s.A.gauges, ...s.B.gauges]) near(g.shortening, 0);
    }
});
test("Compare two local passes with uniform subdivision at the same drive", () => {
  for (const r of [central, top]) {
    assert.ok(
      r.coarse.mesh.faces.length < r.regional.mesh.faces.length &&
        r.regional.mesh.faces.length < r.uniform.mesh.faces.length,
    );
    // Grobe Akzeptanzgrenzen für diese Probe: je eine halbe 500-m-Zelle
    // an beiden Enden und höchstens 2 % relative Kraftdifferenz.
    for (const sample of [r.regional, r.regional2]) {
      assert.ok(Math.abs(sample.width - r.uniform.width) <= 500);
      assert.ok(Math.abs(sample.force / r.uniform.force - 1) < 0.02);
    }
  }
});
