import { solveContact } from "./bilateral.js";
import { initialMesh, size, step, subdivideAll } from "./specimen.js";
import { createPair } from "./loadCycle.js";
import { materialCells } from "./materialCells.js";
import { cross } from "./overlay.js";

// E2.18 · Freie Testwerte aus E2.17 in Pa. Je Seite bleibt eine
// dimensionslose plastische Stauchung b pro fester Materialzelle erhalten.
const pair = createPair();
const hardening = pair.A.hardening;
const sides = ["A", "B"];
const coarse = initialMesh();
const fine = subdivideAll(coarse);
const meshes = [coarse, fine, subdivideAll(fine)];

function cellCount(cellSize) {
  if (cellSize !== step && cellSize !== step / 2) throw Error("Unbekannte Materialzellgröße");
  return (size / cellSize) ** 2;
}

export function freshLocal(center = 0, elasticOnly = false, cellSize = step) {
  const cellsPerSide = cellCount(cellSize);
  return {
    center,
    elasticOnly,
    cellSize,
    A: Array(cellsPerSide).fill(0),
    B: Array(cellsPerSide).fill(0),
  };
}

function prepare(groups, memory) {
  return sides.flatMap((side) =>
    groups.map((pieces, id) => {
      const old = memory[side][id];
      if (!Number.isFinite(old) || old < 0) throw Error("Ungültige Materialgeschichte");
      return {
        side,
        pieces,
        old,
        active: false,
        limit: memory.elasticOnly ? Infinity : pair[side].yieldStress,
      };
    }),
  );
}

// g ist die Knotenlast pro Einheit bleibender Stauchung. Bei b>0
// beträgt die spannungsfreie Längsdehnung −b. Die elastische Dehnung
// beträgt daher εxx+b. Quer- und Scherverformung bleiben elastisch.
function geometry(cell, elements, nodes, triangles) {
  const g = new Map(),
    weights = [];
  let volume = 0;
  for (const { face: i, fraction } of cell.pieces) {
    const k = i + (cell.side === "B" ? triangles.length / 2 : 0);
    const { corners, young, poisson, thickness, metric } = triangles[k];
    const area = (cross(...corners.map((j) => nodes[j])) / 2) * (metric?.cos ?? 1) * fraction;
    weights.push(area * thickness);
    volume += area * thickness;
    cell.D = young / (1 - poisson ** 2);
    for (const [j, x, y] of elements[k]) {
      const term = area * thickness * cell.D * (x + poisson * y);
      g.set(j, (g.get(j) ?? 0) + term);
    }
  }
  Object.assign(cell, { g, weights, volume });
}

// Bei fließender Zelle gilt p = −gᵀu/V − D·b = Y + H·b.
// b aus K·u + g·b eliminieren. Die Korrektur koppelt sämtliche
// Knoten der Zelle, auch wenn sie in verschiedenen Dreiecken liegen.
function materialLaw(cells) {
  return (K, elements, nodes, triangles) => {
    const initial = new Float64Array(K.length);
    for (const c of cells) {
      if (!c.g) geometry(c, elements, nodes, triangles);
      if (!c.active && !c.old) continue;
      const slope = c.D + hardening;
      const bias = c.active ? -c.limit / slope : c.old;
      for (const [i, gi] of c.g) {
        initial[i] += gi * bias;
        if (c.active)
          for (const [j, gj] of c.g)
            K[i].set(j, (K[i].get(j) ?? 0) - (gi * gj) / (c.volume * slope));
      }
    }
    return initial;
  };
}

export function localStep(memory, approach, level = 1) {
  if (!Number.isInteger(level) || !meshes[level]) throw Error("Unbekannte Netzstufe");
  return localStepOn(meshes[level], memory, approach);
}

// E2.19 variiert das Rechennetz unabhängig von den gespeicherten
// Materialadressen. Ältere Zustände aus E2.18 haben stets 1-km-Zellen.
export function localStepOn(mesh, memory, approach, radius) {
  const cellsPerSide = cellCount(memory.cellSize ?? step);
  if (sides.some((side) => memory[side]?.length !== cellsPerSide))
    throw Error("Ungültige Zellzahl");
  const groups = materialCells(mesh, memory.cellSize ?? step);
  const cells = prepare(groups, memory);
  const adjust = materialLaw(cells);
  const seen = new Set();
  for (;;) {
    const key = cells.map((c) => Number(c.active)).join("");
    if (seen.has(key) || seen.size >= 32) throw Error("Fließzonen nicht konvergiert");
    seen.add(key);
    const sample = solveContact(
      mesh,
      { center: memory.center, approach, youngA: pair.A.young, youngB: pair.B.young },
      adjust,
      radius,
    );
    let changed = false;
    for (const c of cells) {
      // solveContact liefert hier zunächst den Druck aus der gesamten
      // Dehnung. Gewichtung in der Ausgangsgeometrie bei 1 m Tiefe.
      const stress = sample[c.side].stress;
      const total =
        c.pieces.reduce((sum, { face: i }, j) => sum + c.weights[j] * stress[i], 0) / c.volume;
      const excess = total - c.limit - (c.D + hardening) * c.old;
      const active = excess > 1e-3; // Pa, Rundung beim erneuten Halten
      if (c.active !== active) changed = true;
      c.active = active;
      c.b = active ? c.old + excess / (c.D + hardening) : c.old;
      c.pressure = total - c.D * c.b;
    }
    if (changed) continue;
    // Erst nach allen Zellmitteln korrigieren. Dasselbe Dreieck kann
    // zur Spannung mehrerer Zellen beitragen, jede mit eigenem b.
    for (const c of cells)
      for (const { face, fraction } of c.pieces)
        sample[c.side].stress[face] -= fraction * c.D * c.b;
    const next = { ...memory };
    for (const side of sides) {
      const local = cells.filter((c) => c.side === side);
      next[side] = local.map((c) => c.b);
      sample[side].pressure = local.map((c) => c.pressure);
    }
    return { ...sample, approach, memory: next, groups };
  }
}
