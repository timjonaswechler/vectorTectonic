import { lerp, point, R } from './sphere.js'

// Equal-area coordinates in the material frame. dx dy is spherical area.
// The whole specimen rotates east. Each marker keeps its original y.
export const EXTENT = 800, SPLIT = 280
export const centre = y => 95 * Math.sin(y / 285) - 0.26 * y
export const beltPoint = (x, y, time) => point((x + 8*time) / R, Math.asin(y / R))

// Add the event to a profile *after* sampling, retaining the mixed estimate
// at the cut. This is the deliberately naive control.
function cut(samples) {
  const i = samples.findIndex(s => s.y >= SPLIT)
  const a = samples[i-1], b = samples[i]
  const seam = { y: SPLIT, w: lerp(a.w, b.w, (SPLIT - a.y)/(b.y - a.y)) }
  const lower = [...samples.slice(0,i), seam]
  const upper = [seam, ...samples.slice(b.y === SPLIT ? i+1 : i)]
  return { lower, upper }
}

function integrate(profile, width) {
  let total = 0
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i-1], b = profile[i]
    // Piecewise linear for the control. Simpson for resolved quadratics.
    const mean = width ? (a.w + 4*width((a.y+b.y)/2) + b.w)/6 : (a.w+b.w)/2
    total += (b.y-a.y) * mean
  }
  return total
}

function resolved(from, to, markers, duration, inactive) {
  const amplitude = 4 * duration, loss = 2 * inactive
  const width = y => Math.max(0, amplitude * (1-(y/EXTENT)**2) - loss)
  const root = amplitude > loss ? EXTENT * Math.sqrt(1 - loss/amplitude) : 0
  // One-sided limits at the event and roots of the width are geometric
  // vertices, independent of the arbitrary phase of the observation grid.
  const bounds = [...new Set([from, -root, root, to])]
    .filter(y => y >= from && y <= to).sort((a,b) => a-b)
  const breaks = [...new Set([...bounds,...markers.filter(y => y > from && y < to)])].sort((a,b) => a-b)
  const profile = breaks.map(y => ({ y, w:width(y) }))
  const area = integrate(profile, width)
  // The drawing follows the physical limits, never the measuring grid.
  const curve = []
  for (let i = 1; i < bounds.length; i++) {
    const a = bounds[i-1], b = bounds[i], n = Math.ceil((b-a)/10)
    for (let j = 0; j < n; j++) {
      const y = lerp(a,b,j/n)
      curve.push({ y, w: width(y) })
    }
  }
  curve.push(profile.at(-1))
  return { area, curve, width, bounds }
}

// On each interval the sampled width is linear and the reference is either
// quadratic or zero. Split at every crossing before assigning a sign to the
// area. Otherwise overestimates and omissions can cancel within one cell.
function crossings(diff) {
  const c = diff(0), end = diff(1)
  const a = 2*(end+c-2*diff(0.5)), b = end-c-a
  if (Math.abs(a)<1e-10) return Math.abs(b)<1e-10 ? [] : [-c/b]
  const discriminant = b*b-4*a*c
  if (discriminant<=0) return []
  const root = Math.sqrt(discriminant)
  return [(-b-root)/(2*a),(-b+root)/(2*a)]
}

function compare(reference, measured) {
  const result = {extra:0, missed:0, pieces:[]}
  for (let i=1; i<measured.length; i++) {
    const a=measured[i-1], b=measured[i]
    const estimate=y=>lerp(a.w,b.w,(y-a.y)/(b.y-a.y))
    const breaks=[a.y,...reference.bounds.filter(y=>y>a.y && y<b.y),b.y]
    for (let j=1; j<breaks.length; j++) {
      const start=breaks[j-1], end=breaks[j]
      const delta=y=>estimate(y)-reference.width(y)
      const roots=crossings(t=>delta(lerp(start,end,t)))
      const cuts=[start,...roots.filter(t=>t>0 && t<1).map(t=>lerp(start,end,t)),end]
      for (let k=1; k<cuts.length; k++) {
        const x=cuts[k-1], y=cuts[k]
        const signed=(y-x)*(delta(x)+4*delta((x+y)/2)+delta(y))/6
        if (Math.abs(signed)<1e-9) continue
        const kind=signed>0?'extra':'missed'
        result[kind]+=Math.abs(signed)
        const rows=[]
        const n=Math.max(2,Math.ceil((y-x)/10))
        for (let t=0; t<=n; t++) {
          const v=lerp(x,y,t/n), real=reference.width(v), coarse=Math.max(0,estimate(v))
          rows.push({y:v, inner:Math.min(real,coarse), outer:Math.max(real,coarse)})
        }
        const last=result.pieces.at(-1)
        if (last?.kind===kind && last.rows.at(-1).y===x) last.rows.push(...rows.slice(1))
        else result.pieces.push({kind,rows})
      }
    }
  }
  return result
}

export function belt({ time, end, spacing, phase }) {
  if (![time, end, spacing, phase].every(Number.isFinite) || spacing < 1 || spacing > 2*EXTENT ||
      time < 0 || end < 0 || phase < 0 || phase > 100) throw new RangeError('Ungültiges Messraster oder Alter.')
  const markers = [-EXTENT]
  for (let y = -EXTENT + spacing * (phase % 100)/100; y < EXTENT; y += spacing) {
    if (y > -EXTENT) markers.push(y)
  }
  markers.push(EXTENT)
  const lower = resolved(-EXTENT, SPLIT, markers, Math.min(time, end), Math.max(0, time-end))
  const upper = resolved(SPLIT, EXTENT, markers, time, 0)
  const samples = markers.map(y => ({ y, w: (y < SPLIT ? lower : upper).width(y) }))
  const coarse = cut(samples)
  const apparent = integrate(coarse.lower)
  const comparison=compare(lower,coarse.lower)
  return { lower, upper, samples, coarse, comparison, apparent, error: apparent - lower.area, inactive: time >= end }
}
