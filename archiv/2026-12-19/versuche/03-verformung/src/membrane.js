import { DEPTH, THICKNESS, MODULUS } from './setup.js'

// Symmetric band storage. A column of nodes runs from the contact to the
// driven edge. Hence the half-bandwidth depends only on the depth resolution.
function stiffnessMatrix(size, width, held) {
  const stride = width + 1
  const factor = new Float64Array(size * stride)
  function add(i, j, v) {
    if (i < j || held[i] || held[j]) return
    factor[i * stride + i - j] += v
  }
  function decompose() {
    for (let i = 0; i < size; i++) {
      const row = i * stride
      if (held[i]) {
        factor[row] = 1
        continue
      }
      const start = Math.max(0, i - width)
      for (let j = start; j <= i; j++) {
        const a = row + i,
          b = j * stride + j
        let v = factor[a - j]
        for (let k = start; k < j; k++) v -= factor[a - k] * factor[b - k]
        if (i === j) {
          if (!(v > 0)) throw Error('Die elastische Probe ist nicht ausreichend gelagert.')
          factor[row] = Math.sqrt(v)
        } else factor[a - j] = v / factor[j * stride]
      }
    }
  }
  function solve(rhs) {
    const u = new Float64Array(size)
    for (let i = 0; i < size; i++) {
      const row = i * stride
      let v = held[i] ? 0 : rhs[i]
      for (let j = 1; j <= Math.min(width, i); j++) v -= factor[row + j] * u[i - j]
      u[i] = v / factor[row]
    }
    for (let i = size - 1; i >= 0; i--) {
      const row = i * stride
      let v = u[i]
      for (let j = 1; j <= Math.min(width, size - i - 1); j++) v -= factor[row + j * stride + j] * u[i + j]
      u[i] = v / factor[row]
    }
    return u
  }
  return { add, decompose, solve }
}

// Small-strain plane stress with the incompressible limiting value nu=1/2.
// The reduced 2D matrix stays finite. Thickness is recovered from conserved
// volume, never from a prescribed uplift or spatial attenuation.
const poisson = 0.5
function addTriangle(nodes, ids, material, matrix) {
  const [a, b, c] = ids.map((i) => nodes[i])
  const twice = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z)
  const area = Math.abs(twice) / 2
  if (!(area > 0)) throw Error('Ungültiges Dreieck')
  const x = (a.x + b.x + c.x) / 3
  const depth = Math.abs(a.z + b.z + c.z) / 3
  let relative = 1
  if (material !== 'homogeneous' && Math.abs(x) < 3000) {
    if (depth >= 750 && depth < 1500) relative = 5
    else if (material === 'belt' && depth >= 1500 && depth < 2000) relative = 0.2
  }
  const axial = ((MODULUS * relative) / (1 - poisson ** 2)) * THICKNESS * area
  const shear = (axial * (1 - poisson)) / 2
  const dx = [b.z - c.z, c.z - a.z, a.z - b.z].map((v) => v / twice)
  const dz = [c.x - b.x, a.x - c.x, b.x - a.x].map((v) => v / twice)
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const a = 2 * ids[i],
        b = 2 * ids[j]
      matrix.add(a, b, axial * dx[i] * dx[j] + shear * dz[i] * dz[j])
      matrix.add(a + 1, b + 1, axial * dz[i] * dz[j] + shear * dx[i] * dx[j])
      matrix.add(a, b + 1, axial * poisson * dx[i] * dz[j] + shear * dz[i] * dx[j])
      matrix.add(a + 1, b, axial * poisson * dz[i] * dx[j] + shear * dx[i] * dz[j])
    }
  return { ids, area, relative, dx, dz }
}

export function buildBody(xs, face, side, material = 'homogeneous') {
  const nx = xs.length - 1
  const nz = (3 * nx) / 8
  if (!Number.isInteger(nz)) throw Error('Die Netzbreite muss durch acht teilbar sein.')
  const nodes = [],
    triangles = []
  const index = (i, j) => i * (nz + 1) + j
  const size = 2 * (nx + 1) * (nz + 1)
  const held = new Uint8Array(size)
  for (let i = 0; i <= nx; i++) {
    for (let j = 0; j <= nz; j++) {
      const t = j / nz
      nodes.push({ x: xs[i], z: face[i] * (1 - t) + side * DEPTH * t })
    }
    // Back edge moves with the imposed plate velocity. The elastic solution
    // is measured relative to that rigid motion. Leave lateral strain free
    // except for one reference node to remove the rigid translation.
    held[2 * index(i, nz) + 1] = 1
  }
  held[2 * index(nx / 2, nz)] = 1
  const matrix = stiffnessMatrix(size, 2 * (nz + 2) + 1, held)
  function triangle(...ids) {
    triangles.push(addTriangle(nodes, ids, material, matrix))
  }
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const p = index(i, j),
        q = index(i + 1, j)
      if ((i + j) % 2 === 0) {
        triangle(p, q, q + 1)
        triangle(p, q + 1, p + 1)
      } else {
        triangle(p, q, p + 1)
        triangle(p + 1, q, q + 1)
      }
    }
  matrix.decompose()
  const front = (i) => 2 * index(i >> 1, 0) + (i & 1)
  const influence = new Map()
  // Cache only face responses to unit nodal forces which have been needed.
  // Never form a dense inverse of the full stiffness matrix.
  function response(i) {
    if (!influence.has(i)) {
      const rhs = new Float64Array(size)
      rhs[front(i)] = 1
      const u = matrix.solve(rhs)
      influence.set(
        i,
        Float64Array.from({ length: 2 * (nx + 1) }, (_, k) => u[front(k)]),
      )
    }
    return influence.get(i)
  }
  function displace(loads, stiffness) {
    const rhs = new Float64Array(size)
    for (let i = 0; i < loads.length; i++) rhs[front(i)] = loads[i] / stiffness
    return matrix.solve(rhs)
  }
  return { nx, nz, nodes, triangles, side, index, front, response, displace }
}

// Independent force recovery from the strains, including reactions at all
// constrained nodes. Forces are MN when E is MPa and lengths are metres.
export function internalForces(body, u, stiffness) {
  const force = new Float64Array(u.length)
  for (const t of body.triangles) {
    const { ids, dx, dz } = t
    let xx = 0,
      zz = 0,
      gamma = 0
    for (let i = 0; i < 3; i++) {
      const k = 2 * ids[i]
      xx += dx[i] * u[k]
      zz += dz[i] * u[k + 1]
      gamma += dx[i] * u[k + 1] + dz[i] * u[k]
    }
    const coeff = ((MODULUS * stiffness * t.relative) / (1 - poisson ** 2)) * t.area * THICKNESS
    const sx = coeff * (xx + poisson * zz),
      sz = coeff * (zz + poisson * xx),
      shear = (coeff * (1 - poisson) * gamma) / 2
    for (let i = 0; i < 3; i++) {
      force[2 * ids[i]] += dx[i] * sx + dz[i] * shear
      force[2 * ids[i] + 1] += dz[i] * sz + dx[i] * shear
    }
  }
  return force
}
