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
await bundle("view", "vektorflaechen");
await bundle("contactView", "erstkontakt");
await bundle("compressionView", "elastizitaet");
await bundle("localLoadView", "kraftuebertragung");
await bundle("bilateralView", "vorsprung");
await bundle("materialView", "materialbilanz");
await bundle("checkpointView", "netzwechsel");

const meshLicenses = ["delaunator", "@kninnug/constrainautor", "robust-predicates"];
await bundle("gradedView", "dreiecksnetz", meshLicenses);
await bundle("adaptiveView", "nachverfeinerung", meshLicenses);
await bundle("layerView", "datenlayer", meshLicenses);

await writeFile("dist/kontaktmodell.json", JSON.stringify(contactModel(), null, 2));

const sample = bilateral().regional2;
for (const side of ["A", "B"]) {
  const { json } = compact(materialState(sample, side));
  await writeFile("dist/kruste-" + side + ".json", json);
}

// E2.9 bis E2.11 nutzen dieselben Ausgangslösungen. Die Ansichten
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
