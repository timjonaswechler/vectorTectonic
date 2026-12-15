import { area, DEG, distance, point, R, rotate, samples } from './sphere.js'

// Four corners of one specimen, joined by shortest arcs on the sphere.
const corners = [[-29,-18], [-2,-14], [1,8], [-24,14]].map(([x,y]) => point(x*DEG, y*DEG))

function between(a, b, t) {
  return a.clone().lerp(b, t).normalize()
}

export function specimen(x, y) {
  return between(between(corners[0], corners[1], x), between(corners[3], corners[2], x), y)
}

export function rigid({ lon, lat, speed, time }) {
  const pole = point(lon * DEG, lat * DEG)
  const angle = speed * time / R // 1 mm/year = 1 km/Myr
  const turn = (p, t = 1) => rotate(p, pole, angle * t)
  const moved = corners.map(p => turn(p))
  const original = Math.abs(area(corners))
  const current = Math.abs(area(moved))
  let drift = 0
  for (let i = 0; i < corners.length; i++) {
    for (let j = 0; j < i; j++) {
      drift = Math.max(drift, Math.abs(distance(corners[i], corners[j]) - distance(moved[i], moved[j])))
    }
  }
  const station = specimen(0.65, 0.6)
  return {
    original, current, drift, pole, angle, moved,
    material: (x, y) => turn(specimen(x, y)),
    track: samples(80, t => turn(station, t)),
    speedHere: Math.abs(speed) * pole.clone().cross(station).length()
  }
}
