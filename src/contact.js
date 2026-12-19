import { angle, cross, greatArc, intersects, locate, unit } from "./sphere.js";

// E1: t in Mio. Jahren, ω in rad/Mio. Jahre, Bogenlängen und Radien in km.
export const R = 6371;
const ANGLE_EPS = 1e-12;
const TIME_EPS = 1e-8; // 0,01 Jahre, auch zum Gruppieren gleichzeitiger Treffer

function trajectory(piece) {
  if (typeof piece.id !== "string" || !piece.id) throw Error("Fehlende Stückkennung");
  const speed = piece.omega.length();
  if (!Number.isFinite(speed)) throw Error("Ungültige Winkelgeschwindigkeit");
  const axis = piece.omega.clone().normalize();
  const turn = (p, t) => (speed ? p.clone().applyAxisAngle(axis, speed * t) : p.clone());
  const at = (p) => (t) => turn(p, t);
  // Die Marke folgt dem starren Krustenstück. E1 ändert weder ihre
  // Herkunft noch ihre Plattenzuordnung.
  const state = (t) =>
    piece.marks
      ? {
          ...piece,
          marks: piece.marks.map((m) => ({
            ...m,
            point: turn(m.point, t),
          })),
        }
      : piece;
  if (piece.center) {
    if (!(piece.radius > 0 && piece.radius < (Math.PI * R) / 2)) throw Error("Ungültiger Kappenradius");
    const center = unit(...piece.center);
    return {
      piece,
      speed,
      radius: piece.radius / R,
      vertices: [at(center)],
      edges: [],
      state: (t) => ({ ...state(t), center: turn(center, t) }),
    };
  }
  const points = piece.points.map((p) => unit(...p));
  if (points.length < 3) throw Error("Ungültiger Krustenrand");
  const vertices = points.map(at);
  const edges = points.map((a, i) => {
    const b = points[(i + 1) % points.length];
    const { axis: n } = greatArc(a, b);
    return { normal: at(n), start: at(cross(n, a)), end: at(cross(b, n)) };
  });
  return {
    piece,
    speed,
    radius: 0,
    vertices,
    edges,
    state: (t) => ({ ...state(t), points: vertices.map((v) => v(t)) }),
  };
}

export function positionAt(piece, time) {
  return trajectory(piece).state(time);
}

