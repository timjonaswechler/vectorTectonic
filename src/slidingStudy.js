import { opposite, slidingExperiment } from "./sliding.js";

// Schnappschüsse für die Offline-Ansicht. Der Punkt mit derselben
// Ausgangsadresse auf B bleibt zum Vergleich als eigene Marke sichtbar.
export function slidingStudy() {
  const slides = [
    -8000, -5000, -3500, -1250, -375, -250, -125, 0, 125, 250, 375, 1250, 3500, 5000, 8000,
  ];
  const runs = [];
  for (const center of [null, 2000])
    for (const spacing of [250, 125]) {
      const run = slidingExperiment({ center, spacing });
      for (const approach of [3, 0, -1])
        for (const slide of slides) {
          const { A, B, force, overlap, rows } = run({ slide, approach });
          const marks = [-2000, 0, 2000].map((address) => {
            const a = A.edge.find((p) => p.address === address);
            const b = B.edge.find((p) => p.address === address);
            const match = opposite(B.edge, a.y);
            return {
              address,
              y: a.y,
              old: b.y,
              partner: match?.address ?? null,
              gap: match ? match.x - a.x : null,
            };
          });
          const ends = (body) => [body.edge[0].y, body.edge.at(-1).y];
          runs.push({
            center,
            spacing,
            approach,
            slide,
            force,
            overlap,
            marks,
            a: ends(A),
            b: ends(B),
            loaded: rows.filter((r) => r.force > 0.01).map((r) => r.y),
            balance: Math.max(Math.abs(A.reaction - force), Math.abs(B.reaction + force)),
            volumes: [A.volume, B.volume],
          });
        }
    }
  return { runs, slides };
}
