const { studies, limits } = REFINEMENT_STUDY;
const el = (id) => document.getElementById(id);
const fmt = (n, d = 3) => n.toLocaleString("de-DE", { maximumFractionDigits: d });
const metres = (n) => fmt(n) + " m";
const percent = (n) => fmt(n * 100) + " %";
const names = ["Ohne", "Nur Übergänge", "Nur Inneres", "Beides"];
let selected = 3;

function diagram(mesh, before, after) {
  const svg = el("map");
  const point = ([d, y]) => [22 + d / 40, 124 - y / 40];
  const lines = mesh.faces
    .map((f) => "M" + f.map((i) => point(mesh.nodes[i]).join(",")).join("L") + "Z")
    .join("");
  let html = `<text x="122" y="16" text-anchor="middle">8 × 8 km</text>
  <path d="${lines}" fill="none" stroke="#516881" stroke-width=".65"/>
  <path d="M22 24V224" stroke="#e4ecfa" stroke-width="2"/>`;
  for (const p of after.added) {
    const [x, y] = point(p);
    html += `<circle cx="${x}" cy="${y}" r="${p[0] === 0 ? 4 : 1.75}" fill="${p[0] === 0 ? "#ffbb57" : "#53dacf"}"/>`;
  }
  // Die obere Flanke der symmetrischen Probe, in m ab der Mitte.
  // Beide Zeilen behalten die gleiche Achse, auch wenn der Kontakt wandert.
  const ends = [before, after].map((r) => r.bands.at(-1)?.to ?? 0);
  const span = Math.max(500, Math.ceil(Math.abs(ends[1] - ends[0]) / 250) * 250 + 250);
  const start = Math.max(
    0,
    Math.min(4000 - span, 125 * Math.round((ends[0] + ends[1] - span) / 2 / 125)),
  );
  const x = (y) => 285 + ((y - start) * 355) / span;
  html += '<text x="285" y="20">Abstand von der Mitte der Fuge</text>';
  for (const y of [start, start + span / 2, start + span]) {
    html += `<path d="M${x(y)} 37V186" stroke="#385169"/><text x="${x(y)}" y="214" text-anchor="middle">${metres(y)}</text>`;
  }
  for (const [i, row] of [before, after].entries()) {
    const y = 85 + 80 * i;
    html += `<text x="285" y="${y - 25}">${i ? names[selected] : "Ausgang"} · ${row.bands.length ? "Ende bei " + metres(ends[i]) : "kein Druck"}</text>
      <path d="M285 ${y}H640" stroke="#8598ad" stroke-width="2"/>`;
    for (const band of row.bands) {
      const a = Math.max(start, band.from),
        b = Math.min(start + span, band.to);
      if (b >= a) html += `<path d="M${x(a)} ${y}H${x(b)}" stroke="#53dacf" stroke-width="5"/>`;
    }
    for (const p of row.rim) {
      if (p.y < start || p.y > start + span) continue;
      const added = i && after.added.some(([d, v]) => d === 0 && v === p.y);
      html += `<circle cx="${x(p.y)}" cy="${y}" r="5" stroke="${added ? "#ffbb57" : "#c5deef"}" stroke-width="${added ? 3 : 1.4}" fill="${p.loaded ? "#53dacf" : "#102234"}"><title>${metres(p.y)} · ${p.loaded ? "Druck" : "frei"}</title></circle>`;
    }
  }
  svg.setAttribute("viewBox", "0 0 680 234");
  svg.innerHTML = html;
  const rim = after.added.filter(([d]) => d === 0).length;
  el("caption").textContent =
    `Neue Punkte links · ${after.added.length - rim} innen (türkis), ${rim} an der Fuge (orange). Rechts tragen gefüllte Punkte Druck, hohle sind frei.`;
}

function render() {
  const study = studies[el("load").selectedIndex];
  const [base] = study.variants;
  const v = study.variants[selected];
  const message = el("message");
  const success = v.profile && v.stable.force && v.stable.width;
  message.classList.toggle("warn", !success);
  if (study.approach === 0)
    message.textContent =
      "Nach der Entlastung tragen beide Seiten keine Kraft. Es gibt keine zusätzlichen Punkte.";
  else if (study.center === null)
    message.textContent =
      "Die gerade Fuge trägt gleichmäßig Druck. Alle Netze liefern 60 GN über 8 km. Zusätzliche Punkte sind hier unnötig.";
  else {
    const verdict = [];
    if (!v.stable.force) verdict.push("Die Kraft streut zu stark.");
    if (!v.stable.width) verdict.push("Die Breite streut zu stark.");
    if (!v.profile) {
      const failed = v.levels.find((l) => l.rows.some((r) => r.overlap > l.tolerance));
      const net = failed.rows.findIndex((r) => r.overlap > failed.tolerance);
      verdict.push(
        `Profilziel verfehlt bei „${el("mesh").options[net].text}“ auf Stufe ${metres(failed.spacing)}.`,
      );
    }
    const label = [
      "Ausgangsnetze",
      "Nur an den Übergängen verfeinert",
      "Nur im Inneren verfeinert",
      "An den Übergängen und im Inneren verfeinert",
    ][selected];
    message.textContent = `${label} · ${percent(v.peak.force)} Kraftstreuung und ${metres(v.peak.width)} Breitenunterschied. ${success ? "Beide Grenzen und das Profilziel sind eingehalten." : verdict.join(" ")}`;
  }
  const cell = (value, ok) => `<td class="${ok ? "" : "fail"}">${value}</td>`;
  el("results").innerHTML = study.variants
    .map(
      (
        item,
        i,
      ) => `<tr class="${i === selected ? "active" : ""}"><th><button aria-pressed="${i === selected}">${names[i]}</button></th>
    ${cell(percent(item.peak.force), item.peak.force <= limits.force)}
    ${cell(metres(item.peak.width), item.peak.width <= limits.width)}
    ${cell(item.profile ? "erfüllt" : "verfehlt", item.profile)}</tr>`,
    )
    .join("");
  const l = el("level").selectedIndex,
    m = el("mesh").selectedIndex;
  const level = v.levels[l],
    row = level.rows[m],
    original = base.levels[l].rows[m];
  diagram(study.meshes[l][m], original, row);
  const delta = Math.abs(row.width - original.width);
  el("delta").textContent =
    selected && delta > limits.width
      ? "Hier ändert die Verfeinerung die Breite um " +
        metres(delta) +
        ". Die Tabelle oben vergleicht nur Netze innerhalb derselben Zeile."
      : "";
  el("delta").hidden = !el("delta").textContent;
  const gn = (n) => fmt(n / 1e9, 4) + " GN";
  el("values").textContent =
    `${names[selected]} · Kraft ${gn(original.force)} → ${gn(row.force)} · Volle Breite ${metres(original.width)} → ${metres(row.width)}. Überlappung ${fmt(1000 * row.overlap)} mm bei ${fmt(level.tolerance * 1000)} mm Profilziel.`;
}
el("results").onclick = (e) => {
  const tr = e.target.closest("tr");
  if (!tr) return;
  selected = tr.sectionRowIndex;
  render();
  el("results").rows[selected].querySelector("button").focus({ preventScroll: true });
};
for (const id of ["load", "level", "mesh"]) el(id).onchange = render;
render();
