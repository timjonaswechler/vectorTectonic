const { series, relativeWidth, limits, status } = CONTACT_ENDS;
const el = (id) => document.getElementById(id);
const fmt = (x, d = 2) => x.toLocaleString("de-DE", { maximumFractionDigits: d });
const metres = (x) => fmt(x) + " m";
const names = ["Örtlich", "Rand", "Innen fein"];
const options = [125, 62.5].flatMap((h) => names.map((name) => name + " · " + metres(h)));
for (const name of options) el("net").add(new Option(name));
el("net").selectedIndex = 2;
let round = series[1].length - 1;
function diagram(z, old) {
  const x = (y) => 324 + 0.69 * y;
  const text = (x, y, t) => `<text x="${x}" y="${y}" text-anchor="middle">${t}</text>`;
  let svg = "";
  for (let y = -400; y <= 400; y += 200)
    svg += text(x(y), 21, fmt(y)) + `<path d="M${x(y)} 30V175" stroke="#40586b"/>`;
  for (const [i, band] of [old, z].entries()) {
    const h = i ? 148 : 69;
    if (!band) {
      svg += text(324, h, "Start ohne Vorrunde");
      continue;
    }
    const a = x(band.from),
      b = x(band.to);
    const color = i ? "#59dfd1" : "#ffc071";
    svg += `<rect x="${a}" y="${h - 16}" width="${b - a}" height="32" fill="${color}" opacity=".18"/><path stroke="${color}" stroke-width="3" d="M${a} ${h - 17}v34M${b} ${h - 17}v34"/>`;
    svg +=
      text(324, h + 5, metres(band.to - band.from)) +
      text(a, h - 22, fmt(band.from)) +
      text(b, h - 22, fmt(band.to));
  }
  el("map").setAttribute("viewBox", "0 0 648 181");
  el("map").innerHTML = svg;
}
function render() {
  const mode = el("mode").selectedIndex;
  const history = series[mode];
  const current = history[round],
    previous = history[round - 1];
  const { net, change, sampling } = current.ends;
  const id = el("net").selectedIndex;
  const band = current.widths[id],
    prior = previous?.widths[id];
  diagram(band, prior);
  el("detail").textContent = prior
    ? `Das linke Ende verschiebt sich um ${metres(Math.abs(band.from - prior.from))}, das rechte um ${metres(Math.abs(band.to - prior.to))}. Erlaubt sind je ${metres(Math.min(limits.width, relativeWidth * Math.min(band.to - band.from, prior.to - prior.from)) / 2)}.`
    : "Die erste Änderung lässt sich ab Runde 1 messen.";
  const msg = el("message");
  const confirmed = current.pass && previous?.pass;
  msg.classList.toggle("warn", !current.pass);
  const verdict = !previous
    ? "Ausgangslösung ohne Vorrunde."
    : confirmed
      ? "Zwei Runden in Folge erfüllen alle Grenzen."
      : current.pass
        ? "Alle Grenzen eingehalten. Eine weitere Runde muss das Ergebnis bestätigen."
        : "Mindestens eine Grenze ist überschritten.";
  msg.textContent = `Runde ${round} · ${verdict} Kraftstreuung ${fmt(current.force * 100, 3)} %.`;
  for (const [i, b] of [...el("rounds").querySelectorAll("button")].entries())
    b.setAttribute("aria-pressed", round === i);
  function cell(c) {
    if (!c) return "<td>–</td>";
    const title = c.ids.map(([l, j]) => options[3 * l + j]).join(" / ");
    return `<td class="${c.delta > c.limit ? "fail" : ""}" title="${title}">${fmt(c.delta)} <span>/ ${fmt(c.limit)}</span></td>`;
  }
  el("results").innerHTML = [
    ["width", "Breite"],
    ["left", "Linkes Ende"],
    ["right", "Rechtes Ende"],
  ]
    .map(([key, title]) => `<tr><th>${title}</th>${cell(net[key])}${cell(change?.[key])}</tr>`)
    .join("");
  el("sampling").classList.toggle("fail", !sampling.pass);
  el("sampling").textContent =
    `Abstand der Knoten am kritischsten Übergang · ${metres(sampling.step.delta)} bei erlaubten ${metres(sampling.step.limit)}.`;
}
function modeChanged() {
  const history = series[el("mode").selectedIndex];
  round = Math.min(round, history.length - 1);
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
el("net").onchange = render;
el("mode").onchange = modeChanged;
modeChanged();