function bisect(fn, lo, hi) {
  const positive = fn(lo) > 0;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (mid === lo || mid === hi) break;
    const value = fn(mid);
    if (value === 0) return mid;
    if (value > 0 === positive) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// Für rotierende Einheitsvektoren u,v ist (u·v)' = (ωu−ωv)·(u×v).
// |(u·v)''| ≤ |ωu−ωv| (|ωu|+|ωv|). Das Taylor-Restglied begrenzt
// den gesamten Zwischenraum, auch bei gleichem Vorzeichen an beiden Enden.
function firstRoot(sample, limit, curvature, tolerance, timeResolution) {
  let visits = 0;
  function search(lo, hi) {
    if (++visits > 100000) throw Error("Kontakt numerisch ungeklärt. Zeitschritt verkleinern.");
    const mid = (lo + hi) / 2,
      h = (hi - lo) / 2;
    const { value, slope, possible } = sample(mid, h);
    if (!possible || Math.abs(value) > Math.abs(slope) * h + (curvature * h * h) / 2 + tolerance)
      return null;
    const a = sample(lo, 0);
    if (a.possible && (a.value === 0 || (lo === 0 && Math.abs(a.value) <= tolerance))) return lo;
    // Ein Streifkontakt kann genau auf einer Intervallgrenze liegen.
    // Rundungsfehler der gedrehten Achsen dürfen dann keinen streng
    // monotonen Verlauf vortäuschen.
    const monotone = Math.abs(slope) > curvature * (h + timeResolution);
    if (monotone || hi - lo <= timeResolution) {
      const b = sample(hi, 0);
      const candidates = [];
      if (a.value * b.value < 0) candidates.push(bisect((t) => sample(t, 0).value, lo, hi));
      if (!monotone && a.slope * b.slope < 0) {
        const extremum = bisect((t) => sample(t, 0).slope, lo, hi);
        const f = sample(extremum, 0).value;
        if (a.value * f < 0) candidates.push(bisect((t) => sample(t, 0).value, lo, extremum));
        if (Math.abs(f) <= tolerance) candidates.push(extremum);
        if (f * b.value < 0) candidates.push(bisect((t) => sample(t, 0).value, extremum, hi));
      }
      if (
        b.value === 0 ||
        ((hi === limit || Math.abs(b.slope) <= curvature * timeResolution) &&
          Math.abs(b.value) <= tolerance)
      )
        candidates.push(hi);
      return candidates.sort((x, y) => x - y).find((t) => sample(t, 0).possible) ?? null;
    }
    return search(lo, mid) ?? search(mid, hi);
  }
  return search(0, limit);
}

function pairEvents(a, b, limit) {
  const delta = a.piece.omega.clone().sub(b.piece.omega);
  const speed = delta.length();
  const curvature = speed * (a.speed + b.speed);
  const resolution = Math.min(TIME_EPS, 1e-10 / (a.speed + b.speed || 1));
  const events = [];
  const pair = [a.piece.id, b.piece.id];
  const add = (time, point, features, kind) => events.push({ time, point, pair, features, kind });
  const radius = a.radius + b.radius;
  // Kreis–Kreis bzw. Kreis–Eckpunkt. Sehnenquadrate vermeiden die
  // Subtraktion zweier fast gleicher Kosinuswerte bei kleinen Abständen.
  if (radius) {
    const chord = 2 * Math.sin(radius / 2);
    for (const [i, u] of a.vertices.entries())
      for (const [j, v] of b.vertices.entries()) {
        const sample = (t) => {
          const p = u(t),
            q = v(t);
          return {
            value: (p.distanceToSquared(q) - chord * chord) / 2,
            slope: -delta.dot(cross(p, q)),
            possible: true,
          };
        };
        if (sample(0).value < -chord * ANGLE_EPS) throw Error("Krustenstücke überdecken sich bereits");
        const tolerance = chord * 2e-14;
        const time = firstRoot(sample, limit, curvature, tolerance, resolution);
        if (time === null) continue;
        const p = u(time),
          q = v(time);
        const point = !a.radius ? p : !b.radius ? q : greatArc(p, q).point(a.radius / angle(p, q));
        const slope = sample(time).slope;
        // Nahe einem doppelten Nullpunkt verstärkt sich der Rundungsfehler
        // beim Ableiten. Die Grenze folgt aus dem quadratischen Restglied.
        add(
          time,
          point,
          [i, j],
          Math.abs(slope) <= Math.sqrt(2 * curvature * tolerance) ? "tangent" : "touch",
        );
      }
  }

  // Bei Polygonen läuft beim ersten Kontakt ein Eckpunkt auf einen
  // endlichen Bogen. Für einen Kreis trifft sein Zentrum die Abstandslinie.
  function againstEdges(source, target, relative, reverse) {
    for (const [i, u] of source.vertices.entries())
      for (const [j, edge] of target.edges.entries()) {
        for (const offset of source.radius
          ? [-Math.sin(source.radius), Math.sin(source.radius)]
          : [0]) {
          const sample = (t, h) => {
            const p = u(t),
              n = edge.normal(t);
            // Beide Halbräume begrenzen den kurzen Bogen. Innerhalb des
            // Zeitfensters kann jedes Skalarprodukt höchstens um speed*h driften.
            const margin = speed * h + ANGLE_EPS;
            return {
              value: p.dot(n) - offset,
              slope: relative.dot(cross(p, n)),
              possible: p.dot(edge.start(t)) >= -margin && p.dot(edge.end(t)) >= -margin,
            };
          };
          const time = firstRoot(sample, limit, curvature, 2e-14, resolution);
          if (time === null) continue;
          const point = u(time).addScaledVector(edge.normal(time), -offset).normalize();
          const features = [i, [j, (j + 1) % target.vertices.length]];
          add(time, point, reverse ? features.reverse() : features, "touch");
        }
      }
  }
  againstEdges(a, b, delta, false);
  againstEdges(b, a, delta.clone().negate(), true);
  return events;
}

// Durchdringung zu Beginn ist kein rekonstruierbarer Erstkontakt.
function checkStart(a, b) {
  for (const [source, target] of [
    [a, b],
    [b, a],
  ]) {
    if (!target.edges.length) continue;
    const ring = target.vertices.map((v) => v(0));
    for (const [i, v] of source.vertices.entries()) {
      const p = v(0);
      if (locate(ring, p) === "inside") throw Error("Krustenstücke überdecken sich bereits");
      if (!source.radius) {
        const q = source.vertices[(i + 1) % source.vertices.length](0);
        const middle = greatArc(p, q).point(0.5);
        const where = locate(ring, middle);
        // Gleiche Kontur mit gleicher Innenseite ist keine Erstberührung.
        if (
          where === "inside" ||
          (where === "boundary" &&
            target.edges.some(
              (e) =>
                angle(e.normal(0), source.edges[i].normal(0)) < ANGLE_EPS &&
                middle.dot(e.start(0)) > 0 &&
                middle.dot(e.end(0)) > 0,
            ))
        )
          throw Error("Krustenstücke überdecken sich bereits");
      }
      if (
        source.radius &&
        target.edges.some(
          (e) =>
            p.dot(e.start(0)) >= 0 &&
            p.dot(e.end(0)) >= 0 &&
            Math.abs(p.dot(e.normal(0))) < Math.sin(source.radius) - ANGLE_EPS,
        )
      )
        throw Error("Krustenstücke überdecken sich bereits");
    }
  }
  for (const [i, e] of a.edges.entries())
    for (const [j, f] of b.edges.entries()) {
      const ends = (s, k) => [s.vertices[k](0), s.vertices[(k + 1) % s.vertices.length](0)];
      const [p, q] = ends(a, i),
        [u, v] = ends(b, j);
      if (
        [p, q].every((x) => Math.abs(x.dot(f.normal(0))) > ANGLE_EPS) &&
        [u, v].every((x) => Math.abs(x.dot(e.normal(0))) > ANGLE_EPS) &&
        intersects(p, q, u, v)
      )
        throw Error("Krustenstücke überdecken sich bereits");
    }
}

export function advance(pieces, duration) {
  if (!Number.isFinite(duration) || duration < 0) throw Error("Ungültige Schrittdauer");
  if (new Set(pieces.map((p) => p.id)).size !== pieces.length) throw Error("Doppelte Kennung");
  const paths = pieces.map(trajectory);
  const ordered = [...paths].sort((a, b) => a.piece.id.localeCompare(b.piece.id));
  const candidates = [];
  for (const [i, a] of ordered.entries())
    for (const b of ordered.slice(i + 1)) {
      checkStart(a, b);
      candidates.push(...pairEvents(a, b, duration));
    }
  candidates.sort((a, b) => a.time - b.time);
  const time = candidates[0]?.time ?? duration;
  const contacts = [];
  for (const hit of candidates) {
    if (hit.time - time > TIME_EPS) break;
    if (
      !contacts.some(
        (c) =>
          c.pair[0] === hit.pair[0] && c.pair[1] === hit.pair[1] && angle(c.point, hit.point) < 1e-10,
      )
    )
      contacts.push(hit);
  }
  return { time, remaining: duration - time, contacts, pieces: paths.map((s) => s.state(time)) };
}
