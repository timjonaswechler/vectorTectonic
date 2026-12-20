const { studies, materialMeshes, limit } = FREE_EDGE;
const el = (id) => document.getElementById(id);
const fmt = (x, d = 2) => x.toLocaleString("de-DE", { maximumFractionDigits: d });
const percent = (x) => fmt(100 * x, 3) + " %";
const colors = ["#386183", "#397d8a", "#54a59d", "#a7c685", "#edc75e", "#f58b43", "#e54c31", "#ae2532"];
el("colors").innerHTML = colors.map((c) => `<i style="background:${c}"></i>`).join("");
let round;
function map(id, row, slide, width, layer, isStress) {
  const scale = 340 / width;
  const field = isStress ? "stress" : "change",
    unit = isStress ? 1e6 : 1;
  const breaks = isStress ? [0.25, 0.5, 1, 2, 4, 8, 16] : [-0.1, 0.1, 0.5, 1, 2, 4, 8];
  let svg = "";
  for (const side of ["A", "B"]) {
    const data = row[side];
    const mesh = layer < 0 ? data.mesh : materialMeshes[layer];
    const values = layer < 0 ? data : data.layers[layer];
    // Beide Karten in Ausgangsadressen. B ist um den Antrieb verschoben,
    // die elastischen Wege von wenigen Metern bleiben in der Bilanz.
    const sign = side === "A" ? -1 : 1;
    const pts = mesh.nodes.map(([d, y]) => [
      170 + sign * (2 + d * scale),
      66 + scale * (4000 - y + (side === "A" ? slide : 0)),
    ]);
    for (const [i, face] of mesh.faces.entries()) {
      const tri = face.map((j) => pts[j]);
      if (
        tri.every((p) => p[1] > 218) ||
        tri.every((p) => p[1] < 0) ||
        tri.every((p) => Math.abs(p[0] - 170) > 170)
      )
        continue;
      const v = values[field][i] / unit;
      const color = colors[breaks.filter((b) => v >= b).length];
      const path = tri.map(([x, y]) => x.toFixed(2) + " " + y.toFixed(2)).join("L");
      svg += `<path d="M${path}Z" fill="${color}" stroke="#0c2434" stroke-opacity=".52" stroke-width=".7"><title>${side} · ${fmt(v)} ${isStress ? "MPa" : "m"}</title></path>`;
    }
  }
  svg +=
    '<path d="M170 59l7 7 -7 7 -7 -7Z" fill="#ffdc6b" stroke="#382200"/><g text-anchor="middle" font-weight="bold"><rect x="10" y="12" width="28" height="28" rx="5" fill="#0c2434"/><text x="24" y="32">A</text><rect x="302" y="78" width="28" height="28" rx="5" fill="#0c2434"/><text x="316" y="98">B</text></g><text x="187" y="49">Freies Ende</text>';
  el(id).innerHTML = svg;
  const b = layer < 0 ? row.B : row.B.layers[layer];
  const value = Math.max(...b[field]) / unit;
  const count = layer < 0 ? row.B.mesh.faces.length : materialMeshes[layer].faces.length;
  el(layer < 0 ? "solver" : "average").textContent =
    `B · ${count} Dreiecke · Maximum ${fmt(value)} ${isStress ? "MPa" : "m"}`;
}
function render() {
  const study = studies[el("slide").selectedIndex];
  const { history, status, slide } = study;
  const step = history[round],
    row = step.rows[el("spacing").selectedIndex];
  const width = el("zoom").selectedIndex ? 400 : 3000;
  const layer = el("material").selectedIndex,
    isStress = !el("field").selectedIndex;
  map("mesh", row, slide, width, -1, isStress);
  map("cells", row, slide, width, layer, isStress);
  el("width").textContent = "Breite je Karte " + fmt(width) + " m";
  el("low").textContent = isStress ? "< 0,25" : "< −0,1";
  el("high").textContent = isStress ? "≥ 16 MPa" : "≥ 8 m";
  el("count").textContent =
    fmt(row.force / 1e9, 3) +
    " GN · " +
    (row.contacts.length === 1 ? "1 belasteter Punkt" : row.contacts.length + " belastete Punkte");
  for (const [i, b] of [...el("rounds").querySelectorAll("button")].entries())
    b.setAttribute("aria-pressed", round === i);
  const ok = step.pass && history[round - 1]?.pass;
  const unloaded = status === "unloaded";
  el("report").classList.toggle("warn", !ok && !unloaded);
  el("report").textContent = unloaded
    ? `Kleinster Spalt ${fmt(row.minGap * 1000)} mm. Kein Druck, keine Verfeinerung.`
    : `Kraftunterschied ${percent(step.spread)}. ` +
      (ok
        ? "Beide Kriterien zweimal erfüllt."
        : step.pass
          ? "Eine weitere Runde muss das Ergebnis bestätigen."
          : step.spread > limit
            ? "Die Netze liegen noch zu weit auseinander."
            : "Die Änderung zur Vorrunde ist noch zu groß.");
  el("results").innerHTML = history
    .map(
      (s, i) =>
        `<tr class="${i === round ? "active" : ""}"><th>${i}</th>${s.rows.map((r) => `<td>${fmt(r.force / 1e9, 3)}</td>`).join("")}<td>${percent(s.spread)}</td><td>${s.change === null ? "–" : percent(s.change)}</td></tr>`,
    )
    .join("");
  el("remark").textContent = unloaded
    ? "Der Rand bleibt offen, obwohl noch 2,5 km der beiden Seiten einander gegenüberliegen."
    : "Die Prüfung gilt für die gesamte Kraft. Der höchste Druckwert am Rand hängt weiter davon ab, über wie viel Fläche wir mitteln.";
  el("volume").textContent =
    `Materialvolumen auf der gewählten Karte in km³ · A ${fmt(row.A.layers[layer].volume / 1e9, 4)} · B ${fmt(row.B.layers[layer].volume / 1e9, 4)}. Größte Abweichung der Auflagerkräfte vom Betrag der Kontaktkraft ${fmt(row.residual, 5)} N.`;
}
function chooseStudy() {
  const { history } = studies[el("slide").selectedIndex];
  round = history.length - 1;
  el("rounds").replaceChildren(
    "Runde",
    ...history.map((_, i) => {
      const b = document.createElement("button");
      b.textContent = i;
      b.onclick = () => {
        round = i;
        render();
      };
      return b;
    }),
  );
  render();
}
for (const c of document.querySelectorAll("select")) c.onchange = render;
el("slide").onchange = chooseStudy;
chooseStudy();
