// Kleine ebene Versuche, SI-Einheiten. Je Knoten folgen x und y aufeinander.
const matrix = (n) => Array.from({ length: n }, () => new Float64Array(n));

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
    for (const [j, u, v, t] of columns)
      K[i][j] += scale * (x * (u + nu * v) + y * (v + nu * u) + (s * t * (1 - nu)) / 2);
  return columns;
}

// Nach dem Festlegen der Starrkörperbewegungen ist die freie Matrix positiv
// definit. Gauß-Elimination ohne Pivotwechsel für diese kleinen, dichten Systeme.
function solve(K, rhs) {
  for (let i = 0; i < K.length; i++) {
    if (!(K[i][i] > 0)) throw Error("Keine eindeutige elastische Lösung");
    // Symmetrie des verbleibenden Systems. Außerhalb der letzten
    // belegten Spalte ändert dieser Eliminationsschritt keine Einträge.
    let last = K.length - 1;
    while (last > i && !K[i][last] && !K[last][i]) last--;
    for (let j = i + 1; j <= last; j++) {
      if (!K[j][i]) continue;
      const scale = K[j][i] / K[i][i];
      for (let k = i + 1; k <= last; k++) K[j][k] -= scale * K[i][k];
      rhs[j] -= scale * rhs[i];
    }
  }
  for (let i = K.length - 1; i >= 0; i--) {
    for (let j = i + 1; j < K.length; j++) rhs[i] -= K[i][j] * rhs[j];
    rhs[i] /= K[i][i];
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
  const K = matrix(2 * nodes.length);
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
  const reduced = matrix(free.size);
  const rhs = new Float64Array(free.size);
  for (const [i, row] of K.entries()) {
    const r = indices[i];
    if (r < 0) continue;
    rhs[r] += loads.get(i) ?? 0;
    for (const [j, value] of offset) rhs[r] -= row[j] * value;
    for (let j = 0; j < row.length; j++) {
      const col = indices[j];
      if (col < 0) rhs[r] -= row[j] * prescribed.get(j);
      else reduced[r][col] += row[j];
    }
  }
  const solution = solve(reduced, rhs);
  const u = indices.map((r, i) => (r < 0 ? prescribed.get(i) : solution[r] + (offset.get(i) ?? 0)));
  const forces = K.map((row) => row.reduce((sum, k, j) => sum + k * u[j], 0));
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
