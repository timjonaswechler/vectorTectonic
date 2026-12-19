import { Vector3 } from "three";
import { R } from "./contact.js";
import { greatArc } from "./sphere.js";

// Prüffiguren nahe dem Äquator. x und y sind hier Wegkoordinaten in km
// auf dem Äquator bzw. auf einem Meridian, keine flache Simulationskarte.
export function site(x, y = 0) {
  const lon = x / R,
    lat = y / R;
  return new Vector3(Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat));
}
export function disk(id, x, radius, speed, y = 0) {
  return { id, center: site(x, y), radius, omega: new Vector3(0, 0, speed / R) };
}

export function headland(divisions = 1) {
  function block(id, speed, coordinates) {
    const corners = coordinates.map(([x, y]) => site(x, y));
    const points = corners.flatMap((p, i) => {
      const arc = greatArc(p, corners[(i + 1) % corners.length]);
      return Array.from({ length: divisions }, (_, k) => arc.point(k / divisions));
    });
    return { id, points, omega: new Vector3(0, 0, speed / R) };
  }
  return [
    block("A", 20, [
      [-150, -60],
      [-65, -50],
      [-20, 0],
      [-65, 50],
      [-150, 60],
    ]),
    block("B", -10, [
      [25, -80],
      [140, -70],
      [140, 75],
      [25, 80],
    ]),
  ];
}
