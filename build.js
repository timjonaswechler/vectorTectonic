import { recontactStudy } from "./src/recontact.js";
import { freeEdgeRounds, forceResult, materialMeshes } from "./src/freeEdge.js";
import { stressStudy, stressLimit } from "./src/stressWindows.js";
import { size } from "./src/specimen.js";
import { slidingStudy } from "./src/slidingStudy.js";
import { migrationStudy } from "./src/migration.js";
import { checkEnds, relativeWidth } from "./src/contactEnds.js";
import { contactRounds } from "./src/contactRounds.js";
import { contactModel } from "./src/layers.js";
import { refinementStudy } from "./src/contactRefinement.js";
import { contactSamples, summarizeContact, limits } from "./src/contactStudy.js";
import { bilateral } from "./src/bilateral.js";
import { compact } from "./src/coarsen.js";
import { materialState } from "./src/material.js";
import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

async function bundle(entry, file, extraLicenses = [], define = {}) {
  const { outputFiles } = await build({
    entryPoints: ["src/" + entry + ".js"],
    bundle: true,
    define,
    minify: true,
    format: "iife",
    write: false,
    target: "es2022",
  });
  const page = await readFile("src/" + entry + ".html", "utf8");
  const licenses = await Promise.all(
    ["three", "d3-geo", "d3-array", "internmap", ...extraLicenses].map(
      async (name) => name + "\n" + (await readFile("node_modules/" + name + "/LICENSE", "utf8")),
    ),
  );
  await mkdir("dist", { recursive: true });
  await writeFile(
    "dist/" + file + ".html",
    page.replace(
      "<!-- bundle -->",
      () => "<script>" + outputFiles[0].text + "</script>\n<!--\n" + licenses.join("\n") + "\n-->",
    ),
  );
}
const meshLicenses = ["delaunator", "@kninnug/constrainautor", "robust-predicates"];
// Der Rechenkern läuft auch beim direkten Öffnen der Datei offline.
const orbitWorker = await build({
  entryPoints: ["src/orbitWorker.js"],
  bundle: true,
  minify: true,
  format: "iife",
  write: false,
  target: "es2022",
});
await bundle("orbitCycleView", "kugelkollision", meshLicenses, {
  ORBIT_WORKER: JSON.stringify(orbitWorker.outputFiles[0].text),
});
await bundle("view", "vektorflaechen");
await bundle("contactView", "erstkontakt");
await bundle("compressionView", "elastizitaet");
await bundle("loadCycleView", "entlastung");
await bundle("localCycleView", "stauchung");
await bundle("recontactView", "wiederkontakt", [], {
  RECONTACT: JSON.stringify({
    studies: [1000, 500].map((h) => recontactStudy(h)),
    limit: limits.force,
  }),
});
await bundle("localLoadView", "kraftuebertragung");
await bundle("bilateralView", "vorsprung");
await bundle("materialView", "materialbilanz");
await bundle("checkpointView", "netzwechsel");

await bundle("benchView", "pruefstand", meshLicenses);
await bundle("gradedView", "dreiecksnetz", meshLicenses);
await bundle("adaptiveView", "nachverfeinerung", meshLicenses);
await bundle("layerView", "datenlayer", meshLicenses);

// Ein Satz Lösungen für beide Prüfungen. E2.15 zeigt nur die Runden
// bis zum Kraftkriterium, E2.16 wertet auch die folgenden Runden aus.
const edges = [],
  windows = [];
for (const slide of [-5000, -3500, -5500]) {
  const rounds = [...freeEdgeRounds(slide)];
  const { status, history } = forceResult(rounds);
  edges.push({ slide, status, history });
  const maps = rounds.map(({ rows }) => {
    const { mesh, stress } = rows[1].B;
    return mesh.faces.flatMap((face, i) => {
      const points = face.map((j) => [mesh.nodes[j][0], size / 2 - mesh.nodes[j][1]]);
      if (points.every(([d]) => d >= 625) || points.every(([, y]) => y >= 625)) return [];
      return [{ points, stress: stress[i] }];
    });
  });
  windows.push({ slide, maps, unloaded: status === "unloaded", series: stressStudy(rounds) });
}
await bundle("freeEdgeView", "freier-rand", [], {
  FREE_EDGE: JSON.stringify({ studies: edges, materialMeshes, limit: limits.force }),
});
await bundle("stressView", "messflaechen", [], {
  STRESS_STUDY: JSON.stringify({ studies: windows, limit: stressLimit }),
});

await bundle("migrationView", "druckwanderung", [], {
  MIGRATION_STUDY: JSON.stringify(migrationStudy()),
});

await bundle("slidingView", "kontaktwechsel", [], {
  SLIDING_STUDY: JSON.stringify({ ...slidingStudy(), forceLimit: limits.force }),
});

await writeFile("dist/kontaktmodell.json", JSON.stringify(contactModel(), null, 2));

const sample = bilateral().regional2;
for (const side of ["A", "B"]) {
  const { json } = compact(materialState(sample, side));
  await writeFile("dist/kruste-" + side + ".json", json);
}

// E2.9 bis E2.12 nutzen dieselben Ausgangslösungen. Die Ansichten
// erhalten bei jedem Build frisch berechnete Messwerte und bleiben offline.
const samples = [{}, { approach: 1.5 }, { approach: 0.1 }, { center: null }, { approach: 0 }].map(
  contactSamples,
);
const studies = samples.map(summarizeContact);
await bundle("studyView", "kontaktgenauigkeit", [], {
  CONTACT_STUDY: JSON.stringify({ studies, limits }),
});
await bundle("refinementView", "lastuebergaenge", [], {
  REFINEMENT_STUDY: JSON.stringify({ studies: samples.map(refinementStudy), limits }),
});

// E2.11 untersucht den schwachen Kontakt samt beiden Gegenproben.
const runs = samples
  .filter(
    ({ options }) => options.approach === 0.1 || options.center === null || options.approach === 0,
  )
  .map((input) => contactRounds(input));
await bundle("roundsView", "kontaktrunden", [], {
  CONTACT_ROUNDS: JSON.stringify({ runs, limits }),
});

// E2.11 nachträglich mit den strengeren Kriterien auswerten. Nur der
// zweite Lauf setzt zusätzliche Nachbarpunkte und nutzt die neue Stoppregel.
const weak = samples.find((s) => s.options.approach === 0.1);
const reference = runs.find((r) => r.approach === 0.1);
const improved = contactRounds(weak, { relative: true });
function endSeries({ history }) {
  return history.map((step, i) => {
    const ends = step.ends ?? checkEnds(step.levels, history[i - 1]?.levels);
    const widths = step.levels.flatMap((l) => l.rows.map((r) => r.bands[0]));
    return { ends, widths, pass: step.pass && ends.pass, force: step.peak.force };
  });
}
await bundle("endsView", "druckzone", [], {
  CONTACT_ENDS: JSON.stringify({
    series: [endSeries(reference), endSeries(improved)],
    relativeWidth,
    limits,
    status: improved.status,
  }),
});
