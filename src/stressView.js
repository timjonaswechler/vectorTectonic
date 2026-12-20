const { studies, limit } = STRESS_STUDY;
const el = (id) => document.getElementById(id);
const fmt = (x, digits = 3) => x.toLocaleString("de-DE", { maximumFractionDigits: digits });
const percent = (x) => fmt(x * 100) + " %";
const mpa = (x) => fmt(x / 1e6);
let round;

function drawMap(faces, length) {
  const colors = [
    "#2b5676",
    "#307887",
    "#47a09c",
    "#8ab890",
    "#dfc35d",
    "#f59449",
    "#e75435",
    "#ae2532",
  ];
  el("map").innerHTML =
    faces
      .map(({ points, stress }) => {
        const color = colors[[1, 2, 4, 8, 16, 32, 64].filter((v) => stress >= v * 1e6).length];
        return `<polygon points="${points.join(" ")}" fill="${color}" stroke="#0d2636" stroke-width="1.3"><title>${mpa(stress)} MPa</title></polygon>`;
      })
      .join("") +
    `<rect width="${length}" height="${length}" stroke="#102435" stroke-width="13" fill="none"/><rect width="${length}" height="${length}" stroke="white" stroke-width="7" fill="none"/>`;
}

function drawChart(history) {
  const top = Math.max(20, Math.ceil(Math.max(...history.map((r) => r.peaks[1])) / 2e7) * 20);
  const x = (i) => (history.length === 1 ? 212 : 40 + (350 * i) / (history.length - 1));
  const y = (v) => 154 - (136 * v) / top;
  let svg = [0, top / 2, top]
    .map(
      (v) =>
        `<path d="M40 ${y(v)}h350" stroke="#38505f"/><text x="30" y="${y(v) + 4}" text-anchor="end">${v}</text>`,
    )
    .join("");
  svg += `<path d="M${x(round)} 10V158" stroke="#fff" stroke-dasharray="3 4"/>`;
  svg += history
    .map((_, i) => `<text x="${x(i)}" y="178" text-anchor="middle">${i}</text>`)
    .join("");
  for (const [field, color] of [
    ["peaks", "#ffac73"],
    ["values", "#58e6ce"],
  ]) {
    const points = history.map((r, i) => [x(i), y(r[field][1] / 1e6)]);
    svg += `<polyline points="${points.join(" ")}" fill="none" stroke="${color}" stroke-width="2.5"/>`;
    svg += points
      .map(
        ([cx, cy], i) =>
          `<circle cx="${cx}" cy="${cy}" r="${i === round ? 5 : 3}" fill="${color}"/>`,
      )
      .join("");
  }
  el("chart").innerHTML = svg;
}

function render() {
  const study = studies[el("slide").selectedIndex];
  const { length, history } = study.series[el("length").selectedIndex];
  const row = history[round];
  drawMap(study.maps[round], length);
  drawChart(history);
  el("peak").textContent = "Spitze " + mpa(row.peaks[1]) + " MPa";
  el("mean").textContent = "Mittel " + mpa(row.values[1]) + " MPa";
  el("caption").textContent = `Runde ${round} · ${length} × ${length} m`;
  el("rounds")
    .querySelectorAll("button")
    .forEach((b, i) => b.setAttribute("aria-pressed", i === round));
  el("results").innerHTML = history
    .map(
      (r, i) =>
        `<tr class="${i === round ? "active" : ""}"><th>${i}</th>${r.values.map((v) => `<td>${mpa(v)}</td>`).join("")}<td>${percent(r.spread)}</td><td>${r.change === null ? "–" : percent(r.change)}</td></tr>`,
    )
    .join("");
  const report = el("report");
  report.classList.toggle("warn", !study.unloaded && !row.stable);
  if (study.unloaded)
    report.textContent = "Offene Fuge. Beide Netze bleiben druckfrei. Es gibt keine weitere Runde.";
  else if (!round)
    report.textContent =
      "Ausgangsnetz. Für den Vergleich mit der Vorrunde fehlt noch eine Verfeinerung.";
  else if (row.stable)
    report.textContent = `Prüfziel erreicht. Die Mittelwerte unterscheiden sich um ${percent(row.spread)}. Beide Kriterien sind zwei Runden in Folge erfüllt.`;
  else if (row.pass)
    report.textContent =
      "Beide Kriterien sind in dieser Runde erfüllt. Eine weitere Bestätigung fehlt.";
  else
    report.textContent =
      row.spread > limit
        ? `Prüfziel verfehlt. Zwischen den Netzen liegen ${percent(row.spread)}. Die Änderung zur Vorrunde beträgt ${percent(row.change)}.`
        : `Prüfziel verfehlt. Die Änderung zur Vorrunde liegt mit ${percent(row.change)} über der Grenze.`;
}

function selectStudy() {
  const study = studies[el("slide").selectedIndex];
  round = study.maps.length - 1;
  el("rounds").replaceChildren(
    "Runde",
    ...study.maps.map((_, i) => {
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
for (const s of studies)
  el("slide").add(new Option(fmt(s.slide / 1000) + " km" + (s.unloaded ? " · offen" : "")));
for (const s of studies[0].series) el("length").add(new Option(s.length + " m"));
el("length").selectedIndex = 1;
el("length").onchange = render;
el("slide").onchange = selectStudy;
selectStudy();
