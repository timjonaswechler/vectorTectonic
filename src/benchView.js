import { bench, drive, steps } from "./bench.js";
import { mapSvg, palette } from "./benchMap.js";
const el = (id) => document.getElementById(id);
const fmt = (x, d = 1) => x.toLocaleString("de-DE", { maximumFractionDigits: d });
const model = bench();
const slider = el("time");
slider.max = steps;
let frame,
  playing = false,
  timer,
  preview = true;
el("colors").innerHTML = palette.map((c) => `<i style="background:${c}"></i>`).join("");
function draw() {
  const options = Object.fromEntries(
    [...document.querySelectorAll("input[type=checkbox]")].map((c) => [c.id, c.checked]),
  );
  el("scene").innerHTML = mapSvg(model, frame, options);
  el("tracking").hidden = !options.marks;
  const { A, B, gap } = frame.marks;
  const dy = B.y - A.y;
  el("tracking").textContent =
    (gap < 1e-9
      ? "A1 berührt B."
      : `Zwischen A1 und B liegen ${gap < 0.001 ? "weniger als 1" : fmt(gap * 1000)} mm.`) +
    (Math.abs(dy) < 0.05
      ? " B1 liegt fast auf gleicher Höhe."
      : ` B1 liegt ${fmt(Math.abs(dy))} m ${dy > 0 ? "höher" : "tiefer"} als A1.`);
  el("scale").hidden = el("dots").hidden = !options.pressure;
  el("zoom").textContent = options.lens ? "Fuge quer ×400" : "Beide Achsen gleich skaliert";
}
function render() {
  const step = Number(slider.value),
    direction = Number(el("direction").value),
    peak = Number(el("peak").value);
  frame = model.frame(step, direction, peak);
  draw();
  el("prev").disabled = step === 0;
  el("next").disabled = step === steps;
  el("clock").textContent = fmt((step / steps) * 100) + " %";
  const { contacts, force, approach, slide } = frame;
  const loaded = contacts.length > 0;
  el("state").textContent = loaded
    ? "Unter Druck"
    : peak === 0
      ? "Ohne Druck"
      : step < steps / 2
        ? "Annäherung"
        : "Getrennt";
  el("force").textContent = "Kontaktkraft " + fmt(force / 1e9, 2) + " GN";
  const travel = slide - drive(0, direction, peak).slide;
  el("data").textContent =
    `Vorschub ${fmt(approach, 2)} m · B seit Start ${fmt(Math.abs(travel))} m${travel ? (travel > 0 ? " nach oben" : " nach unten") : ""}`;
  if (!loaded) {
    el("explain").textContent =
      peak === 0
        ? "Ohne Vorschub bleiben die Ränder druckfrei."
        : step < steps / 2
          ? "Die Ränder nähern sich. Noch überträgt kein Punkt Kraft."
          : "Die Ränder sind wieder frei. Beide Flächen haben ihre ursprüngliche Form.";
  } else {
    const strongest = contacts.reduce((p, q) => (p.force > q.force ? p : q));
    const location =
      Math.abs(strongest.y) < 125
        ? "auf Höhe der Mitte von A"
        : fmt(Math.abs(strongest.y)) +
          " m " +
          (strongest.y > 0 ? "oberhalb" : "unterhalb") +
          " der Mitte von A";
    el("explain").textContent =
      (contacts.length === 1
        ? "Ein Punkt trägt die gesamte Last."
        : contacts.length + " Punkte übertragen Kraft.") +
      " Die größte Einzelkraft wirkt " +
      location +
      ".";
  }
}
function stop() {
  playing = false;
  clearTimeout(timer);
  preview = false;
  el("play").textContent = Number(slider.value) === steps ? "↻ Neustart" : "▶ Weiter";
}
function seek(step) {
  slider.value = step;
  stop();
  render();
}
function tick() {
  if (!playing) return;
  if (Number(slider.value) === steps) {
    stop();
    return;
  }
  slider.stepUp();
  render();
  timer = setTimeout(tick, 55);
}
el("play").onclick = () => {
  if (playing) return stop();
  if (preview || Number(slider.value) === steps) slider.value = 0;
  preview = false;
  playing = true;
  el("play").textContent = "Ⅱ Pause";
  render();
  timer = setTimeout(tick, 55);
};
slider.oninput = () => seek(slider.value);
for (const button of el("jump").children) button.onclick = () => seek(button.dataset.step);
el("prev").onclick = () => seek(Number(slider.value) - 1);
el("next").onclick = () => seek(Number(slider.value) + 1);
for (const c of document.querySelectorAll("input[type=checkbox]")) c.onchange = draw;
for (const c of document.querySelectorAll("select")) c.onchange = render;
render();
