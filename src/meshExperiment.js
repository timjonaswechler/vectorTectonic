import { gradedMesh, sizing } from "./gradedMesh.js";
import { size } from "./specimen.js";
import { clearance } from "./bilateral.js";
import { strainJump } from "./refinement.js";
import { cross } from "./overlay.js";

// Drei feste Testpolygone in m. Die Geometrie bleibt beim Netzwechsel
// dieselbe, einschließlich der Einbuchtungen und der kleinen Inseln.
function island(x, y, w, h, phase, n) {
  return Array.from({ length: n }, (_, i) => {
    const t = (2 * Math.PI * i) / n,
      s = (k) => Math.sin(t * k + phase + k * 0.9);
    const r =
      1 + 0.14 * s(3) + 0.085 * s(5) + 0.07 * s(8) + 0.035 * s(14) + 0.023 * s(19) + 0.012 * s(33);
    return [x + w * (r * Math.cos(t) + 0.15 * Math.sin(t)), y + h * r * Math.sin(t)];
  });
}
export const contours = [
  island(6500, 4400, 3560, 2700, 1.3, 124),
  island(11800, 6200, 1140, 990, 2, 46),
  island(11100, 1770, 680, 510, 3.8, 28),
];
export const box = [0, 0, 16000, 8400];

export function islands(growth = 0.32) {
  const sources = [];
  for (const ring of contours)
    for (const [i, b] of ring.entries()) {
      const a = ring.at(i - 1),
        c = ring[(i + 1) % ring.length];
      // Sinus des Richtungswechsels als lokaler Hinweis auf enge Kurven.
      const distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
      const bend = Math.abs(cross(a, b, c)) / (distance(a, b) * distance(b, c));
      sources.push({ a, b, h: 130 }, { a: b, h: 130 / (1 + bend) });
    }
  return gradedMesh(box, contours, sizing(sources, 1500, growth));
}

// Lokale Dehnungssprünge der groben Lastrechnung auf beiden Seiten.
// Bei 0,1 Promille halbiert sich die Ausgangsweite. Die Skala
// ist eine Versuchsannahme, kein geologischer Schwellenwert.
export function strainSources({ mesh, A, B }, min, max = 1000) {
  const adjacent = new Map(),
    sources = [];
  for (const [i, face] of mesh.faces.entries())
    for (const [k, a] of face.entries()) {
      const b = face.at(k - 1),
        j = adjacent.get(b + ":" + a);
      if (j === undefined) {
        adjacent.set(a + ":" + b, i);
        continue;
      }
      const delta = Math.max(
        strainJump(A.strains[i], A.strains[j]),
        strainJump(B.strains[i], B.strains[j]),
      );
      if (delta > 1e-12)
        sources.push({
          a: mesh.nodes[a],
          b: mesh.nodes[b],
          h: Math.max(min, max / (1 + delta / 1e-4)),
        });
    }
  return sources;
}

// Symmetrische Referenzprobe. Eine Hälfte triangulieren und entlang
// der Mittellinie spiegeln, um eine numerische Vorzugsrichtung zu vermeiden.
export function gradedContact(coarse, spacing = 250) {
  if (![0, null].includes(coarse.center) || ![62.5, 125, 250, 500].includes(spacing))
    throw Error("Ungültige Netzprobe");
  const sources = [
    { a: [0, -size / 2], b: [0, size / 2], h: spacing },
    ...strainSources(coarse, spacing),
  ];
  return mirroredMesh(sizing(sources, 1000, 0.32));
}

export function mirroredMesh(target) {
  const { nodes, faces } = gradedMesh([0, 0, size, size / 2], [], target);
  const reflected = [];
  const halfCount = nodes.length;
  for (let i = 0; i < halfCount; i++) {
    const [x, y] = nodes[i];
    reflected.push(y === 0 ? i : nodes.push([x, -y]) - 1);
  }
  const other = faces.map(([a, b, c]) => [reflected[a], reflected[c], reflected[b]]);
  return { nodes, faces: faces.concat(other) };
}

// Geometrische Gegenprobe bei gleichem Referenz-y (kleine Verschiebungen,
// wie im Kontaktmodell). Die Parabel liegt um t(1−t)·(L/2000 m)² m
// unter der Sehne. Zwischen Knoten sind die Verschiebungen linear.
// Minimum der quadratischen Lücke inklusive der Intervallgrenzen.
export function gapIntervals({ rim, center }) {
  const intervals = [];
  for (let i = 1; i < rim.length; i++) {
    const a = rim[i - 1],
      b = rim[i];
    const sag = clearance(b.y - a.y, center === null ? null : 0);
    const t = sag
      ? Math.max(0, Math.min(1, 0.5 + (a.gap - b.gap) / (2 * sag)))
      : a.gap <= b.gap
        ? 0
        : 1;
    const gap = (1 - t) * a.gap + t * b.gap - t * (1 - t) * sag;
    if (!Number.isFinite(gap)) throw Error("Ungültige Kontaktlücke");
    intervals.push({ a, b, sag, t, gap });
  }
  return intervals;
}

export function minGap(sample) {
  return Math.min(...gapIntervals(sample).map((i) => i.gap));
}
