import { limits, sampledBands } from "./contactStudy.js";

// Versuchsgrenze für eine einzelne Druckzone. Die kleinere Breite
// beider Messungen verhindert, dass eine zu breite Zone sich selbst
// mehr Spielraum verschafft. Alle Längen beziehen sich auf die Fuge in m.
export const relativeWidth = 0.05;
const length = (z) => z.to - z.from;
const allowance = (w) => Math.min(limits.width, relativeWidth * w);

// Die beiden unmittelbar benachbarten Kanten können nach einer
// Lastumlagerung selbst zum Übergang werden. Deshalb vorab teilen,
// falls die halbe Kantenlänge den Spielraum für ein Ende übersteigt.
export function flankIntervals(sample, intervals) {
  const ends = new Map();
  for (const z of sampledBands(sample.rim)) {
    const max = allowance(length(z));
    if (z.leftStep) ends.set(z.from, max);
    if (z.rightStep) ends.set(z.to, max);
  }
  const extra = new Set();
  for (const [i, { a, b }] of intervals.entries()) {
    const max = ends.get((a.y + b.y) / 2);
    if (max === undefined) continue;
    for (const neighbor of [intervals[i - 1], intervals[i + 1]])
      if (neighbor && neighbor.b.y - neighbor.a.y > max) extra.add(neighbor);
  }
  return extra;
}

function result() {
  return { matched: true, pass: true, width: null, left: null, right: null };
}

// Je Messgröße den Vergleich mit der größten Ausschöpfung des
// Spielraums behalten. So bleibt eine kleine Nebenzone sichtbar.
function record(out, key, delta, limit, ids) {
  if (!out[key] || delta / limit > out[key].delta / out[key].limit) out[key] = { delta, limit, ids };
  if (delta > limit) out.pass = false;
}

// In der Reihenfolge entlang der Fuge paaren. Geteilte, verschwundene
// oder vollständig versetzte Zonen haben keinen eindeutigen Vergleich.
function compare(out, a, b, ids) {
  if (a.length !== b.length) {
    out.matched = out.pass = false;
    return;
  }
  for (const [i, z] of a.entries()) {
    const other = b[i];
    if (Math.min(z.to, other.to) <= Math.max(z.from, other.from)) {
      out.matched = out.pass = false;
      continue;
    }
    const max = allowance(Math.min(length(z), length(other)));
    record(out, "width", Math.abs(length(z) - length(other)), max, ids);
    record(out, "left", Math.abs(z.from - other.from), max / 2, ids);
    record(out, "right", Math.abs(z.to - other.to), max / 2, ids);
  }
}

// Drei Verfahren auf jeder Stufe, dann jedes Verfahren auf beiden
// Stufen und jedes der sechs Netze gegenüber seiner eigenen Vorrunde.
export function checkEnds(levels, previous) {
  const net = result(),
    change = previous ? result() : null,
    sampling = { pass: true, step: null };
  for (const [k, l] of levels.entries())
    for (const [j, row] of l.rows.entries()) {
      const id = [k, j];
      for (const z of sampledBands(row.rim, (p) => p.loaded)) {
        // Abstand der beiden Nachbarknoten. Die Mitte liegt höchstens
        // einen halben Abstand von jedem der beiden Stützpunkte entfernt.
        record(sampling, "step", Math.max(z.leftStep, z.rightStep), allowance(length(z)), [id]);
      }
      for (let i = 0; i < j; i++) compare(net, l.rows[i].bands, row.bands, [[k, i], id]);
      if (k) compare(net, levels[0].rows[j].bands, row.bands, [[0, j], id]);
      if (previous) compare(change, previous[k].rows[j].bands, row.bands, [id, id]);
    }
  return { net, change, sampling, pass: net.pass && sampling.pass && !!change?.pass };
}
