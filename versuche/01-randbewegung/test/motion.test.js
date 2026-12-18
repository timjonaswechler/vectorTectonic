import test from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import {
  DEG,
  RADIUS,
  GLOBE_AREA,
  CAP,
  setup,
  circlePoint,
  resolveMotion,
  measure,
  advect,
  coverage,
  distance,
  latLon,
  angleAt,
  triangleArea,
  capArea,
  passiveMotion,
  coastline,
  margin,
  marker,
} from '../src/motion.js'
import { checkSetup, checkRims, placements } from '../src/checks.js'

function near(actual, expected, tolerance = 1e-8) {
  assert.ok(Math.abs(actual - expected) < tolerance, actual + ' != ' + expected)
}

test('A2 – Richtung, Geschwindigkeit, Pol und Datumsgrenze', () => {
  const { north, center, b } = setup(20)
  near(distance(center, advect(center, b, 1)), 20)
  near(distance(north, advect(north, b, 1)), 0)
  const start = center.clone().applyAxisAngle(north, 175 * DEG)
  const end = advect(start, b, (10 * DEG * RADIUS) / 20)
  near(latLon(end).lon, -175)
  assert.equal(latLon(north).lon, null)
  near(distance(advect(end, b, -5), advect(end, b, 0)), 100)
})

test('A2 – markiertes Dreieck bleibt auch um eine schräge Achse starr', () => {
  const { east, north, center } = setup()
  const omega = new Vector3(20, -40, 4)
  const vertices = [east, north, center].map((p) => advect(p, omega, 213))
  near(triangleArea(...vertices), GLOBE_AREA / 8, 1e-5)
  vertices.forEach((v, i) => near(distance(v, vertices[(i + 1) % 3]), (Math.PI * RADIUS) / 2))
  near(capArea(CAP), GLOBE_AREA / 4, 1e-6)
})

test('A3 – unabhängige Sollwerte am Kreis mit 60° Winkelradius', () => {
  for (const [deg, across, along] of [
    [0, 20, 0],
    [45, 14.14, -7.07],
    [90, 0, -10],
    [135, -14.14, -7.07],
    [180, -20, 0],
    [270, 0, 10],
    [315, 14.14, 7.07],
  ]) {
    const m = measure(setup(), deg * DEG)
    near(m.across, across, 0.01)
    near(m.along, along, 0.01)
    near(m.va.length() + m.ve.length(), 0)
    near(m.vb.length(), Math.hypot(m.across, m.along))
  }
})

test('A3 – Vorzeichen, Reihenfolge, Koordinatenwechsel und gemeinsame Bewegung', () => {
  const rotation = new Quaternion().setFromAxisAngle(new Vector3(1, -2, 3).normalize(), 1.8)
  const drift = new Vector3(7, 11, 4)
  for (let i = 0; i < 360; i += 3) {
    const angle = i * DEG
    const base = measure(setup(23), angle)
    const rotated = measure(setup(23, false, rotation), angle)
    const reverse = measure(setup(-23), angle)
    const rest = measure(setup(0), angle)
    const shift = setup(23)
    for (const spin of [shift.a, shift.b, shift.edge]) spin.add(drift)
    const shared = measure(shift, angle)
    near(rotated.across, base.across)
    near(rotated.along, base.along)
    near(shared.across, base.across)
    near(shared.along, base.along)
    near(shared.vb.clone().sub(shared.ve).distanceTo(base.vb), 0)
    near(reverse.across, -base.across)
    near(reverse.along, -base.along)
    near(rest.relative.length(), 0)
  }

  const frame = setup()
  const ring = Array.from({ length: 25 }, (_, i) => circlePoint(frame, i * 0.25))
  const query = (p) => measure(frame, angleAt(frame, p)).across
  const forward = ring.map(query)
  assert.deepEqual(ring.reverse().map(query).reverse(), forward)
})

test('B1 – beide Krustenarten derselben Platte bleiben relativ in Ruhe', () => {
  const frame = setup()
  const { point, normal } = measure(frame, 0.2)
  const omega = new Vector3(4, 8, -11)
  const m = resolveMotion(point, normal, omega, omega, omega)
  assert.ok(m.va.length() > 0)
  near(m.across, 0)
  near(m.along, 0)
  near(m.relative.length(), 0)
})

