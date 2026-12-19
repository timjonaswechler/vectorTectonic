import { test } from "node:test";
import assert from "node:assert/strict";
import { localLoad, deviation, uncertainGauges } from "../src/localLoad.js";
import { markedFaces, refine } from "../src/refinement.js";

// Rundung der kleinen Gleichungssysteme: 1 nm bei Wegen in m,
// 0,01 N bei Lasten > 10¹⁰ N. Keine Toleranz für abweichende Topologie.
function near(actual, expected, tol = 1e-9) {
  assert.ok(Math.abs(actual - expected) <= tol, actual + " statt " + expected);
}
const middle = localLoad(),
  top = localLoad({ center: 2000, checkFiner: true });
test("Uniform 6 MPa gives 200 mm shortening per km, without triggering refinement", () => {
  const results = localLoad({ center: null });
  assert.equal(results.regional.faces.length, 128);
  for (const sample of Object.values(results)) {
    // E = 30 GPa, ν = 0,25. Freie Querdehnung, 8 km × 1 m belastet.
    near(sample.applied, 48e9, 0.01);
    near(sample.reaction, -48e9, 0.01);
    for (const g of sample.gauges) near(g.shortening, 0.2);
    for (const s of sample.strains) {
      near(s.xx, -0.0002, 1e-12);
      near(s.yy, 0.00005, 1e-12);
      near(s.xy, 0, 1e-12);
    }
  }
});
test("Short loaded strip: reaction balances 12 GN and shortening varies with position", () => {
  for (const sample of Object.values(middle)) {
    near(sample.applied, 12e9, 0.01);
    near(sample.reaction, -12e9, 0.01);
    const m = sample.gauges.map((g) => g.shortening);
    assert.ok(m[3] > m[4] && m[4] > m[5] && m[5] > 0);
    assert.ok(m[3] > m[0] && m[3] > m[6]);
    for (let i = 0; i < 3; i++) near(m[i], m[i + 6]);
  }
});
test("An offset load creates the required support moment on every mesh", () => {
  // 12 GN × 2 km. Dieselbe relative Rundungsreserve wie bei der Kraft.
  for (const v of Object.values(top)) {
    near(v.reaction, -12e9, 0.01);
    near(v.reactionMoment, 24e12, 20);
  }
  for (const v of Object.values(middle)) near(v.reactionMoment, 0, 20);
});
test("Mirroring the load mirrors marked cells, displacement and material gauges", () => {
  const bottom = localLoad({ center: -2000 });
  for (const key of Object.keys(bottom)) {
    const a = top[key],
      b = bottom[key];
    assert.equal(a.nodes.length, b.nodes.length);
    a.nodes.forEach(([x, y], i) => {
      const j = b.nodes.findIndex(([s, t]) => s === x && t === -y);
      assert.notEqual(j, -1);
      near(a.u[2 * i], b.u[2 * j]);
      near(a.u[2 * i + 1], -b.u[2 * j + 1]);
    });
    for (const g of a.gauges)
      near(g.shortening, b.gauges.find((h) => h.x === g.x && h.y === -g.y).shortening);
    assert.ok(a.gauges[0].shortening > a.gauges[3].shortening);
  }
  const added = top.regional.nodes.slice(top.coarse.nodes.length);
  assert.ok(added.filter(([, y]) => y > 0).length > added.filter(([, y]) => y < 0).length);
});
test("Half pressure halves the response, unloading leaves the initial mesh and no strain", () => {
  const half = localLoad({ pressure: 3e6 });
  const empty = localLoad({ pressure: 0 });
  assert.equal(empty.regional.faces.length, 128);
  for (const key of Object.keys(half)) {
    assert.deepEqual(half[key].nodes, middle[key].nodes);
    middle[key].u.forEach((v, i) => near(half[key].u[i], v / 2));
    assert.ok(empty[key].u.every((v) => v === 0));
  }
});
test("A shear jump away from any load marks its neighbours, rigid or uniform strain does not", () => {
  const faces = [
    [0, 1, 2],
    [2, 1, 3],
    [2, 3, 4],
    [4, 3, 5],
  ];
  const field = (s) => ({ xx: 0.01, yy: 0, xy: s });
  assert.deepEqual(markedFaces(faces, [0, 0, 0.001, 0.001].map(field)), new Set([1, 2]));
  assert.equal(
    markedFaces(
      faces,
      faces.map(() => field(0.001)),
    ).size,
    0,
  );
});
test("Regional subdivision shares midpoints and leaves no free interior edges or missing area", () => {
  for (const result of [middle, top]) {
    for (const { nodes, faces } of [result.regional, result.uniform]) {
      assert.deepEqual(nodes.slice(0, result.coarse.nodes.length), result.coarse.nodes);
      assert.equal(new Set(nodes.map((p) => p.join())).size, nodes.length);
      const directed = new Set();
      let area = 0;
      for (const face of faces) {
        const [a, b, c] = face.map((i) => nodes[i]);
        const twice = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        assert.ok(twice > 0);
        area += twice / 2;
        for (const [k, i] of face.entries()) {
          const j = face[(k + 1) % 3];
          assert.ok(!directed.has(i + ":" + j));
          directed.add(i + ":" + j);
        }
      }
      assert.equal(area, 64e6);
      for (const edge of directed) {
        const [a, b] = edge.split(":").map(Number);
        if (directed.has(b + ":" + a)) continue;
        const [x, y] = nodes[a],
          [s, t] = nodes[b];
        assert.ok((x === s && (x === 0 || x === 8000)) || (y === t && Math.abs(y) === 4000));
      }
    }
  }
});
test("Two split edges force the third and the adjacent face shares its midpoint", () => {
  const mesh = {
    nodes: [
      [0, 0],
      [2, 0],
      [0, 2],
      [0, -2],
      [-2, 0],
      [2, 2],
    ],
    faces: [
      [0, 1, 2],
      [1, 0, 3],
      [0, 2, 4],
      [2, 1, 5],
    ],
  };
  const result = refine(mesh, new Set([1, 2]));
  assert.equal(result.faces.length, 4 + 4 + 4 + 2);
  assert.equal(result.nodes.filter(([x, y]) => x === 1 && y === 1).length, 1);
});
test("Regional solve improves RMS agreement on the same nine spans with fewer triangles", () => {
  for (const { coarse, regional, uniform } of [middle, top]) {
    assert.ok(
      coarse.faces.length < regional.faces.length && regional.faces.length < uniform.faces.length,
    );
    assert.equal(uniform.faces.length, 512);
    assert.equal(regional.gauges.length, 9);
    for (const sample of [coarse, regional]) {
      const differences = sample.gauges.map(({ x, y, shortening }, i) => {
        const reference = uniform.gauges[i];
        assert.equal(x, reference.x);
        assert.equal(y, reference.y);
        return (shortening - reference.shortening) ** 2;
      });
      near(deviation(sample, uniform), Math.sqrt(differences.reduce((a, b) => a + b) / 9));
    }
    assert.ok(deviation(regional, uniform) < deviation(coarse, uniform));
  }
  // Zweite unabhängige Auflösungsstufe als Gegenprobe zur Wahl der Referenz.
  assert.equal(top.finer.faces.length, 2048);
  assert.ok(deviation(top.regional, top.finer) < deviation(top.coarse, top.finer));
});
test("Reject a load whose endpoints do not coincide with the reference mesh and invalid pressure", () => {
  for (const args of [{ center: 500 }, { pressure: -1 }, { pressure: Infinity }]) {
    assert.throws(() => localLoad(args), /Ungültige Last/);
  }
});
test("Opposite signs must be flagged even when the average improves", () => {
  // Gegenüber der nach oben versetzten Last ist der Richtungswechsel
  // derzeit kleiner als 2 mm. Keine dauerhafte Dehnung daraus ableiten.
  const i = top.regional.gauges.findIndex((g) => g.x === 0 && g.y === -2000);
  assert.ok(top.regional.gauges[i].shortening < 0 && top.uniform.gauges[i].shortening > 0);
  assert.ok(top.finer.gauges[i].shortening > 0);
  assert.ok(uncertainGauges(top)[i]);
  assert.ok(!uncertainGauges(middle).some(Boolean));
});
