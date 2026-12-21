import test from "node:test";
import assert from "node:assert/strict";
import {
  advanceOrbit,
  encounter,
  poses,
  radius,
  regionalMesh,
  resumeOrbit,
  startOrbit,
  turnOrbit,
} from "../src/orbitCycle.js";
import { freshLocal, localStepOn } from "../src/localCycle.js";
import { cross } from "../src/overlay.js";
import { checkProfile } from "../src/adaptiveContact.js";
import { meshes } from "../src/recontact.js";

function near(actual, expected, tolerance) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} statt ${expected} ± ${tolerance}`);
}

test("E2.20 · Auch 50 cm Abstand auf der Kugel sind kein Überlapp", () => {
  // Ein Mikrometer ist klein gegenüber der schmalsten Fuge.
  for (const orientation of Object.values(poses))
    for (const center of [-2000, 0, 2000])
      for (const gap of [0.5, 1.5, 2])
        near(encounter(center, orientation, gap).distance, gap, 1e-6);
});

test("E2.20 · Erstkontakt mitten im Schritt, gleiche Last an Pol und Datumsgrenze", () => {
  let reference;
  for (const pose of Object.keys(poses)) {
    const start = startOrbit({ pose });
    const free = advanceOrbit(start, 30, 25);
    near(free.gap, 0.75, 1e-8);
    assert.equal(free.force, 0);
    const loaded = advanceOrbit(free, 30, 50);
    assert.equal(loaded.state.events[0].kind, "touch");
    near(loaded.state.events[0].year, 50, 1e-6);
    // In der lokalen Karte bewegen sich die starren Außenränder um ±d/2.
    for (const side of ["A", "B"]) {
      const { area, points } = loaded.surface[side];
      assert.ok(area > 63e6 && area < 65e6);
      for (const p of points) near(p.length(), 1, 1e-14);
      const idx = loaded.sample[side].points.findIndex((p) => p.depth === 8000 && p.y === 0);
      const origin = start.sample[side].points.findIndex((p) => p.depth === 8000 && p.y === 0);
      near(points[idx].distanceTo(start.surface[side].points[origin]) * radius, 1.125, 1e-7);
    }
    reference ??= loaded.force;
    assert.ok(loaded.force > 0);
    near(loaded.force, reference, 0.01); // Rundungsgrenze der Knotenkräfte in N
    for (const p of loaded.rim) {
      assert.ok(p.gap >= -1e-9 && p.force >= -0.01);
      if (p.gap > 1e-9) assert.equal(p.force, 0);
    }
  }
});

test("E2.20 · Die Breitenmetrik verändert auch die Rechnung im Dreieck", () => {
  const { mesh } = startOrbit().sample;
  const curved = localStepOn(mesh, freshLocal(), 1, radius);
  const flat = localStepOn(mesh, freshLocal(), 1);
  // Bei 4 km Abstand vom lokalen Äquator ist 1−cos φ kleiner als
  // 2·10⁻⁷. Der Effekt muss klein, aber oberhalb des Löserrauschens sein.
  assert.ok(Math.abs(curved.force - flat.force) > 0.01);
  near(curved.force, flat.force, flat.force * 1e-6);
  for (const side of ["A", "B"]) {
    const support = curved[side].points
      .filter((p) => p.depth === 8000)
      .reduce((sum, p) => sum + p.fx, 0);
    near(support, side === "A" ? curved.force : -curved.force, 0.01);
  }
});

test("E2.21 · Freie Dreiecke schneiden Materialzellen ohne Fehlflächen oder doppelte Last", () => {
  const { mesh } = startOrbit().sample;
  const flat = localStepOn(mesh, freshLocal(null, true), 3);
  const hits = mesh.faces.map(() => 0);
  for (const pieces of flat.groups) {
    let area = 0;
    for (const { face, fraction } of pieces) {
      hits[face]++;
      area += (fraction * cross(...mesh.faces[face].map((i) => mesh.nodes[i]))) / 2;
    }
    // Ein Millionstel m² auf 1 km² lässt Rundung der Schnittpunkte zu.
    near(area, 1e6, 1e-6);
  }
  assert.ok(hits.some((n) => n > 1));
  // Analytischer ebener Druck bei 3 m und E_A:E_B = 1:2.
  for (const s of ["A", "B"]) for (const p of flat[s].pressure) near(p, 7.5e6, 1e-3);
  near(flat.force, 60e9, 0.01);
});

test("E2.21 · Dehnungssprünge verändern bei gleicher Randlast das innere Netz", () => {
  const trial = localStepOn(startOrbit().sample.mesh, freshLocal(), 3, radius);
  const loaded = regionalMesh(trial);
  // Rand, Material und Druck bleiben gleich. Ein kleiner Rest verhindert
  // den Sonderfall einer vollständig unverformten Probe.
  for (const s of ["A", "B"])
    for (const p of trial[s].strains) {
      p.xx *= 1e-4;
      p.yy *= 1e-4;
      p.xy *= 1e-4;
    }
  const smooth = regionalMesh(trial);
  assert.ok(loaded.faces.length > smooth.faces.length);
});

test("E2.21 · Spiegelbildliche Vorsprünge verfeinern die belastete Seite ohne künstliche Querachse", () => {
  let reference;
  for (const center of [-2000, 2000]) {
    const f = startOrbit({ center });
    const touch = advanceOrbit(f, 30, 50);
    assert.deepEqual(touch.state.memory, f.state.memory);
    const peak = advanceOrbit(touch, 30, 100);
    const { mesh, rounds } = peak.sample;
    assert.ok(mesh.faces.length > touch.sample.mesh.faces.length);
    assert.ok(mesh.faces.length < meshes.at(-1).faces.length);
    assert.ok(mesh.nodes.some(([x, y]) => x % 125 !== 0 && y % 125 !== 0));
    // Eine fälschlich erzwungene Achse erzeugte eine fast 8 km lange
    // Kante. 2 km lassen mehr als das Dreifache der größten Zielweite zu.
    for (const face of mesh.faces)
      for (const [i, j] of face.entries()) {
        const [x, y] = mesh.nodes[j],
          [u, v] = mesh.nodes[face.at(i - 1)];
        assert.ok(Math.hypot(x - u, y - v) < 2000);
      }
    const nearRim = mesh.nodes.filter(([x]) => x < 1000);
    assert.ok(nearRim.filter(([, y]) => y * center > 0).length > nearRim.length / 2);
    assert.ok(rounds[0].overlap > 0.001 && rounds[0].splits > 0);
    assert.ok(checkProfile(peak.sample).overlap <= 0.001);
    reference ??= peak.force;
    near(peak.force, reference, 0.01);
  }
});

test("E2.21 · Verfeinern, Entlasten und Speichern ändern die Materialadressen nicht", () => {
  const start = startOrbit();
  const peak = advanceOrbit(start, 30, 150);
  const restored = resumeOrbit(JSON.stringify(peak.state));
  assert.deepEqual(restored.sample.mesh, peak.sample.mesh);
  assert.equal(restored.force, peak.force);
  const open = advanceOrbit(restored, -30, 100);
  assert.ok(open.sample.mesh.faces.length < peak.sample.mesh.faces.length);
  assert.deepEqual(open.state.memory, peak.state.memory);
  const elastic = advanceOrbit(startOrbit({ elasticOnly: true }), 30, 150);
  assert.deepEqual(advanceOrbit(elastic, -30, 150).sample.mesh, start.sample.mesh);
});

for (const center of [0, 2000])
  test(`E2.21 · 1-%-Vergleich für Last, Restspalt und Wiederkontakt bei y = ${center} m`, () => {
    let f = startOrbit({ center }),
      memory = freshLocal(center);
    for (const [velocity, years] of [
      [30, 150],
      [-30, 100],
      [20, 50],
    ]) {
      f = advanceOrbit(f, velocity, years);
      const fine = localStepOn(meshes.at(-1), memory, f.state.approach, radius);
      memory = fine.memory;
      near(f.sample.force, fine.force, 0.01 * fine.force);
      if (!fine.force) {
        assert.equal(f.sample.rounds.at(-1).splits, 0);
        // Auch den Restspalt auf 1 % des Werts im feinen Netz prüfen.
        const gap = Math.min(...fine.rim.map((p) => p.gap));
        near(f.gap, gap, gap * 0.01);
      }
    }
  });

test("E2.22 · Über mehrere Zyklen bleibt jede Materialadresse beim Drehen, Öffnen und Laden erhalten", () => {
  let f = startOrbit();
  for (let i = 0; i < 9; i++) f = advanceOrbit(f, 20, 25);
  const peak = f.state.memory;
  for (const side of ["A", "B"]) assert.ok(peak[side].some((b) => b > 0));
  const rotated = turnOrbit(f, 115);
  assert.ok(rotated.surface.A.points[0].distanceTo(f.surface.A.points[0]) > 1);
  assert.equal(rotated.force, f.force);
  f = rotated;
  for (let i = 0; i < 6; i++) f = advanceOrbit(f, -20, 25);
  assert.equal(f.force, 0);
  assert.deepEqual(f.state.memory, peak);
  const held = advanceOrbit(f, 0, 100);
  assert.equal(held.gap, f.gap);
  let copy = resumeOrbit(JSON.stringify(held.state));
  f = held;
  for (let i = 0; i < 16; i++) {
    const v = i % 4 < 2 ? 20 : -20;
    f = advanceOrbit(f, v, 25);
    copy = advanceOrbit(copy, v, 25);
    assert.deepEqual(copy.state, f.state);
    assert.equal(f.force, copy.force);
    assert.deepEqual(f.state.memory, peak);
  }
  assert.deepEqual(
    f.state.events.map((e) => e.kind),
    ["touch", "open", ...Array(4).fill(["again", "open"]).flat()],
  );
});

test("E2.22 · Rein elastisch schließt die Fuge wieder am ursprünglichen Nullpunkt", () => {
  const start = startOrbit({ elasticOnly: true });
  const loaded = advanceOrbit(start, 30, 150);
  const open = advanceOrbit(loaded, -30, 150);
  assert.deepEqual(open.state.memory, start.state.memory);
  near(open.gap, start.gap, 1e-9);
  near(open.state.events[1].year, 250, 1e-6);
  assert.equal(advanceOrbit(open, 30, 50).gap, 0);
});

test("E2.22 · Ungültige Zeitschritte und unvollständige Läufe werden abgewiesen", () => {
  const f = startOrbit();
  assert.throws(() => advanceOrbit(f, 30, 0));
  assert.throws(() => advanceOrbit(f, 30, 300));
  for (const change of [
    { rotation: [0, 0, 0, 0] },
    { before: { ...f.state.before, A: [] } },
    { memory: { ...f.state.memory, B: [] } },
    { events: [{ kind: "open", year: 1 }] },
  ])
    assert.throws(() => resumeOrbit(JSON.stringify({ ...f.state, ...change })));
});

test("E2.22 · Ein gespeicherter Lauf mit Streifennetz wird einmalig neu berechnet", () => {
  const f = startOrbit();
  const old = { ...f.state, version: 1, band: null };
  delete old.before;
  const migrated = resumeOrbit(JSON.stringify(old));
  assert.equal(migrated.migrated, true);
  assert.deepEqual(migrated.state, f.state);
  assert.equal(resumeOrbit(JSON.stringify(migrated.state)).migrated, undefined);
});
