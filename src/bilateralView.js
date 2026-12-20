import { bilateral, loadThreshold, driveFromTip } from "./bilateral.js";
const get = (id) => document.getElementById(id);
const fmt = (n, d = 2) =>
  (Math.abs(n) < 0.5 * 10 ** -d ? 0 : n).toLocaleString("de-DE", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
let years = 100,
  youngA = 30,
  youngB = 60,
  results,
  center;
const scale = 0.039;
const y = (v) => 183 - scale * v;
const x = (p) => {
  const depth = Math.sign(p.x) * p.depth;
  return 350 + scale * (depth + 300 * (p.x - depth + p.dx));
};
const label = (a, b, s, color = "#fff") => `<text x="${a}" y="${b}" fill="${color}">${s}</text>`;
function fill(stress) {
  const low = [28, 61, 87],
    high = stress >= 0 ? [254, 145, 58] : [53, 206, 191];
  const t = Math.min(1, Math.abs(stress) / 16e6);
  return "rgb(" + low.map((v, i) => Math.round(v + (high[i] - v) * t)).join(",") + ")";
}
function draw(s, row) {
  const show = (body, name, young, side) => {
    const coords = body.points.map((p) => x(p) + "," + y(p.y));
    const cells = s.mesh.faces
      .map(
        (f, i) =>
          `<path d="M${f.map((k) => coords[k]).join("L")}Z" fill="${fill(body.stress[i])}" stroke="#c6daea" stroke-opacity=".42" stroke-width=".76"/>`,
      )
      .join("");
    const rim = body.points.filter((p) => p.depth === 0).sort((a, b) => a.y - b.y);
    const back = 350 + side * 8000 * scale;
    const outline = `M${back} ${y(-4000)}L${rim.map((p) => [350 + scale * 300 * p.x, y(p.y)].join(",")).join("L")}L${back} ${y(4000)}Z`;
    const at = (d) => body.points.find((p) => p.depth === d && p.y === row);
    const gauges = body.gauges
      .filter((g) => g.y === row)
      .map(({ depth }) => {
        const a = x(at(depth)),
          b = x(at(depth + 1000)),
          v = y(row);
        const line = `M${a} ${v}H${b}M${a} ${v - 5}v10 M${b} ${v - 5}v10`;
        return `<path d="${line}" stroke="#09192c" stroke-width="5"/><path d="${line}" stroke="white" stroke-width="2"/>`;
      })
      .join("");
    const sign = years < 0 ? side : -side;
    const arrow =
      years === 0
        ? ""
        : `<path d="M${350 + side * (years < 0 ? 320 : 341)} 183 h${sign * 21} m${-sign * 7} -6 l${sign * 7} 6 ${-sign * 7} 6" fill="none" stroke="#fff" stroke-width="3"/>`;
    return (
      cells +
      `<path d="${outline}" stroke="#fff" fill="none" stroke-dasharray="4 5"/>` +
      gauges +
      arrow +
      label(350 + side * 165, 18, name + " · " + young + " GPa")
    );
  };
  const contacts = s.rim
    .filter((p) => p.force > loadThreshold)
    .map(
      (p) =>
        `<circle cx="${x(s.A.points[p.a / 2])}" cy="${y(p.y)}" r="3.5" stroke="#162639" fill="#ffdc68"/>`,
    )
    .join("");
  document.querySelector("svg").innerHTML =
    show(s.A, "A", youngA, -1) + show(s.B, "B", youngB, 1) + contacts;
}
function display() {
  const s = results[get("mesh").value],
    row = Number(get("row").value),
    q = get("quantity").value;
  draw(s, row);
  get("width").textContent = fmt(s.width / 1000, 3) + " km";
  get("force").textContent = fmt(s.force / 1e9) + " GN";
  get("faces").textContent = fmt(2 * s.mesh.faces.length, 0);
  const multiplier = { stress: 1e-6, shortening: 1000, displacement: 1 }[q];
  const headings = document.querySelectorAll("thead th");
  [0, 2, 5].forEach(
    (v, i) => (headings[i + 1].textContent = (q === "displacement" ? v : v + "–" + (v + 1)) + " km"),
  );
  document.querySelector("tbody").innerHTML = ["A", "B"]
    .map(
      (key) =>
        `<tr><th>${key}</th>${s[key].gauges
          .filter((g) => g.y === row)
          .map((g) => "<td>" + fmt(g[q] * multiplier) + "</td>")
          .join("")}</tr>`,
    )
    .join("");
  const description = {
    stress:
      "Mittlere Druckspannung in 2 km breiten Streifen um die weißen Messlinien. Minus bedeutet Zug.",
    shortening:
      "Jede weiße Strecke war 1 km lang. Eine negative Verkürzung bedeutet, dass die Strecke länger wird.",
    displacement:
      "Weg der jeweils fugennäheren Marke. Positive Werte gehen nach rechts, negative nach links. Beide Außenränder bewegen sich.",
  };
  get("explain").textContent =
    description[q] +
    (center === null && years > 0
      ? " Bei gerader Kante ist die Druckspannung überall gleich. Die weichere Seite verkürzt sich stärker."
      : "");
  get("meshinfo").textContent =
    years <= 0
      ? years === 0
        ? "Erste Berührung ohne Druck. Beide Seiten haben ihre unbelastete Form."
        : "Die Fuge öffnet sich um 1 m. Keine Zugkraft."
      : "Die geschätzte Kontaktbreite beträgt im groben Netz und nach zwei Verfeinerungsstufen " +
        [results.coarse, results.regional, results.regional2]
          .map((r) => fmt(r.width / 1000, 3))
          .join(" → ") +
        " km. Die Breite hängt vom Abstand der Randpunkte ab.";
}
function solve() {
  center = get("shape").value === "flat" ? null : Number(get("shape").value);
  const approach = years < 0 ? -1 : driveFromTip(center ?? 0, years).approach;
  results = bilateral({ approach, center, youngA: youngA * 1e9, youngB: youngB * 1e9 });
  for (const b of document.querySelectorAll("[data-step]"))
    b.setAttribute("aria-pressed", Number(b.dataset.step) === years);
  get("drive").textContent =
    years > 0
      ? years + " Jahre bei 30 mm/Jahr ab Kontakt"
      : years === 0
        ? "0 m Vorschub"
        : "1 m Abstand an der engsten Stelle";
  display();
}
get("shape").onchange = () => {
  get("row").value = get("shape").value === "flat" ? "0" : get("shape").value;
  solve();
};
get("swap").onclick = () => {
  [youngA, youngB] = [youngB, youngA];
  solve();
};
for (const b of document.querySelectorAll("[data-step]"))
  b.onclick = () => {
    years = Number(b.dataset.step);
    solve();
  };
for (const id of ["row", "mesh", "quantity"]) get(id).onchange = display;
solve();
