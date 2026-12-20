import { cross, intersection, triangle } from "./overlay.js";
import { size } from "./specimen.js";

// E2.16 · Seitenlängen in m und numerisches Vergleichsziel für diese Probe.
// Keine Materialkonstanten. Die Fläche bleibt auch beim Netzwechsel fest.
export const lengths = [125, 250, 500];
export const stressLimit = 0.01;

// Nur für die gerade Seite B. Dort entsprechen die Materialkoordinaten
// unmittelbar den ursprünglichen Längen. Am oberen Ende ist d=0, y=4 km.
// Bei A müsste die Krümmung in die Flächengewichte eingehen.
export function cornerStress({ mesh, stress }, length) {
  if (!Number.isFinite(length) || !(length > 0 && length <= size))
    throw Error("Ungültige Messfläche");
  if (stress.length !== mesh.faces.length || !stress.every(Number.isFinite))
    throw Error("Spannungsfeld passt nicht zum Netz");
  const y = size / 2;
  const a = [0, y - length],
    b = [length, y - length],
    c = [length, y],
    d = [0, y];
  const targets = [triangle([a, b, c]), triangle([a, c, d])];
  let area = 0,
    integral = 0,
    peak = -Infinity;
  for (const [i, face] of mesh.faces.entries()) {
    const source = triangle(face.map((j) => mesh.nodes[j]));
    for (const target of targets) {
      const polygon = intersection(source, target);
      let part = 0;
      for (let j = 2; j < polygon.length; j++)
        part += cross(polygon[0], polygon[j - 1], polygon[j]) / 2;
      if (part <= 0) continue;
      area += part;
      // Normalspannung in Pa, positiv bei Druck. Zug behält sein Vorzeichen.
      integral += part * stress[i];
      peak = Math.max(peak, stress[i]);
    }
  }
  if (Math.abs(area - length ** 2) > 1e-10 * length ** 2)
    throw Error("Messfläche nicht vollständig oder mehrfach belegt");
  return { area, mean: integral / area, peak };
}

function difference(a, b) {
  const scale = Math.max(Math.abs(a), Math.abs(b));
  return scale === 0 ? 0 : Math.abs(a - b) / scale;
}

export function compareStress(values, previous) {
  const spread = difference(...values);
  const change = previous
    ? Math.max(...values.map((v, i) => difference(v, previous.values[i])))
    : null;
  const pass = change !== null && spread <= stressLimit && change <= stressLimit;
  return { values, spread, change, pass, stable: pass && previous.pass === true };
}

export function stressStudy(rounds) {
  const windows = lengths.map((length) => ({ length, history: [] }));
  for (const { rows } of rounds) {
    for (const { length, history } of windows) {
      const samples = rows.map(({ B }) => cornerStress(B, length));
      const means = samples.map((s) => s.mean);
      history.push({ ...compareStress(means, history.at(-1)), peaks: samples.map((s) => s.peak) });
    }
  }
  return windows;
}
