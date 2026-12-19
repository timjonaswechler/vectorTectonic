import { build } from "esbuild";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const { outputFiles } = await build({
  entryPoints: ["src/view.js"],
  bundle: true,
  minify: true,
  format: "iife",
  write: false,
  target: "es2022",
});
const page = await readFile("src/view.html", "utf8");
const licenses = await Promise.all(
  ["three", "d3-geo", "d3-array", "internmap"].map(
    async (name) => name + "\n" + (await readFile("node_modules/" + name + "/LICENSE", "utf8")),
  ),
);
await mkdir("dist", { recursive: true });
await writeFile(
  "dist/vektorflaechen.html",
  page.replace(
    "<!-- bundle -->",
    () => "<script>" + outputFiles[0].text + "</script>\n<!--\n" + licenses.join("\n") + "\n-->",
  ),
);
