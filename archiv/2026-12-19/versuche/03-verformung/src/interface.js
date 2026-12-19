// Unilateral frictionless contact between two x-monotone piecewise linear
// faces. Internal units: metres and MN. Positive force opens a negative gap.
const GAP_TOL = 1e-8

// Test both sets of vertices. Between consecutive knots of the combined
// partition the gap is linear, so its minimum occurs at one of these sites.
export function constraints(faces) {
  const rows = []
  for (let side = 0; side < 2; side++) {
    const source = faces[side],
      target = faces[1 - side]
    let j = 0
    for (let i = 0; i < source.length; i++) {
      const p = source[i]
      if (p.x < target[0].x - 1e-9 || p.x > target.at(-1).x + 1e-9) continue
      while (j + 2 < target.length && p.x > target[j + 1].x) j++
      const a = target[j],
        b = target[j + 1]
      const w = b.x - a.x
      if (!(w > 0)) throw Error('Die Kontaktfront ist umgeklappt.')
      const t = Math.max(0, Math.min(1, (p.x - a.x) / w))
      if (side === 1 && Math.min(t, 1 - t) * w < 1e-9) continue
      const gap = (side === 0 ? 1 : -1) * ((1 - t) * a.z + t * b.z - p.z)
      const coefficients = [[], []]
      let free = 0
      function add(s, n, weight) {
        if (!weight) return
        const v = weight * (s === 0 ? -1 : 1)
        const node = faces[s][n]
        // Small sliding: use the undeformed straight face of B for the
        // reference normal. No tangential degree of freedom is tied.
        free += v * node.z0
        coefficients[s].push(2 * n + 1, v)
      }
      add(side, i, 1)
      add(1 - side, j, 1 - t)
      add(1 - side, j + 1, t)
      rows.push({ x: p.x, z: p.z, side, i, gap, free, coefficients })
    }
  }
  return rows
}

function dot(row, vector) {
  let sum = 0
  for (let i = 0; i < row.length; i += 2) sum += vector[row[i]] * row[i + 1]
  return sum
}

// The matrix maps compressive reactions to increases in gap. Generate one
// column only when a constraint enters the active set.
function responseColumn(k, rows, bodies, stiffness) {
  const result = new Float64Array(rows.length)
  for (let s = 0; s < 2; s++) {
    const load = rows[k].coefficients[s]
    for (let i = 0; i < load.length; i += 2) {
      const compliance = bodies[s].response(load[i])
      const scale = load[i + 1] / stiffness[s]
      for (let j = 0; j < rows.length; j++) result[j] += scale * dot(rows[j].coefficients[s], compliance)
    }
  }
  return result
}

// Solve for equality at the currently active sites. The tiny diagonal
// regularization only resolves coincident constraints. Check the actual
// gaps and forces after the solve, not the regularized equations.
function activeForces(active, columns, rows) {
  const n = active.length
  const L = new Float64Array(n * n)
  const p = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const k = active[i]
    let b = -rows[k].free
    for (let j = 0; j <= i; j++) {
      let m = columns[k][active[j]]
      if (i === j) m *= 1 + 1e-13
      for (let a = 0; a < j; a++) m -= L[i * n + a] * L[j * n + a]
      if (i === j) {
        if (!(m > 0)) throw Error('Abhängige Kontaktbedingungen')
        L[i * n + j] = Math.sqrt(m)
        p[i] = b / L[i * n + i]
      } else {
        const val = m / L[j * n + j]
        L[i * n + j] = val
        b -= val * p[j]
      }
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    for (let j = i + 1; j < n; j++) p[i] -= p[j] * L[j * n + i]
    p[i] /= L[i * n + i]
  }
  return p
}

// Minimize elastic energy in the dual variables subject to p >= 0.
// Add the most violated gap. If a candidate needs tension, take only the
// step to the first zero reaction and release that site before retrying.
function solveContact(rows, bodies, stiffness) {
  const columns = []
  const p = new Float64Array(rows.length)
  const active = []
  for (let count = 0; count <= 4 * rows.length + 4; count++) {
    let worst = -GAP_TOL,
      next = -1
    for (let j = 0; j < rows.length; j++) {
      if (p[j] > 0) continue
      let g = rows[j].free
      for (const i of active) g += columns[i][j] * p[i]
      if (g < worst) {
        worst = g
        next = j
      }
    }
    if (next === -1) return active.map((i) => ({ ...rows[i], force: p[i] }))
    active.push(next)
    columns[next] ??= responseColumn(next, rows, bodies, stiffness)
    while (active.length) {
      const trial = activeForces(active, columns, rows)
      let alpha = 1,
        remove = -1
      for (let j = 0; j < active.length; j++) {
        if (trial[j] > 0) continue
        const v = p[active[j]]
        const a = v > 0 ? v / (v - trial[j]) : 0
        if (a <= alpha) {
          alpha = a
          remove = j
        }
      }
      for (let j = 0; j < active.length; j++) {
        const i = active[j]
        p[i] += alpha * (trial[j] - p[i])
      }
      if (remove < 0) break
      p[active[remove]] = 0
      active.splice(remove, 1)
    }
  }
  throw Error('Aktive Kontaktstellen nicht bestimmbar')
}

function loadsFor(body, hits, side) {
  const loads = new Float64Array(2 * (body.nx + 1))
  for (const hit of hits) {
    const row = hit.coefficients[side]
    for (let j = 0; j < row.length; j += 2) loads[row[j]] += hit.force * row[j + 1]
  }
  return loads
}

// Rigid motion of the driven edge is separated from the elastic displacement.
// The surface may slide tangentially. Rebuild projections on the moved
// opposite segments until both equilibrium and the gap are compatible.
export function solveInterface(bodies, stiffness, travel, glide = 0) {
  const faces = bodies.map((body) =>
    Array.from({ length: body.nx + 1 }, (_, i) => {
      const node = body.nodes[body.index(i, 0)]
      const x0 = node.x - (body.side * glide) / 2,
        z0 = node.z - (body.side * travel) / 2
      return { x: x0, z: z0, x0, z0 }
    }),
  )
  for (let iteration = 1; iteration <= 20; iteration++) {
    const rows = constraints(faces)
    const hits = solveContact(rows, bodies, stiffness)
    const sides = bodies.map((body, s) => {
      const loads = loadsFor(body, hits, s)
      const u = body.displace(loads, stiffness[s])
      faces[s].forEach((p, i) => {
        const k = body.front(2 * i)
        const x = p.x0 + u[k],
          z = p.z0 + u[k + 1]
        p.x = x
        p.z = z
      })
      return { body, loads, u, face: faces[s], stiffness: stiffness[s] }
    })
    // Check geometry and complementarity rather than the identity of
    // an edge: two equivalent projections can meet at the same vertex.
    const updated = constraints(faces).sort((a, b) => a.x - b.x)
    if (!updated.length) throw Error('Die beiden Proben liegen nicht mehr gegenüber.')
    const gap = Math.min(...updated.map((r) => r.gap))
    let residual = Math.max(0, -gap)
    for (const hit of hits) {
      const source = faces[hit.side][hit.i]
      hit.x = Math.min(updated.at(-1).x, Math.max(updated[0].x, source.x))
      const row = updated.reduce((best, r) => (Math.abs(r.x - hit.x) < Math.abs(best.x - hit.x) ? r : best))
      hit.z = row.z
      hit.gap = row.gap
      residual = Math.max(residual, Math.abs(row.gap))
    }
    if (residual < 1e-7) {
      return { sides, hits, gap, residual, iteration, travel, glide }
    }
  }
  throw Error('Der Kontakt ist nicht konvergiert.')
}
