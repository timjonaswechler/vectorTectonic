import { Vector3, Quaternion } from "three";

// Weltkoordinaten als Einheitsvektoren, Winkel in rad. Diese Schwelle schützt
// die Rechenoperationen, sie verschmilzt keine nahen Punkte der Karte.
const EPS = 1e-12;
export const unit = (x, y, z) => {
  const v = new Vector3(x, y, z);
  if (!Number.isFinite(v.length()) || v.length() < EPS) throw Error("Ungültige Richtung");
  return v.normalize();
};
export const cross = (a, b) => new Vector3().crossVectors(a, b);
export const angle = (a, b) => Math.atan2(cross(a, b).length(), a.dot(b));
export const rotate = (axis, radians) => new Quaternion().setFromAxisAngle(unit(...axis), radians);

export function greatArc(a, b) {
  const length = angle(a, b);
  if (length <= EPS || Math.PI - length <= EPS) throw Error("Kein eindeutiger kurzer Bogen");
  const axis = cross(a, b).normalize();
  return {
    length,
    axis,
    point: (u) => a.clone().applyAxisAngle(axis, length * u),
    tangent: (p) => cross(axis, p).normalize(),
  };
}

// Separater Kurventyp für die exakte Kappe. Die Tangente hält die Kappe links.
export function smallCircle(center, start) {
  const pole = unit(...center);
  const a = unit(...start);
  const radius = cross(pole, a).length();
  if (radius < EPS) throw Error("Entarteter Kleinkreis");
  return {
    point: (radians) => a.clone().applyAxisAngle(pole, radians),
    tangent: (p) => cross(pole, p).normalize(),
    area: 2 * Math.PI * (1 - pole.dot(a)),
  };
}

function onArc(p, a, b, axis) {
  return Math.abs(axis.dot(p)) <= EPS && cross(a, p).dot(axis) >= -EPS && cross(p, b).dot(axis) >= -EPS;
}

// Alle Ringe sind einfach und orientiert, das Innere liegt links.
// Der sphärische Exzess über die Außenwinkel erfasst auch Flächen > 2π sr.
export function area(ring) {
  let turn = 0;
  for (let i = 0; i < ring.length; i++) {
    const p = ring[i];
    const incoming = greatArc(ring.at(i - 1), p).axis;
    const outgoing = greatArc(p, ring[(i + 1) % ring.length]).axis;
    turn += Math.atan2(p.dot(cross(incoming, outgoing)), incoming.dot(outgoing));
  }
  return 2 * Math.PI - turn;
}

// Dreiecksfächer um den Gegenpunkt der Abfrage. Liegt p innen, fehlt
// dem orientierten Fächer eine volle Kugel (4π). Randpunkte separat melden.
export function locate(ring, point) {
  const p = unit(...point);
  let fan = 0;
  for (const [i, a] of ring.entries()) {
    const b = ring[(i + 1) % ring.length];
    if (onArc(p, a, b, greatArc(a, b).axis)) return "boundary";
    // (a−p)·(b−p) vermeidet die Auslöschung von vier Termen nahe 1
    // bei kleinen Flächen und Abfragen wenige Zentimeter neben dem Rand.
    const u = a.clone().sub(p), v = b.clone().sub(p);
    fan += 2 * Math.atan2(-p.dot(cross(u, v)), u.dot(v));
  }
  return fan < 0 ? "inside" : "outside";
}

export function intersects(a, b, c, d) {
  const n = greatArc(a, b).axis,
    m = greatArc(c, d).axis;
  // Auch kollineare Überdeckung oder ein Knoten mitten auf einer Kante.
  if (onArc(a, c, d, m) || onArc(b, c, d, m) || onArc(c, a, b, n) || onArc(d, a, b, n)) return true;
  const line = cross(n, m);
  if (line.length() < EPS) return false;
  const both = (p) => onArc(p, a, b, n) && onArc(p, c, d, m);
  const p = line.normalize();
  return both(p) || both(p.negate());
}

// ω in rad pro Mio. Jahre, R in km. 1 km/Mio. Jahre = 1 mm/Jahr.
// Die Richtung der Tangente ist kanonisch aus Sicht von A.
export function motion(p, tangent, omegaA, omegaB, migration = null, radius = 6371) {
  const n = cross(tangent, p).normalize();
  const a = cross(omegaA, p).multiplyScalar(radius);
  const b = cross(omegaB, p).multiplyScalar(radius);
  const relative = b.clone().sub(a);
  return {
    normal: relative.dot(n),
    parallel: relative.dot(tangent),
    approachA: migration == null ? null : a.dot(n) - migration,
    approachB: migration == null ? null : migration - b.dot(n),
  };
}
