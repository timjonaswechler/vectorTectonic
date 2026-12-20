const { runs, limits } = CONTACT_ROUNDS;
const el = (id) => document.getElementById(id);
const fmt = (n, d = 3) => n.toLocaleString("de-DE", { maximumFractionDigits: d });
const m = (n) => fmt(n) + " m",
  pct = (n) => fmt(n * 100) + " %";
const names = ["Örtlich", "Rand", "Innen fein"];
let round = 0;
function chart(history) {
  const svg = el("chart");
  svg.setAttribute("viewBox", "0 0 640 215");
  const x = (i) => 66 + (i * 530) / (history.length - 1);
  const y = (f) => 178 - (150 * f) / 0.1;
  let html = `<rect x="55" y="${y(limits.force)}" width="552" height="${178 - y(limits.force)}" fill="#204853"/>`;
  for (const p of [10, 8, 6, 4, 1]) {
    const h = y(p / 100);
    html += `<text x="50" y="${h + 4}" text-anchor="end">${p} %</text><path d="M55 ${h}H607" stroke="${p === 1 ? "#c3d4e5" : "#395468"}" stroke-dasharray="${p === 1 ? "5 4" : "none"}"/>`;
  }
  html += `<path d="M${x(round)} 23V183" stroke="#bad0df" stroke-width="1.5"/>`;
  history.forEach((s, i) => (html += `<text text-anchor="middle" x="${x(i)}" y="205">${i}</text>`));
  for (const [key, color] of [
    ["peak", "#59dfd1"],
    ["change", "#ffc071"],
  ]) {
    const points = history.flatMap((s, i) => (s[key] ? [[x(i), y(s[key].force), s[key].force]] : []));
    if (!points.length) continue;
    html += `<path d="M${points.map(([a, b]) => [a, b]).join("L")}" stroke="${color}" stroke-width="2.5" fill="none"/>`;
    for (const [a, b, f] of points) {
      html += `<g transform="translate(${a} ${b})" fill="${color}" stroke="#102234"><title>${pct(f)}</title>${key === "peak" ? '<circle r="5"/>' : '<path d="M0 -6L6 0L0 6L-6 0Z"/>'}</g>`;
    }
  }
  svg.innerHTML = html;
}
function render() {
  const run = runs[el("load").selectedIndex];
  const { history, status } = run,
    step = history[round];
  const last = history.at(-1),
    n = history.length - 1;
  const messages = {
    stable: `Nach ${n} Runden sinkt die Kraftstreuung von ${pct(history[0].peak.force)} auf ${pct(last.peak.force)}. Die letzten beiden Runden erfüllen alle Vergleichsgrenzen.`,
    unchanged:
      run.approach === 0
        ? "Die entlastete Fuge trägt keine Kraft. Es gibt keine Kanten zum Verfeinern."
        : "Die gerade Fuge trägt gleichmäßig Druck. Alle sechs Rechnungen ergeben 60 GN über 8 km ohne weitere Verfeinerung.",
    nodeLimit: `Knotenlimit erreicht. Die nächste Runde benötigt ${run.required} Punkte bei einem Limit von ${run.limit}.`,
    roundLimit: `Nach ${n} Runden fehlt noch die Bestätigung.`,
  };
  el("message").textContent = messages[status];
  el("message").classList.toggle("warn", status.endsWith("Limit"));
  el("progress").hidden = n === 0;
  if (n) chart(history);
  for (const [i, b] of [...el("buttons").children].entries())
    if (i) b.setAttribute("aria-pressed", round === i - 1);
  el("round").textContent = round ? "Runde " + round : "Start";
  const cell = (value, ok) => `<td class="${ok ? "" : "fail"}">${value}</td>`;
  const row = (name, data) =>
    `<tr><th>${name}</th>${data ? cell(pct(data.force), data.force <= limits.force) + cell(m(data.width), data.width <= limits.width) : "<td>–</td><td>–</td>"}</tr>`;
  el("metrics").innerHTML =
    row("Zwischen Netzen", step.peak) + row("Zur Vorrunde", step.change) + row("Grenze", limits);
  const verdict = !round
    ? "Ausgangslösung ohne Vorrunde."
    : !step.pass
      ? "Noch nicht alle Grenzen erreicht."
      : history[round - 1].pass
        ? "Zweite erfolgreiche Prüfung in Folge. Die Rechnung stoppt."
        : "Erste erfolgreiche Prüfung. Eine weitere Runde muss das Ergebnis bestätigen.";
  el("verdict").textContent =
    (step.profile ? "Profilziel auf beiden Stufen erfüllt. " : "Profilziel verfehlt. ") + verdict;
  const level = step.levels[el("level").selectedIndex];
  el("target").textContent = "Profilziel " + fmt(1000 * level.tolerance) + " mm";
  el("rows").innerHTML = level.rows
    .map(
      (r, j) =>
        `<tr><th>${names[j]}</th><td>${fmt(r.count)}</td><td>${fmt(r.force / 1e6, 2)} MN</td><td>${m(r.width)}</td>${cell(fmt(r.overlap * 1000) + " mm", r.overlap <= level.tolerance)}</tr>`,
    )
    .join("");
  el("detail").textContent =
    "Zusätzliche Punkte in dieser Runde je Netz · " +
    level.rows.map((r, i) => names[i] + " " + r.added.length).join(" · ");
}
function load() {
  const { history } = runs[el("load").selectedIndex];
  round = history.length - 1;
  el("buttons").replaceChildren(
    Object.assign(document.createElement("span"), { textContent: "Runde" }),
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
el("level").onchange = render;
el("load").onchange = load;
load();
