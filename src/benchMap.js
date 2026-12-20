import { cross } from "./overlay.js";

// Gleicher Maßstab für beide Platten, Druckfeld und Markierungen.
// Die Lupe streckt nur den Streifen von −6 bis +6 m quer zur Fuge.
const scale = 0.035;
export function project([x, y], lens) {
  const offset = lens ? 399 * Math.max(-6, Math.min(6, x)) : 0;
  return [380 + scale * (x + offset), 240 - scale * y];
}

// Auch ein gerades Segment kann an beiden Grenzen der Lupe abknicken.
// Die Zwischenpunkte erhalten den gemeinsamen Ort von Netz und Kontur.
export function projectRing(points, lens, closed = true) {
  const out = [];
  for (const [i, p] of points.entries()) {
    const q = points.at(i - 1);
    if (lens && (closed || i))
      for (const x of p[0] > q[0] ? [-6, 6] : [6, -6]) {
        if ((q[0] - x) * (p[0] - x) >= 0) continue;
        const t = (x - q[0]) / (p[0] - q[0]);
        out.push(project([x, q[1] + t * (p[1] - q[1])], lens));
      }
    out.push(project(p, lens));
  }
  return out;
}

export const palette = ["#d4bc68", "#efa24a", "#ef7839", "#e84c2d", "#c42e30", "#902439"];
export const levels = [1, 2, 4, 6, 9, 12]; // MPa

// Die Dreiecksspannung ist konstant. Für die Farbstufen mitteln wir
// vorzeichenbehaftet je Knoten nach Ausgangsfläche. Die Rechnung der
// Kräfte bleibt unabhängig von dieser Glättung für die Darstellung.
export function stressField(mesh, body) {
  const area = new Float64Array(mesh.nodes.length),
    values = new Float64Array(mesh.nodes.length);
  for (const [i, face] of mesh.faces.entries()) {
    const weight = cross(...face.map((j) => mesh.nodes[j]));
    for (const j of face) {
      area[j] += weight;
      values[j] += weight * body.stress[i];
    }
  }
  return values.map((value, i) => value / area[i] / 1e6);
}

// Teilfläche über einer Druckschwelle, linear zwischen den Knoten.
function band(points, level) {
  const out = [];
  for (const [i, p] of points.entries()) {
    const q = points.at(i - 1);
    if (p[2] >= level !== q[2] >= level) {
      const t = (level - q[2]) / (p[2] - q[2]);
      out.push([q[0] + t * (p[0] - q[0]), q[1] + t * (p[1] - q[1])]);
    }
    if (p[2] >= level) out.push(p);
  }
  return out;
}

const coord = ([x, y]) => x.toFixed(2) + " " + y.toFixed(2);
const path = (points, lens) => "M" + projectRing(points, lens).map(coord).join("L") + "Z";

function surface(mesh, body, side, frame, options) {
  const { lens, pressure, net } = options;
  const vertices = mesh.nodes.map(([x, y], i) => [x + body.points[i].dx, y + body.points[i].dy]);
  const outline = path(
    mesh.ring.map((i) => vertices[i]),
    lens,
  );
  let svg = `<path d="${outline}" fill="url(#land${side})"/>`;
  if (pressure && frame.force > 0) {
    const stress = stressField(mesh, body);
    const paths = levels.map(() => "");
    for (const face of mesh.faces) {
      const triangle = face.map((i) => [...vertices[i], stress[i]]);
      for (const [i, value] of levels.entries()) {
        const part = band(triangle, value);
        if (!part.length) break;
        paths[i] += path(part, lens);
      }
    }
    for (const [i, d] of paths.entries())
      if (d) svg += `<path d="${d}" fill="${palette[i]}" stroke="${palette[i]}" stroke-width=".65"/>`;
  }
  if (net) {
    const lines = mesh.faces
      .map((face) =>
        path(
          face.map((i) => vertices[i]),
          lens,
        ),
      )
      .join("");
    svg += `<path d="${lines}" fill="none" stroke="#142c3d" stroke-width=".75" opacity=".28"/>`;
  }
  svg += `<path d="${outline}" fill="none" stroke="#ecf7e4" stroke-width="1.25" opacity=".9"/>`;
  return svg;
}

function freeRim(mesh, side, frame, lens) {
  const vertices = mesh.rim.map((i) => {
    const [x, y] = mesh.nodes[i];
    return [x + ((side === "A" ? 1 : -1) * frame.approach) / 2, y + (side === "A" ? 0 : frame.slide)];
  });
  const free = projectRing(vertices, lens, false);
  return `<path d="M${free.map(coord).join("L")}" fill="none" stroke="white" stroke-width="2" stroke-dasharray="6 4"/>`;
}

function arrow(x, y, angle) {
  return `<path transform="translate(${x} ${y}) rotate(${angle})" d="M-18 0h36m-9 -8 9 8 -9 8" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" style="filter:drop-shadow(0 1px 2px #0e223c)"/>`;
}

export function mapSvg(model, frame, options) {
  const { lens, marks, pressure } = options;
  let svg = "";
  for (const side of ["A", "B"]) svg += surface(model[side], frame[side], side, frame, options);
  if (options.reference && frame.force > 0)
    for (const side of ["A", "B"]) svg += freeRim(model[side], side, frame, lens);
  if (lens) {
    const l = project([-6, 0], true)[0],
      r = project([6, 0], true)[0];
    svg += `<path stroke="#fff" opacity=".55" stroke-dasharray="3 5" d="M${l} 34V470M${r} 34V470"/><path stroke="#bbd4df" d="M${l} 31H${r}M${l} 25v12M${r} 25v12"/><text x="380" y="21" font-size="16">12 m · ×400</text>`;
  }
  if (pressure)
    for (const p of frame.contacts) {
      const [x, y] = project([p.x, p.y], lens);
      svg += `<circle cx="${x}" cy="${y}" r="4.3" fill="#ffe266" stroke="#462f20" stroke-width="1.5"/>`;
    }
  for (const side of ["A", "B"]) {
    const sign = side === "A" ? -1 : 1;
    const [x, y] = project([sign * 3700, sign === 1 ? frame.slide : 0], lens);
    svg += `<text class="plate" x="${x}" y="${y + 8}">${side}</text>`;
    if (frame.normal) svg += arrow(x, y + 30, -sign * frame.normal > 0 ? 0 : 180);
    if (sign === 1 && frame.direction) svg += arrow(x + 40, y, -90 * frame.direction);
    if (marks) {
      // Auf beiden Seiten dieselbe Ausgangsadresse +1 km, auch wenn
      // sich die beiden Punkte später nicht mehr gegenüberliegen.
      const m = frame.marks[side];
      const [mx, my] = project([m.x, m.y], lens);
      svg += `<g transform="translate(${mx},${my})"><path d="M0 0h${sign * 43}" stroke="#0a2133" stroke-width="3"/><path d="M0 0h${sign * 43}" stroke="white" stroke-width="1.5"/><circle cx="${sign * 48}" cy="0" r="13" fill="#0b2333" stroke="white"/><text x="${sign * 48}" y="5" font-size="13" font-weight="700">${side}1</text><circle r="7" stroke="white" fill="none" stroke-width="2"/></g>`;
    }
  }
  return svg;
}
