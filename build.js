import { bilateral } from "./src/bilateral.js";
import { compact } from "./src/coarsen.js";
import { materialState } from "./src/material.js";
import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

async function bundle(entry, file, extraLicenses = []) {
  const { outputFiles } = await build({
    entryPoints: ["src/" + entry + ".js"],
    bundle: true,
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

const sample = bilateral().regional2;
for (const side of ["A", "B"]) {
  const { json } = compact(materialState(sample, side));
  await writeFile("dist/kruste-" + side + ".json", json);
}
