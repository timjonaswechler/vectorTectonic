import { areas, initialThickness, locateMark, position, recalculate } from "./material.js";
import { cross, triangle, intersection, weights } from "./overlay.js";
import { size } from "./specimen.js";

// Für die zweiteilige Probe werden Materialadressen und Wege in m gespeichert.
// Das Dokument enthält weder alte Dreiecke noch einen Verweis auf die Rechnung.
function encode({ material, mesh, motion }) {
  return JSON.stringify({ version: 1, material, mesh, motion });
}

export function decode(text) {
  const { version, material, mesh, motion } = JSON.parse(text);
  if (
    version !== 1 ||
    !["A", "B"].includes(material.side) ||
    ![null, 0, 2000, -2000].includes(material.center) ||
    material.origin !== "K-" + material.side ||
    material.marks.length !== 3 ||
    !Number.isFinite(material.volume) ||
    material.volume <= 0 ||
    material.volume !== material.area * initialThickness ||
    motion.length !== mesh.nodes.length ||
    !motion.every((v) => v.length === 2 && v.every(Number.isFinite))
  )
    throw Error("Ungültiger Materialstand");
  if (
    !mesh.nodes.every((p) => p.length === 2 && p.every(Number.isFinite)) ||
    !mesh.faces.every(
      (f) => f.length === 3 && f.every((i) => Number.isInteger(i) && i >= 0 && i < mesh.nodes.length),
    ) ||
    new Set(mesh.faces.flat()).size !== mesh.nodes.length
  )
    throw Error("Ungültiges Materialnetz");
  const ids = new Set();
  const points = motion.map(([dx, dy]) => ({ dx, dy }));
  const state = recalculate(
    { material },
    { mesh, center: material.center, [material.side]: { points } },
  );
  for (const mark of material.marks) {
    if (
      mark.address.length !== 2 ||
      !mark.address.every(Number.isFinite) ||
      ![1, 2, 3].some((i) => mark.id === material.side + i) ||
      ids.has(mark.id)
    )
      throw Error("Ungültige oder doppelte Marke");
    ids.add(mark.id);
    locateMark(state, mark);
  }
  return state;
}

// Ein innerer Knoten darf entfallen, wenn seine Nachbarn den Hohlraum
// mit einem Fächer ohne umgekehrte oder sehr schmale Dreiecke schließen.
function candidates(nodes, incident, index) {
  const edges = incident.map((f) => {
    const i = f.indexOf(index);
    return [f[(i + 1) % 3], f[(i + 2) % 3]];
  });
  const result = [];
  for (const [root] of edges) {
    const faces = edges.filter((e) => !e.includes(root)).map((e) => [root, ...e]);
    let worst = 0;
    for (const f of faces) {
      const p = f.map((i) => nodes[i]),
        area2 = cross(...p);
      if (area2 <= 0) {
        worst = Infinity;
        break;
      }
      for (const [j, [x, y]] of p.entries()) {
        const [u, v] = p.at(j - 1);
        worst = Math.max(worst, ((x - u) ** 2 + (y - v) ** 2) / area2);
      }
    }
    if (worst <= 6) result.push({ faces, worst });
  }
  return result.sort((a, b) => a.worst - b.worst);
}

// Der Wegunterschied ist auf jedem Schnittpolygon affin. Sein größter
// Betrag liegt an einer Ecke. Auch neue Schnittpunkte der Kanten prüfen.
// Immer mit dem ursprünglichen Feld vergleichen, damit sich die Fehler
// während eines Durchlaufs nicht unbemerkt aufsummieren.
function errors(state, patch, limit) {
  const { field, material } = state;
  const { reference, current } = areas(field, patch, patch.corners);
  if (!(current > 0)) return null;
  const height = (initialThickness * reference) / current;
  let shift = 0,
    local = 0;
  for (const mark of material.marks)
    if (weights(patch.corners, mark.address).every((w) => w >= -1e-12)) return null;
  for (const [i, old] of field.patches.entries()) {
    const poly = intersection(old, patch);
    if (poly.length < 3) continue;
    let area2 = 0;
    for (let j = 2; j < poly.length; j++) area2 += cross(poly[0], poly[j - 1], poly[j]);
    if (area2 < 1e-8) continue;
    // Vergleich der beiden Zellmittel, kein Fehlermaß für einzelne Gipfel.
    local = Math.max(local, Math.abs(height - state.cells[i].thickness));
    if (local > limit.thickness) return null;
    for (const p of poly) {
      const a = position(field, old, p),
        b = position(field, patch, p);
      shift = Math.max(shift, Math.hypot(a.dx - b.dx, a.dy - b.dy));
      if (shift > limit.shift) return null;
    }
  }
  return { shift, local };
}

export function compact(state, limit = { shift: 0.01, thickness: 2 }) {
  if (![limit.shift, limit.thickness].every((v) => Number.isFinite(v) && v >= 0))
    throw Error("Ungültige Fehlergrenze");
  const { mesh, material, field } = state;
  // Die umgelegten Zellmittel eines Anzeige-Netzes reichen nicht aus.
  if (
    mesh.faces.length !== field.patches.length ||
    mesh.faces.some((face, i) => face.some((id, j) => mesh.nodes[id] !== field.patches[i].corners[j]))
  )
    throw Error("Lösungsnetz erforderlich");
  const { nodes } = mesh;
  const motion = Array(nodes.length);
  for (const [i, f] of mesh.faces.entries())
    for (const [j, node] of f.entries()) {
      const { dx, dy } = field.patches[i].motion[j];
      motion[node] = [dx, dy];
    }
  let faces = mesh.faces.slice();
  let shift = 0,
    local = 0;
  for (let i = nodes.length - 1; i >= 0; i--) {
    const [d, y] = nodes[i];
    if (d === 0 || d === size || Math.abs(y) === size / 2) continue;
    const incident = faces.filter((f) => f.includes(i));
    for (const choice of candidates(nodes, incident, i)) {
      const checks = [];
      for (const f of choice.faces) {
        const patch = triangle(f.map((j) => nodes[j]));
        patch.motion = f.map((j) => ({ dx: motion[j][0], dy: motion[j][1] }));
        const result = errors(state, patch, limit);
        if (!result) break;
        checks.push(result);
      }
      if (checks.length !== choice.faces.length) continue;
      faces = faces.filter((f) => !f.includes(i)).concat(choice.faces);
      for (const c of checks) {
        shift = Math.max(shift, c.shift);
        local = Math.max(local, c.local);
      }
      break;
    }
  }
  const used = new Set(faces.flat());
  const ids = nodes.map((_, i) => i).filter((i) => used.has(i));
  const map = new Map(ids.map((id, i) => [id, i]));
  const reduced = {
    nodes: ids.map((i) => nodes[i]),
    faces: faces.map((f) => f.map((i) => map.get(i))),
  };
  const json = encode({ material, mesh: reduced, motion: ids.map((i) => motion[i]) });
  const result = decode(json);
  if (Math.abs(result.current - state.current) > 1e-5) throw Error("Außenfläche verändert");
  for (const m of material.marks) {
    const a = locateMark(state, m),
      b = locateMark(result, m);
    if (Math.hypot(a.dx - b.dx, a.dy - b.dy) > 1e-9) throw Error("Marke verschoben");
  }
  return { json, shift, local };
}
