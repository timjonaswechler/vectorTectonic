import { test } from "node:test";
import assert from "node:assert/strict";
import { angle, area, cross, rotate, unit } from "../src/sphere.js";
import { octant } from "../src/example.js";
import { bilateral } from "../src/bilateral.js";
import { materialState } from "../src/material.js";
import { compact, decode } from "../src/coarsen.js";
import { globeBalance, projectBalance, solidAngle } from "../src/sphericalMaterial.js";
const R = 6371000;
const north = unit(0, 0, 1),
  p = unit(1, 1, 1);
const poses = [undefined, rotate(north, (3 * Math.PI) / 4), rotate(cross(p, north), angle(p, north))];
// #16: Raumwinkel und Punktabweichung bis 10⁻¹² sr bzw. rad,
// Zahlen aus der Dokumentation mit Rundung auf die ausgewiesenen Stellen.
function near(v, x, e = 1e-12) {
  assert.ok(Math.abs(v - x) <= e, v + " statt " + x);
}

test("K from #16: a quarter of the chart accounts for only 24.3026 percent of K", () => {
  const k = globeBalance({ layout: "split" });
  const corner = k.cells[0];
  near(k.reference / R ** 2, 0.372520607153);
  near(corner.reference / R ** 2, 0.090532086373);
  near(corner.volume / k.volume, 0.243026, 5e-7);
  near(k.reference / R ** 2, area(octant().data.material[0].points));
  assert.deepEqual(
    k.mark.cells.map((c) => c.id),
    ["MVW", "MWN"],
  );
  assert.equal(k.mark.id, "p1");
  assert.equal(k.mark.origin, "k1");
});

test("Material address before projection keeps P fixed through the fan triangulation", () => {
  const k = globeBalance({ layout: "fan", from: "split" });
  near(k.cells[0].volume / k.volume, 0.610846, 5e-7);
  for (const c of k.cells.slice(1)) near(c.volume / k.volume, 0.194577, 5e-7);
  assert.equal(k.mark.cells[0].id, "UVD");
  k.mark.cells[0].weights.forEach((v, i) => near(v, [2 / 9, 2 / 9, 5 / 9][i]));
  near(angle(k.mark.point, p), 0);
  const { U, V, D } = k.network.data.nodes;
  const wrong = U.clone().add(V).multiplyScalar(2).addScaledVector(D, 5).normalize();
  assert.ok(angle(wrong, p) > 0.01);
});

test("Rotation, remeshing and prescribed shortening preserve volume and shared arcs", () => {
  const layouts = ["whole", "fan", "split"];
  for (const compression of [0, 0.2]) {
    const initial = globeBalance({ compression });
    for (const rotation of poses)
      for (const from of layouts)
        for (const layout of layouts) {
          const s = globeBalance({ layout, compression, from, rotation });
          const { network } = s;
          near(s.volume / initial.volume, 1);
          near(s.current / initial.current, 1);
          near(s.thickness / initial.thickness, 1);
          near(
            angle(
              s.mark.point,
              rotation ? initial.mark.point.clone().applyQuaternion(rotation) : initial.mark.point,
            ),
            0,
          );
          for (const c of s.cells) {
            near(c.current / R ** 2, network.solidAngles[c.id]);
            if (!compression) near(c.thickness / 32000, 1);
          }
          for (const edge of network.edges) {
            const left = network.rings[edge.left].find((item) => item.edge === edge);
            const right = network.rings[edge.right].find((item) => item.edge === edge);
            assert.equal(left.direction, -right.direction);
          }
          near(network.solidAngles.outside + s.current / R ** 2, 4 * Math.PI);
        }
    if (compression) assert.ok(initial.thickness > 32000);
  }
});

test("Projected compact fields conserve every source volume and rotate without changing the balance", () => {
  const r = bilateral();
  for (const side of ["A", "B"]) {
    const full = materialState(r.regional2, side);
    const small = decode(compact(full).json);
    const onSphere = projectBalance(small);
    // Quadratur und Summation von vielen Zellen wie in E2.4.
    near(onSphere.current, projectBalance(full).current, 1e-5);
    for (const [i, c] of onSphere.cells.entries()) near(c.volume, small.cells[i].volume, 0.01);
    assert.ok(onSphere.current < onSphere.reference);
    for (const rotation of poses) {
      const s = projectBalance(small, r.coarse.mesh, rotation);
      near(s.current, onSphere.current, 1e-5);
      near(s.volume, full.material.volume, 0.5);
      for (const [i, m] of s.marks.entries()) {
        const old = onSphere.marks[i];
        assert.equal(m.id, old.id);
        near(angle(m.point, rotation ? old.point.clone().applyQuaternion(rotation) : old.point), 0);
      }
    }
  }
});

test("Independent check of the tangent projection by two great-circle triangles", () => {
  const b = materialState(bilateral({ approach: 0 }).coarse, "B");
  const [a, c, d, e] = [
    [0, -4000],
    [8000, -4000],
    [8000, 4000],
    [0, 4000],
  ].map(([x, y]) => unit(x, y, R));
  const s = projectBalance(b);
  near(s.current, (solidAngle(a, c, d) + solidAngle(a, d, e)) * R ** 2, 1e-5);
  near(s.current, s.reference, 1e-5);
  assert.ok(s.current < 64e6 - 60);
  near(s.initialThickness, s.thickness, 1e-6);
});

test("Invalid rotations and inadmissible deformation are rejected", () => {
  const rotation = poses[1].clone();
  rotation.w = NaN;
  assert.throws(() => globeBalance({ rotation }), /Drehung/);
  const a = materialState(bilateral().coarse, "A");
  assert.throws(() => projectBalance(a, a.mesh, rotation), /Drehung/);
  assert.throws(() => globeBalance({ compression: 1 }), /Kugelprobe/);
});
