import { angle, area, greatArc, intersects, locate, motion, unit } from "./sphere.js";

const key = (a, b) => JSON.stringify([a, b].sort());
const freeze = (value) => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

// Eine geschlossene Kugelkarte aus einfachen Ringen ohne Löcher.
// Kanten werden über die Knotenkennungen geteilt, nie über gerundete Orte.
export function surface({
  nodes,
  faces,
  material = [],
  marks = [],
  splits = [],
  curve = "greatCircle",
}) {
  if (curve !== "greatCircle") throw Error("Kugelkarte unterstützt nur Großkreisbögen");
  const vertices = Object.fromEntries(Object.entries(nodes).map(([id, p]) => [id, unit(...p)]));
  const edges = new Map();
  const rings = Object.create(null);
  const used = new Set();
  for (const [face, ids] of Object.entries(faces)) {
    if (
      !Array.isArray(ids) ||
      ids.length < 3 ||
      ids.some((id) => typeof id !== "string") ||
      new Set(ids).size !== ids.length
    )
      throw Error("Ungültiger Umlauf");
    rings[face] = ids.map((a, i) => {
      const b = ids[(i + 1) % ids.length];
      if (!Object.hasOwn(vertices, a)) throw Error("Unbekannter Knoten");
      used.add(a);
      const id = key(a, b);
      let edge = edges.get(id);
      if (!edge) {
        edge = { a, b, left: face, right: null };
        edges.set(id, edge);
        return { edge, direction: 1 };
      }
      if (edge.right !== null || edge.a !== b) throw Error("Fehlerhafte Gegenrichtung");
      edge.right = face;
      return { edge, direction: -1 };
    });
  }
  const lines = [...edges.values()];
  if (!lines.length || lines.some((e) => e.right === null)) throw Error("Offene Kante");
  if (
    used.size !== Object.keys(nodes).length ||
    used.size - edges.size + Object.keys(faces).length !== 2
  )
    throw Error("Ungültige Kugeltopologie");

  // Für die erste kleine Karte alle Paare prüfen. Benachbarte Kanten
  // dürfen einen Endpunkt, aber keinen überlappenden Abschnitt teilen.
  for (const [i, { a, b }] of lines.entries()) {
    greatArc(vertices[a], vertices[b]);
    for (const { a: c, b: d } of lines.slice(0, i)) {
      const common = [a, b].find((id) => id === c || id === d);
      if (common !== undefined) {
        const p = vertices[common];
        const u = vertices[a === common ? b : a];
        const v = vertices[c === common ? d : c];
        if (angle(greatArc(p, u).axis, greatArc(p, v).axis) < 1e-12) throw Error("Überlappende Kanten");
      } else if (intersects(vertices[a], vertices[b], vertices[c], vertices[d])) {
        throw Error("Kanten kreuzen sich");
      }
    }
  }

  const ring = (face) => faces[face].map((id) => vertices[id]);
  const solidAngles = Object.fromEntries(Object.keys(faces).map((id) => [id, area(ring(id))]));
  if (Math.abs(Object.values(solidAngles).reduce((a, b) => a + b, 0) - 4 * Math.PI) > 1e-10)
    throw Error("Flächen decken die Kugel nicht genau einmal ab");

  // Jede Verfeinerung bezieht sich auf den ursprünglichen Bogen. Auch
  // ein auf beiden Seiten gleich verschobener Hilfspunkt ist ein Fehler.
  const helpers = new Map();
  for (const split of splits) {
    const { id, from, to, u } = split;
    if (
      helpers.has(id) ||
      !(u > 0 && u < 1) ||
      !vertices[id] ||
      angle(vertices[id], greatArc(vertices[from], vertices[to]).point(u)) > 1e-12
    )
      throw Error("Hilfspunkt außerhalb des Ausgangsbogens");
    helpers.set(id, split);
  }
  for (const edge of lines) {
    const root = helpers.get(edge.a) ?? helpers.get(edge.b);
    const from = root?.from ?? edge.a,
      to = root?.to ?? edge.b;
    function parameter(id) {
      if (id === from) return 0;
      if (id === to) return 1;
      const split = helpers.get(id);
      if (split?.from !== from || split?.to !== to) throw Error("Falscher Ausgangsbogen");
      return split.u;
    }
    edge.source = { from, to, start: parameter(edge.a), end: parameter(edge.b) };
  }

  const regions = material.map((m) => ({ ...m, points: m.points.map((p) => unit(...p)) }));
  const markers = marks.map((m) => ({ ...m, point: unit(...m.point) }));
  if (new Set(regions.map((m) => m.id)).size !== regions.length)
    throw Error("Doppelte Materialkennung");
  if (new Set(markers.map((m) => m.id)).size !== markers.length) throw Error("Doppelte Marke");
  for (const m of markers) {
    const region = regions.find((k) => k.id === m.material);
    if (
      !region ||
      m.origin !== region.origin ||
      locate(region.points, m.point) !== "inside" ||
      locate(ring(m.plate), m.point) !== "inside"
    )
      throw Error("Ungültige Materialzuordnung");
  }

  const data = {
    curve,
    nodes: vertices,
    faces: structuredClone(faces),
    material: regions,
    marks: markers,
    splits: structuredClone(splits),
  };
  // Eine neue Karte wird erst nach vollständiger Prüfung zurückgegeben.
  // An der alten Karte bleibt auch bei einem Fehler alles unverändert.
  function checked(candidate) {
    const result = surface(candidate);
    checkMarks(data.marks, result.data.marks);
    return result;
  }

  function insert(a, b, id, fraction = 0.5) {
    const edge = edges.get(key(a, b));
    if (
      !edge ||
      typeof id !== "string" ||
      Object.hasOwn(vertices, id) ||
      !(fraction > 0 && fraction < 1)
    )
      throw Error("Ungültige Teilung");
    const { from, to, start, end } = edge.source;
    const u = start + (end - start) * (a === edge.a ? fraction : 1 - fraction);
    const point = greatArc(vertices[from], vertices[to]).point(u);
    const next = Object.fromEntries(
      Object.entries(data.faces).map(([face, ids]) => [
        face,
        ids.flatMap((v, i) => (key(v, ids[(i + 1) % ids.length]) === key(a, b) ? [v, id] : [v])),
      ]),
    );
    return checked({
      ...data,
      nodes: { ...vertices, [id]: point },
      faces: next,
      splits: [...data.splits, { id, from, to, u }],
    });
  }

  function remove(id) {
    const incident = lines.filter((e) => e.a === id || e.b === id);
    if (
      !helpers.has(id) ||
      incident.length !== 2 ||
      new Set(incident.flatMap((e) => [e.left, e.right])).size !== 2 ||
      markers.some((m) => m.node === id)
    )
      throw Error("Kein freier Hilfspunkt");
    const next = Object.fromEntries(
      Object.entries(data.faces).map(([f, ids]) => [f, ids.filter((v) => v !== id)]),
    );
    const remaining = { ...vertices };
    delete remaining[id];
    return checked({
      ...data,
      nodes: remaining,
      faces: next,
      splits: data.splits.filter((s) => s.id !== id),
    });
  }

  function rotated(q) {
    if (!Number.isFinite(q.lengthSq()) || Math.abs(q.lengthSq() - 1) > 1e-12)
      throw Error("Drehung benötigt ein Einheitsquaternion");
    const turn = (p) => p.clone().applyQuaternion(q);
    return checked({
      ...data,
      nodes: Object.fromEntries(Object.entries(vertices).map(([k, p]) => [k, turn(p)])),
      material: regions.map((m) => ({ ...m, points: m.points.map(turn) })),
      marks: markers.map((m) => ({ ...m, point: turn(m.point) })),
    });
  }
  function measure(face, index, fraction, omegaA, omegaB, migration = null) {
    if (!(fraction >= 0 && fraction <= 1)) throw Error("Messstelle außerhalb der Kante");
    const { edge, direction } = rings[face][index];
    const arc = greatArc(vertices[edge.a], vertices[edge.b]);
    const p = arc.point(direction === 1 ? fraction : 1 - fraction);
    return motion(p, arc.tangent(p).multiplyScalar(direction), omegaA, omegaB, migration);
  }

  function inspect(point) {
    const plates = Object.entries(data.faces)
      .filter(
        ([, ids]) =>
          locate(
            ids.map((id) => vertices[id]),
            point,
          ) !== "outside",
      )
      .map(([id]) => id);
    const crust = regions
      .filter((k) => locate(k.points, point) !== "outside")
      .map(({ id, origin }) => ({ id, origin }));
    return { plates, crust };
  }

  return freeze({
    data,
    rings,
    edges: lines,
    solidAngles,
    insert,
    remove,
    rotated,
    measure,
    inspect,
    locate: (face, p) =>
      locate(
        data.faces[face].map((id) => vertices[id]),
        p,
      ),
  });
}

// Für starre Drehung und rein geometrische Unterteilung bleibt die Identität
// jeder Marke erhalten, auch wenn ihre Kugelkoordinaten wechseln.
export function checkMarks(before, after) {
  const remaining = new Map(before.map((m) => [m.id, m]));
  for (const m of after) {
    const old = remaining.get(m.id);
    if (!old || old.origin !== m.origin || old.plate !== m.plate || old.material !== m.material)
      throw Error("Materialmarke verändert oder doppelt");
    remaining.delete(m.id);
  }
  if (remaining.size) throw Error("Materialmarke fehlt");
}
