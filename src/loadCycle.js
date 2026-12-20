import { length, width } from "./compression.js";

// E2.17 · Zwei gleich lange Proben in Reihe, gleiche Querschnitte wie
// E2.1. Positive Wege in m verkürzen, positiver Druck in Pa schließt.
// Testwerte für eine einachsige Rechnung. null unterdrückt Fließen.
function sample(young, yieldStress, hardening) {
  if (
    !Number.isFinite(young) ||
    young <= 0 ||
    !Number.isFinite(hardening) ||
    hardening <= 0 ||
    (yieldStress !== null && (!Number.isFinite(yieldStress) || yieldStress <= 0))
  )
    throw Error("Ungültige Materialwerte");
  return { young, yieldStress, hardening, permanent: 0 };
}

export function createPair({
  youngA = 30e9,
  youngB = 60e9,
  yieldA = 4e6,
  yieldB = 8e6,
  hardening = 20e9,
} = {}) {
  return loadPair(
    {
      A: sample(youngA, yieldA, hardening),
      B: sample(youngB, yieldB, hardening),
    },
    0,
  );
}

// Der bereits bleibende Weg gehört zur jeweiligen Probe. Bei neuer
// Belastung wächst die Fließgrenze linear mit der plastischen Stauchung.
function threshold(body) {
  return body.yieldStress === null
    ? Infinity
    : body.yieldStress + body.hardening * (body.permanent / length);
}

function response(body, pressure) {
  const elastic = (pressure * length) / body.young;
  const increment = (Math.max(0, pressure - threshold(body)) * length) / body.hardening;
  const permanent = body.permanent + increment;
  return { ...body, permanent, elastic, shortening: permanent + elastic };
}

// Absoluter Vorschub ab Erstkontakt. Der Rückweg kann eine Lücke öffnen.
// Die Fuge überträgt keinen Zug. Ein Schritt ist monoton, bei einer
// Richtungsumkehr muss der Umkehrpunkt als eigener Zustand vorliegen.
export function loadPair({ A, B }, approach) {
  if (!Number.isFinite(approach) || Math.abs(approach) > length * 0.001)
    throw Error("Vorschub außerhalb der Kleinverformungsprobe");
  const closedAt = A.permanent + B.permanent;
  const gap = Math.max(0, closedAt - approach);
  let compliance = length / A.young + length / B.young; // m/Pa
  let pressure = Math.max(0, approach - closedAt) / compliance;

  // Bis zur nächsten Grenze ist der Weg linear im Druck. Oberhalb
  // teilt sich der restliche Weg auf Elastizität und Verfestigung auf.
  // Sortieren berücksichtigt auch vertauschte oder gleich harte Seiten.
  for (const body of [A, B].sort((a, b) => threshold(a) - threshold(b))) {
    const limit = threshold(body);
    if (pressure <= limit) break;
    const next = compliance + length / body.hardening;
    pressure = limit + ((pressure - limit) * compliance) / next;
    compliance = next;
  }
  const a = response(A, pressure),
    b = response(B, pressure);
  return {
    A: a,
    B: b,
    approach,
    gap,
    pressure,
    force: pressure * width, // Betrag in N für 1 m mechanische Tiefe
    permanent: a.permanent + b.permanent,
    elastic: a.elastic + b.elastic,
  };
}
