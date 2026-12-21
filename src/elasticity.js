// Kleine ebene Versuche, SI-Einheiten. Je Knoten folgen x und y aufeinander.

// Lineares Dreieck mit konstanter Dehnung, ebener Spannungszustand.
// Jede Spalte von B enthält [εxx, εyy, 2εxy] für einen Freiheitsgrad.
// K = Dicke · Fläche · Bᵀ D B. Jeder Knoten gehört allen angrenzenden Dreiecken.
function assemble(K, nodes, { corners, young, poisson: nu, thickness, metric }) {
  const [a, b, c] = corners.map((i) => nodes[i]);
  const twiceArea = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (!(twiceArea > 0)) throw Error("Dreieck muss gegen den Uhrzeigersinn umlaufen");
  // E2.20 · Lokale Länge x=R·λ, Breite y=R·φ. Das Kugelmaß
  // ds²=cos²(φ) dx²+dy² wird im Schwerpunkt des Dreiecks ausgewertet.
  // Eine Verschiebung in y verändert auch die Breite eines Parallelkreises.
  const cos = metric?.cos ?? 1;
  const columns = [];
  for (const [i, node] of corners.entries()) {
    const p = nodes[corners[(i + 1) % 3]],
      q = nodes[corners[(i + 2) % 3]];
    const x = (p[1] - q[1]) / twiceArea,
      y = (q[0] - p[0]) / twiceArea;
    // u und v sind Änderungen der Kartenkoordinaten in m. Am
    // Schwerpunkt trägt jeder Eckwert 1/3 zum Mittelwert von v bei.
    columns.push([2 * node, x, 0, y * cos], [2 * node + 1, metric?.gradient ?? 0, y, x / cos]);
  }
  const scale = (((thickness * twiceArea) / 2) * young * cos) / (1 - nu * nu);
  for (const [i, x, y, s] of columns)
    for (const [j, u, v, t] of columns) {
      const term = scale * (x * (u + nu * v) + y * (v + nu * u) + (s * t * (1 - nu)) / 2);
      K[i].set(j, (K[i].get(j) ?? 0) + term);
    }
  return columns;
}

// Zur Elimination brauchen nur die aktuell gekoppelten Zeilen ein
// Arbeitsfeld. Noch nicht berührte Zeilen bleiben dünn besetzt. Für das
// Rückwärtseinsetzen speichern wir nur die verbleibenden Kopplungen.
export function solvePositive(K, rhs) {
  const n = K.length,
    pool = [],
    active = Array(n),
    upper = [];
  function row(i) {
    if (!active[i]) {
      const values = pool.pop() ?? new Float64Array(n);
      for (const [j, value] of K[i]) values[j] = value;
      active[i] = values;
    }
    return active[i];
  }

  // Die symmetrische Belegung bleibt bei der Gauß-Elimination ohne
  // Pivotwechsel erhalten. Die Nachbarn einer entfernten Zeile werden
  // untereinander gekoppelt. Zur Weitergabe reicht der früheste Nachbar,
  // denn er verbindet beim Entfernen alle übrigen wieder miteinander.
  const neighbors = K.map((r, i) => new Set([...r.keys()].filter((j) => j > i)));
  for (let i = 0; i < n; i++) {
    const pivot = row(i);
    if (!(pivot[i] > 0)) throw Error("Keine eindeutige elastische Lösung");
    const cols = Int32Array.from(neighbors[i]).sort();
    neighbors[i] = null;
    const values = new Float64Array(cols.length);
    for (let k = 0; k < cols.length; k++) {
      const j = cols[k];
      if (k > 0) neighbors[cols[0]].add(j);
      values[k] = pivot[j];
    }
    for (let j = 0; j < cols.length; j++) {
      const id = cols[j],
        other = row(id);
      if (!other[i]) continue;
      const scale = other[i] / pivot[i];
      for (let k = 0; k < cols.length; k++) other[cols[k]] -= scale * values[k];
      rhs[id] -= scale * rhs[i];
    }
    upper.push({ diag: pivot[i], cols, values });
    active[i] = null;
    pool.push(pivot.fill(0));
  }
  for (let i = n - 1; i >= 0; i--) {
    const { cols, values, diag } = upper[i];
    for (let j = 0; j < cols.length; j++) rhs[i] -= values[j] * rhs[cols[j]];
    rhs[i] /= diag;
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
  adjust,
) {
  const K = Array.from({ length: 2 * nodes.length }, () => new Map());
  const elements = triangles.map((triangle) => assemble(K, nodes, triangle));
  // Für Material mit Vorgeschichte kann die innere Kraft auch bei u=0
  // ungleich null sein. Auf einem linearen Ast gilt f = K·u + f₀.
  const initial = adjust?.(K, elements, nodes, triangles);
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
  // Aufsteigende Spalten bewahren die bisherige Summationsfolge.
  const columns = K.map((row) => [...row.keys()].sort((a, b) => a - b));
  const reduced = Array.from({ length: free.size }, () => new Map());
  const rhs = new Float64Array(free.size);
  for (const [i, row] of K.entries()) {
    const r = indices[i];
    if (r < 0) continue;
    rhs[r] += (loads.get(i) ?? 0) - (initial?.[i] ?? 0);
    for (const [j, value] of offset) rhs[r] -= (row.get(j) ?? 0) * value;
    for (const j of columns[i]) {
      const col = indices[j];
      if (col < 0) rhs[r] -= row.get(j) * prescribed.get(j);
      else reduced[r].set(col, (reduced[r].get(col) ?? 0) + row.get(j));
    }
  }
  const solution = solvePositive(reduced, rhs);
  const u = indices.map((r, i) => (r < 0 ? prescribed.get(i) : solution[r] + (offset.get(i) ?? 0)));
  const forces = K.map((row, i) =>
    columns[i].reduce((sum, j) => sum + row.get(j) * u[j], initial?.[i] ?? 0),
  );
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
