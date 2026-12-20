// Kleine ebene Versuche, SI-Einheiten. Je Knoten folgen x und y aufeinander.

// Lineares Dreieck mit konstanter Dehnung, ebener Spannungszustand.
// Jede Spalte von B enthält [εxx, εyy, 2εxy] für einen Freiheitsgrad.
// K = Dicke · Fläche · Bᵀ D B. Jeder Knoten gehört allen angrenzenden Dreiecken.
function assemble(K, nodes, { corners, young, poisson: nu, thickness }) {
  const [a, b, c] = corners.map((i) => nodes[i]);
  const twiceArea = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (!(twiceArea > 0)) throw Error("Dreieck muss gegen den Uhrzeigersinn umlaufen");
  const columns = [];
  for (const [i, node] of corners.entries()) {
    const p = nodes[corners[(i + 1) % 3]],
      q = nodes[corners[(i + 2) % 3]];
    const x = (p[1] - q[1]) / twiceArea,
      y = (q[0] - p[0]) / twiceArea;
    columns.push([2 * node, x, 0, y], [2 * node + 1, 0, y, x]);
  }
  const scale = (((thickness * twiceArea) / 2) * young) / (1 - nu * nu);
  for (const [i, x, y, s] of columns)
    for (const [j, u, v, t] of columns) {
      const term = scale * (x * (u + nu * v) + y * (v + nu * u) + (s * t * (1 - nu)) / 2);
      K[i].set(j, (K[i].get(j) ?? 0) + term);
    }
  return columns;
}

// Die freie Matrix ist nach dem Festlegen der Starrkörperbewegungen
// positiv definit. Ohne Pivotwechsel bleibt die Bandbreite bei der
// Elimination erhalten. Spalte j steht in Zeile i bei w + j − i.
function solve(K, rhs, w) {
  for (let i = 0; i < K.length; i++) {
    const row = K[i];
    if (!(row[w] > 0)) throw Error("Keine eindeutige elastische Lösung");
    let last = Math.min(K.length - 1, i + w);
    while (last > i && !row[w + last - i] && !K[last][w + i - last]) last--;
    for (let j = i + 1; j <= last; j++) {
      const other = K[j];
      if (!other[w + i - j]) continue;
      const scale = other[w + i - j] / row[w];
      for (let k = i + 1; k <= last; k++) other[w + k - j] -= scale * row[w + k - i];
      rhs[j] -= scale * rhs[i];
    }
  }
  for (let i = K.length - 1; i >= 0; i--) {
    const last = Math.min(K.length - 1, i + w);
    for (let j = i + 1; j <= last; j++) rhs[i] -= K[i][w + j - i] * rhs[j];
    rhs[i] /= K[i][w];
  }
  return rhs;
}

// prescribed enthält Wege in m, paired koppelt je zwei freie Komponenten.
// Reaktionen vor dem Zusammenfassen auswerten, damit beide Kräfte messbar bleiben.
// loads enthält äußere Knotenkräfte in N. forces = K·u enthält diese Kräfte
// an freien Knoten und die erforderlichen Kräfte an vorgegebenen Wegen.
// Bei einer anfangs offenen Fuge gilt in einem aktiven Paar
// u[i] = u[paired.get(i)] + offset[i]. Den bekannten Weg vor dem
// Zusammenfassen von der rechten Seite abziehen (K · offset).
export function equilibrium(
  nodes,
  triangles,
  prescribed,
  paired = new Map(),
  loads = new Map(),
  offset = new Map(),
) {
  const K = Array.from({ length: 2 * nodes.length }, () => new Map());
  const elements = triangles.map((triangle) => assemble(K, nodes, triangle));
  // Benachbarte Zeilen des Netzes gemeinsam eliminieren. Neue Knoten
  // werden in Verfeinerungsreihenfolge angehängt, liegen aber oft weit
  // voneinander entfernt. Die ursprünglichen Kennungen bleiben erhalten.
  const order = Array.from(K.keys()).sort((a, b) => nodes[a >> 1][1] - nodes[b >> 1][1]);
  const free = new Map();
  for (const i of order) {
    if (prescribed.has(i)) continue;
    const id = paired.get(i) ?? i;
    if (!free.has(id)) free.set(id, free.size);
  }
  const indices = K.map((_, i) => {
    if (prescribed.has(i)) return -1;
    const id = paired.get(i) ?? i;

    return free.get(id);
  });
  // Nur benachbarte Knoten koppeln. Erst nach dem Zusammenfassen der
  // Kontaktpaare steht fest, wie weit sie in der freien Matrix auseinanderliegen.
  // Aufsteigende Spalten bewahren die Summationsfolge der dichten Rechnung.
  const columns = K.map((row) => [...row.keys()].sort((a, b) => a - b));
  let w = 0;
  for (const [i, cols] of columns.entries())
    if (indices[i] >= 0)
      for (const j of cols) if (indices[j] >= 0) w = Math.max(w, Math.abs(indices[i] - indices[j]));
  const reduced = Array.from({ length: free.size }, () => new Float64Array(2 * w + 1));
  const rhs = new Float64Array(free.size);
  for (const [i, row] of K.entries()) {
    const r = indices[i];
    if (r < 0) continue;
    rhs[r] += loads.get(i) ?? 0;
    for (const [j, value] of offset) rhs[r] -= (row.get(j) ?? 0) * value;
    for (const j of columns[i]) {
      const col = indices[j];
      if (col < 0) rhs[r] -= row.get(j) * prescribed.get(j);
      else reduced[r][w + col - r] += row.get(j);
    }
  }
  const solution = solve(reduced, rhs, w);
  const u = indices.map((r, i) => (r < 0 ? prescribed.get(i) : solution[r] + (offset.get(i) ?? 0)));
  const forces = K.map((row, i) => columns[i].reduce((sum, j) => sum + row.get(j) * u[j], 0));
  const strains = elements.map((columns) => {
    let xx = 0,
      yy = 0,
      xy = 0;
    for (const [i, x, y, s] of columns) {
      xx += x * u[i];
      yy += y * u[i];
      xy += (s * u[i]) / 2; // Tensoranteil, halbe technische Scherdehnung
    }
    return { xx, yy, xy };
  });
  return { u, forces, strains };
}