test('B1 – beide vorgegebenen Küsten liegen innerhalb des passiven Rands', () => {
  const frame = setup(-40)
  frame.a.set(6, 7, 9)
  for (let i = 0; i < 360; i++) {
    const theta = i * DEG
    const atMargin = passiveMotion(frame, theta)
    assert.ok(0 < coastline(theta, true) && coastline(theta, true) < coastline(theta, false))
    assert.ok(coastline(theta, false) < margin(theta) && margin(theta) < CAP)
    near(atMargin.relative.length(), 0)
    near(atMargin.va.distanceTo(atMargin.ve), 0)
    near(atMargin.normal.dot(atMargin.point), 0)
  }
})

test('A2 – das mitbewegte Dreieck bleibt starr und die Marke gehört weiter zu B', () => {
  for (const central of [true, false]) {
    const frame = setup(-20, central)
    const start = marker(frame, 0)
    const moved = marker(frame, 1)
    near(moved.path, central ? 19.02 : 13.24, 0.005)
    near(moved.path, 2 * marker(frame, 0.5).path)
    for (const time of [0.5, 1, 60]) {
      const { point, vertices } = marker(frame, time)
      const { b } = coverage(frame, time)
      near(triangleArea(...start.vertices), triangleArea(...vertices), 1e-6)
      for (let i = 0; i < 3; i++) {
        near(distance(start.vertices[i], start.point), distance(vertices[i], point))
        assert.ok(vertices[i].angleTo(b) > CAP)
      }
      assert.ok(point.angleTo(b) > CAP)
    }
  }
})

test('A3 – Bewegung quer zur Grenze stimmt mit geodätischer Distanzänderung überein', () => {
  for (const speed of [20, -33, 0, 8]) {
    const frame = setup(speed)
    for (let i = 0; i < 360; i += 7) {
      const m = measure(frame, i * DEG)
      const d = (t) => distance(frame.center, advect(m.point, frame.b, t))
      near(m.across, (d(0.01) - d(-0.01)) / 0.02, 1e-6)
    }
  }
})

test('G4 – Lücke und Überdeckung sind auch bei richtiger Fläche erkennbar', () => {
  for (const speed of [20, -20, 39]) {
    const frame = setup(speed)
    for (const time of [0.1, 0.5, 1]) {
      const { east, west, totalArea, owners } = coverage(frame, time)
      near(totalArea, GLOBE_AREA, 1e-6)
      const width = Math.abs(speed * time)
      for (const [side, cut] of [
        [1, east],
        [-1, west],
      ]) {
        const sample = (km) => circlePoint(frame, side > 0 ? 0 : Math.PI, CAP + km / RADIUS)
        const sign = Math.sign(speed * side)
        near(cut.width, width)
        assert.equal(cut.count, 1 - sign)
        assert.equal(owners(sample((sign * width) / 4)), 1 - sign)
        assert.equal(owners(sample(-sign * 0.1)), 1)
        assert.equal(owners(sample(sign * (width + 0.1))), 1)
      }
    }
  }
})

test('G4 – beide Seiten beider Umrisse auch an Pol und Datumsgrenze', () => {
  for (const [, rotation] of placements) {
    for (const speed of [-40, -1, 0, 1, 20, 40]) {
      const frame = setup(speed, false, rotation)
      assert.equal(checkRims(frame, speed), true)
      assert.equal(checkRims(setup(speed, true, rotation), 0), true)
      // The reference expectation must detect a wrong rotation even though
      // the surface areas still add up to the whole sphere.
      if (speed) assert.equal(checkRims(frame, -speed), false)
    }
  }
})

test('Drehung um die Kappenmitte erzeugt überall reines Gleiten', () => {
  const frame = setup(20, true)
  for (let i = 0; i < 360; i += 10) {
    const m = measure(frame, i * DEG)
    near(m.across, 0)
    near(m.along, 17.320508, 1e-5)
  }
  for (const result of [coverage(frame, 1), coverage(setup(), 0), coverage(setup(0), 1)]) {
    near(result.east.width + result.west.width, 0)
    assert.equal(result.east.count, 1)
    assert.equal(result.west.count, 1)
  }
})

test('Prüffeld für Äquator, 180° und Pol mit allen 162 Reglereinstellungen', () => {
  for (let speed = -40; speed <= 40; speed++) {
    for (const central of [true, false]) {
      assert.equal(checkSetup(speed, central).ok, true, `Tempo ${speed}, Achse durch A ${central}`)
    }
  }
})
