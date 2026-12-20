import { checkEnds, flankIntervals } from "./contactEnds.js";
import { solveContact } from "./bilateral.js";
import { refineInterior } from "./contactRefinement.js";
import { assess, bisectRim, limits, loaded, measure, spread } from "./contactStudy.js";
import { gapIntervals } from "./meshExperiment.js";

// Rechenbudget der ebenen Probe. Gleichstände können den Richtwert
// von 256 Innenkanten überschreiten. Die harte Grenze gilt je Seite.
const interiorBudget = 256;
export const budget = { rounds: 8, nodes: 2400 };

// Auch zwischen zwei tragenden oder zwei freien Knoten kann das
// quadratische Profil die Toleranz in m verletzen. Pro Runde jede
// betroffene Kante nur einmal teilen, auch bei gleichzeitigem Lastwechsel.
export function nextMesh(sample, tolerance, neighbors = false) {
  const gaps = gapIntervals(sample);
  const extra = neighbors ? flankIntervals(sample, gaps) : null;
  const intervals = gaps.filter(
    (i) => loaded(i.a) !== loaded(i.b) || i.gap < -tolerance || extra?.has(i),
  );
  return bisectRim(refineInterior(sample, interiorBudget), intervals);
}

// Fünf Netzvergleiche wie in E2.9 und sechs direkte Vergleiche mit
// der Vorrunde. Keine Änderung zwischen Runden kann eine verbleibende
// Abweichung zwischen Netzen oder eine Profilverletzung ausgleichen.
export function checkRound(levels, previous) {
  const { peak, stable } = assess(levels);
  const profile = levels.every((l) => l.rows.every((r) => r.overlap <= l.tolerance));
  const changes =
    previous && levels.flatMap((l, i) => l.rows.map((r, j) => spread([r, previous[i].rows[j]])));
  const change = changes
    ? {
        force: Math.max(...changes.map((c) => c.force)),
        width: Math.max(...changes.map((c) => c.width)),
      }
    : null;
  const pass =
    stable.force &&
    stable.width &&
    profile &&
    change !== null &&
    change.force <= limits.force &&
    change.width <= limits.width;
  return { peak, change, profile, pass };
}

// Alle sechs Rechnungen bleiben beim selben Vorschub ab Erstkontakt.
// Eine angefangene Runde zählt erst nach vollständiger Prüfung aller Netze.
export function contactRounds(
  { options, stages },
  { rounds = budget.rounds, nodes = budget.nodes, relative = false, neighbors = relative } = {},
) {
  if (!Number.isSafeInteger(rounds) || rounds < 0 || !Number.isSafeInteger(nodes) || nodes < 1)
    throw Error("Ungültiges Rechenbudget");
  let current = stages.slice(-2);
  const history = [];
  const result = (status, extra = {}) => ({ ...options, status, history, ...extra });
  for (;;) {
    const previous = history.at(-1);
    const levels = current.map(({ spacing, tolerance, samples }, i) => {
      const rows = samples.map((sample, j) => {
        const count = sample.mesh.nodes.length;
        const old = previous?.levels[i].rows[j].count ?? count;
        return { ...measure(sample), count, added: sample.mesh.nodes.slice(old) };
      });
      return { spacing, tolerance, rows, spread: spread(rows) };
    });
    const check = checkRound(levels, previous?.levels);
    const ends = relative ? checkEnds(levels, previous?.levels) : null;
    const pass = check.pass && (!ends || ends.pass);
    history.push({ levels, ...check, ends, pass });
    if (pass && previous.pass) return result("stable");

    const planned = current.map((l) => l.samples.map((s) => nextMesh(s, l.tolerance, neighbors)));
    const required = Math.max(...planned.flat().map((m) => m.nodes.length));
    const unchanged = planned.every((meshes, i) =>
      meshes.every((m, j) => m.nodes.length === levels[i].rows[j].count),
    );
    if (unchanged) return result("unchanged");
    if (history.length - 1 >= rounds) return result("roundLimit", { limit: rounds });
    if (required > nodes) return result("nodeLimit", { limit: nodes, required });
    current = current.map(({ spacing, tolerance }, i) => ({
      spacing,
      tolerance,
      samples: planned[i].map((m) => solveContact(m, options)),
    }));
  }
}
