// Die Spitzen beider Dreiecke referenzieren dieselben Knoten. Die
// ungerichtete Kante wird nur einmal geteilt, auch bei umgekehrtem Umlauf.
export const edgeKey = (i, j) => (i < j ? i + ":" + j : j + ":" + i);
const edges = (face) => face.map((a, i) => edgeKey(a, face[(i + 1) % 3]));

// Heuristik für eine Verfeinerungsstufe. Die Frobeniusnorm berücksichtigt
// beide Scheranteile und ist unabhängig von der Wahl der Koordinatenachsen.
export function strainJump(a, b) {
  return Math.hypot(a.xx - b.xx, a.yy - b.yy, Math.SQRT2 * (a.xy - b.xy));
}

export function markedFaces(faces, strains) {
  const first = new Map(),
    jumps = [];
  let peak = 0;
  for (const [i, face] of faces.entries()) {
    for (const edge of edges(face)) {
      if (!first.has(edge)) {
        first.set(edge, i);
        continue;
      }
      const j = first.get(edge),
        a = strains[i],
        b = strains[j];
      const jump = strainJump(a, b);
      jumps.push({ i, j, jump });
      peak = Math.max(peak, jump);
    }
  }
  const marked = new Set();
  // Untergrenze gegen Rundungsreste bei konstantem Dehnungsfeld.
  for (const { i, j, jump } of jumps)
    if (jump > 1e-12 && jump >= 0.25 * peak) {
      marked.add(i);
      marked.add(j);
    }
  return marked;
}

export function refine({ nodes, faces }, marked) {
  const split = new Set(),
    sides = faces.map(edges);
  for (const i of marked) for (const edge of sides[i]) split.add(edge);
  // Bei zwei geteilten Seiten die dritte mitnehmen. So bleiben nur
  // Halbierung und Vierteilung, ohne willkürliche Diagonale beim Spiegeln.
  let previous;
  do {
    previous = split.size;
    for (const trio of sides)
      if (trio.filter((k) => split.has(k)).length === 2) for (const edge of trio) split.add(edge);
  } while (previous !== split.size);

  return refineEdges({ nodes, faces }, split);
}

export function refineEdges({ nodes, faces }, split) {
  const points = nodes.slice(),
    children = [],
    midpoints = new Map();
  function half(i, j) {
    const edge = edgeKey(i, j);
    if (!midpoints.has(edge)) {
      midpoints.set(edge, points.length);
      points.push(nodes[i].map((v, d) => (v + nodes[j][d]) / 2));
    }
    return midpoints.get(edge);
  }
  for (const face of faces) {
    const marked = edges(face).map((edge) => split.has(edge));
    const count = marked.filter(Boolean).length;
    const k = count === 2 ? (marked.indexOf(false) + 1) % 3 : marked.indexOf(true);
    if (k < 0) {
      children.push(face);
      continue;
    }
    const a = face[k],
      b = face[(k + 1) % 3],
      c = face[(k + 2) % 3],
      ab = half(a, b);
    if (count === 1) {
      children.push([a, ab, c], [ab, b, c]);
    } else if (count === 2) {
      // Bei vorgegebener dritter Kante (z.B. Kontaktfuge) bleibt
      // ein Viereck. Seine kürzere Diagonale vermeidet lange Fächer.
      const bc = half(b, c);
      const distance = (i, j) => Math.hypot(points[i][0] - points[j][0], points[i][1] - points[j][1]);
      children.push([ab, b, bc]);
      // Bei Gleichstand entscheidet die Materialadresse des Eckpunkts.
      // Beide Hälften der Probe teilen die Achse y = 0 als Kantenkette.
      // Tiefe und Abstand zur Achse bleiben beim Spiegeln erhalten.
      const order =
        distance(a, bc) - distance(c, ab) ||
        points[a][0] - points[c][0] ||
        Math.abs(points[a][1]) - Math.abs(points[c][1]);
      if (order < 0) children.push([a, ab, bc], [a, bc, c]);
      else children.push([a, ab, c], [ab, bc, c]);
    } else {
      const bc = half(b, c),
        ca = half(c, a);
      children.push([a, ab, ca], [ab, b, bc], [ca, bc, c], [ab, bc, ca]);
    }
  }
  return { nodes: points, faces: children };
}
