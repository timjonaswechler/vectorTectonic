// Vom Build berechnete Messreihen. Beim Umschalten bleiben die Netze
// und Reaktionen identisch mit der getesteten Rechnung.
const { studies, limits } = CONTACT_STUDY;
const el = (id) => document.getElementById(id);
const fmt = (n, d = 1) => n.toLocaleString("de-DE", { maximumFractionDigits: d });
const metres = (n) => fmt(n) + " m";
const percent = (n) => fmt(n * 100, 3) + " %";
const names = ["Örtlich", "Rand", "Innen fein", "Übergänge"];
const text = (x, y, s, anchor = "start") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}">${s}</text>`;
const tr = ([name, ...cells]) =>
  "<tr><th>" + name + "</th><td>" + cells.join("</td><td>") + "</td></tr>";
let stage = 3;

function diagram(rows, spacing) {
  const ends = rows.map((r) => r.bands[0]?.to ?? 0);
  // Bei allen Messfällen ist die Kontaktzone zusammenhängend und symmetrisch.
  // Nur die rechte Flanke vergrößern. Alle Reihen teilen dieselbe Achse.
  const extent = Math.max(500, spacing * 4);
  const mid = (Math.max(...ends) + Math.min(...ends)) / 2;
  const start = Math.min(4000 - extent, Math.max(0, Math.round((mid - extent / 2) / 125) * 125));
  const X = (y) => 155 + (482 * (y - start)) / extent;
  const chart = el("chart");
  chart.setAttribute("viewBox", "0 0 675 " + (rows.length * 46 + 44));
  let svg = "";
  for (let i = 0; i <= 4; i++) {
    const y = start + (i * extent) / 4,
      x = X(y);
    svg +=
      text(x, 23, metres(y), "middle") +
      `<path d="M${x} 32v${rows.length * 46 - 3}" stroke="#3b5565"/>`;
  }
  for (const [i, r] of rows.entries()) {
    const y = 54 + 46 * i;
    svg += text(7, y + 5, names[i]);
    svg += `<path d="M155 ${y}H637" stroke="#7190a6" stroke-width="2"/>`;
    if (r.bands.length) {
      const x = X(ends[i]);
      svg += `<path d="M155 ${y}H${x}" stroke="#58ddc7" stroke-width="4"/><path d="M${x} ${y - 15}v30" stroke="#ffcd69" stroke-width="3"/>`;
    }
    for (const p of r.rim) {
      if (p.y < start || p.y > start + extent) continue;
      svg += `<circle cx="${X(p.y)}" cy="${y}" r="5.6" fill="${p.loaded ? "#58ddc7" : "#112435"}" stroke="${p.loaded ? "#112435" : "#bed5e6"}" stroke-width="2"><title>${metres(p.y)} · ${p.loaded ? "trägt Druck" : fmt(1000 * p.gap, 3) + " mm Abstand"}</title></circle>`;
    }
  }
  chart.innerHTML = svg;
}

function render() {
  const study = studies[+el("scenario").value];
  const { stages, stable, peak } = study;
  const selected = stages[stage];
  const { rows, probe, spread } = selected;
  const extra = probe && el("probe").checked;
  el("probeControl").hidden = !probe;
  const visible = extra ? [...rows, probe] : rows;
  el("summary").classList.toggle("warn", !stable.force || !stable.width);
  const verdict = (ok) => (ok ? "≤" : ">");
  el("summary").textContent =
    `Größte Abweichungen im Test · Kraft ${percent(peak.force)} ${verdict(stable.force)} ${percent(limits.force)} · Breite ${metres(peak.width)} ${verdict(stable.width)} ${metres(limits.width)}`;
  el("levels").replaceChildren(
    ...stages.map((s, i) => {
      const b = document.createElement("button");
      b.textContent = metres(s.spacing);
      b.setAttribute("aria-pressed", i === stage);
      b.onclick = () => {
        stage = i;
        render();
      };
      return b;
    }),
  );
  diagram(visible, selected.spacing);
  el("results").innerHTML = visible
    .map((r, i) =>
      tr([
        names[i],
        r.rim.length,
        fmt(r.force / 1e9, 3) + " GN",
        metres(r.width),
        fmt(r.overlap * 1000, 3) + " mm",
      ]),
    )
    .join("");
  el("compare").textContent =
    `Auf dieser Stufe beträgt die Kraftstreuung der drei Netze ${percent(spread.force)}. Die Breiten liegen bis zu ${metres(spread.width)} auseinander.`;
  const local = rows[0];
  const point = local.rim.find(
    (p) => p.y >= 0 && rows[1].rim.some((q) => q.y === p.y && q.loaded !== p.loaded),
  );
  const state = (p) =>
    p.loaded ? "trägt der Punkt Druck" : "bleiben " + fmt(p.gap * 1000, 2) + " mm Abstand";
  if (extra) {
    el("detail").textContent =
      `Nur je ein neuer Punkt pro Flanke. Die geschätzte Breite ändert sich von ${metres(local.width)} auf ${metres(probe.width)}. Alle Innenpunkte bleiben gleich. Die Gegenprobe zählt separat.`;
  } else if (point) {
    el("detail").textContent =
      `Bei ${metres(point.y)} unterscheiden sich die Ergebnisse. Im örtlichen Netz ${state(point)}, im Netz mit gleichmäßigem Rand ${state(rows[1].rim.find((q) => q.y === point.y))}.`;
  } else if (study.center === null) {
    el("detail").textContent =
      "Die gerade Fuge trägt über die volle Breite. Die analytische Gegenprobe ergibt 7,5 MPa und damit 60 GN.";
  } else if (!study.approach) {
    el("detail").textContent =
      "Die Spitze berührt die Gegenseite ohne Druck. Die Kontaktbreite unter Last ist null.";
  } else {
    const active = local.rim.findLast((p) => p.loaded),
      free = local.rim.find((p) => p.y > active.y);
    el("detail").textContent =
      `Im örtlichen Netz trägt der Punkt bei ${metres(active.y)} noch Druck. Der nächste Punkt bei ${metres(free.y)} ist frei. Die Mitte bei ${metres(local.bands[0].to)} ergibt für beide Flanken zusammen ${metres(local.width)} Breite.`;
  }
  el("changes").innerHTML = study.changes
    .map((c, i) => tr([names[i], percent(c.force), metres(c.width)]))
    .join("");
  el("all").innerHTML = stages
    .map((s) =>
      tr([
        metres(s.spacing),
        fmt(s.tolerance * 1000, 2) + " mm",
        percent(s.spread.force),
        metres(s.spread.width),
      ]),
    )
    .join("");
}
for (const [i, s] of studies.entries())
  el("scenario").add(
    new Option(
      s.center === null
        ? "Gerade Fuge · 3 m"
        : s.approach
          ? "Vorsprung · " + metres(s.approach)
          : "Entlastet",
      i,
    ),
  );
el("scenario").onchange = () => {
  el("probe").checked = false;
  render();
};
el("probe").onchange = render;
render();
