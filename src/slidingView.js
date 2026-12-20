const { runs, slides, forceLimit } = SLIDING_STUDY;
const el = (id) => document.getElementById(id);
const fmt = (x, d = 2) => x.toLocaleString("de-DE", { maximumFractionDigits: d });
const metres = (x) => fmt(x) + " m";
const signed = (x) => (Math.abs(x) < 0.005 ? "0 m" : (x > 0 ? "+" : "−") + metres(Math.abs(x)));
const slider = el("slide");
slider.max = slides.length - 1;
slider.value = slides.indexOf(1250);
function diagram({ a, b, marks, loaded }, m) {
  const half = 4005 + Math.abs(Number(slides[slider.value])) / 2;
  const mid = slides[slider.value] / 2;
  const x = (y) => 350 + (285 * (y - mid)) / half;
  const text = (x, y, s) => `<text x="${x}" y="${y}" text-anchor="middle">${s}</text>`;
  let svg = "";
  const lo = Math.max(a[0], b[0]),
    hi = Math.min(a[1], b[1]);
  if (hi > lo) svg += `<rect x="${x(lo)}" y="58" width="${x(hi) - x(lo)}" height="90" fill="#25495b"/>`;
  for (const [name, range, h, key] of [
    ["A", a, 58, "y"],
    ["B", b, 148, "old"],
  ]) {
    svg +=
      text(23, h + 5, name) +
      `<rect x="${x(range[0])}" y="${h - 13}" width="${x(range[1]) - x(range[0])}" height="26" rx="3" fill="#4a647c"/>`;
    for (const mark of marks) {
      const pos = x(mark[key]);
      svg +=
        `<path d="M${pos} ${h - 13}v26" stroke="#90a5ba"/>` +
        text(pos, h === 58 ? 28 : 189, fmt(mark.address / 1000) + " km");
    }
  }
  for (const y of loaded) svg += `<path d="M${x(y)} 89v28" stroke="#b2c9d9" stroke-width="2"/>`;
  const here = x(m.y),
    old = x(m.old);
  svg += `<path d="M${old} 138l10 10 -10 10 -10 -10Z" fill="#ffc071"/>`;
  if (m.partner !== null)
    svg += `<path d="M${here} 58V148" stroke="#59dfd1" stroke-width="3"/><circle cx="${here}" cy="148" r="6" fill="#59dfd1" stroke="#102234" stroke-width="2"/>`;
  else
    svg += `<path d="M${here} 58V148m-6 -6l12 12m0 -12l-12 12" stroke="#ffc071" stroke-width="2" stroke-dasharray="6 3"/>`;
  svg += `<circle cx="${here}" cy="58" r="7" fill="#59dfd1" stroke="#102234" stroke-width="2"/>`;
  el("map").innerHTML = svg;
}
function render() {
  const slide = slides[slider.value],
    center = el("shape").selectedIndex ? 2000 : null;
  const approach = Number(el("drive").value),
    spacing = Number(el("net").value);
  const options = runs.filter(
    (r) => r.center === center && r.slide === slide && r.approach === approach,
  );
  const r = options.find((r) => r.spacing === spacing),
    other = options.find((t) => t !== r);
  const m = r.marks[el("mark").selectedIndex];
  el("prev").disabled = slide === slides[0];
  el("next").disabled = slide === slides.at(-1);
  el("distance").textContent = signed(slide);
  slider.setAttribute("aria-valuetext", signed(slide));
  diagram(r, m);
  const start = "Der Marke auf A bei " + signed(m.address);
  el("result").textContent =
    m.partner === null
      ? start +
        " liegt kein Material von B mehr gegenüber. " +
        (r.force > 0 ? "Andere Stellen der Fuge tragen weiter Druck." : "Die Fuge trägt keinen Druck.")
      : start +
        " liegt jetzt auf B die ursprüngliche Adresse " +
        signed(m.partner) +
        " gegenüber. " +
        (m.gap > 1e-9
          ? "Hier bleibt ein Spalt."
          : r.force === 0
            ? "Die Berührung ist druckfrei."
            : "Die Ränder berühren sich hier.");
  el("length").textContent = metres(r.overlap);
  el("force").textContent = fmt(r.force / 1e9, 3) + " GN";
  el("gap").textContent =
    m.gap === null
      ? "Kein Gegenüber"
      : m.gap <= 1e-9
        ? "0 mm"
        : m.gap < 0.00001
          ? "< 0,01 mm"
          : fmt(m.gap * 1000) + " mm";
  const max = Math.max(other.force, r.force);
  const spread = max ? Math.abs(other.force - r.force) / max : 0;
  const note = el("compare");
  note.classList.toggle("warn", spread > forceLimit);
  note.textContent = `Bei ${metres(other.spacing)} Knotenabstand ergeben sich ${fmt(other.force / 1e9, 3)} GN. Die Kräfte unterscheiden sich um ${fmt(100 * spread)} %.`;
  if (spread > forceLimit)
    note.textContent += ` Das überschreitet die Vergleichsgrenze von ${fmt(100 * forceLimit)} %. Die genaue Kraft ist unsicher.`;
  el("balance").textContent =
    "Die Auflagerkräfte weichen im Betrag um höchstens " +
    fmt(r.balance, 5) +
    " N von der Kontaktkraft ab.";
  el("volume").textContent =
    "Materialvolumen in km³ bei 32 km Ausgangsdicke · A " +
    fmt(r.volumes[0] / 1e9, 4) +
    " · B " +
    fmt(r.volumes[1] / 1e9, 4) +
    ". Beide behalten ihr Ausgangsvolumen.";
}
for (const input of document.querySelectorAll("select")) input.onchange = render;
el("prev").onclick = () => {
  slider.stepDown();
  render();
};
el("next").onclick = () => {
  slider.stepUp();
  render();
};
slider.oninput = render;
render();
