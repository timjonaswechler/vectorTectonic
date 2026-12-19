import { frame, placements, disk, promontory, pairs } from './geometry.js'

export const presets = {
  head: { name: 'Frontal', offset: 0 },
  graze: { name: 'Streifen', offset: 10 },
  miss: { name: 'Vorbei', offset: 12 },
  triple: { name: 'Doppelt', offset: 0 },
  nose: { name: 'Vorsprung', offset: 0 },
  large: { name: 'Groß', offset: 0 },
}

export function settings(preset = 'head') {
  return {
    preset,
    a: 20,
    b: preset === 'large' ? -10 : -20,
    offset: presets[preset].offset,
    location: 'equator',
    samples: 192,
    shift: 0.5,
  }
}

export function createScene(config = settings()) {
  const { preset, location, a, b, offset, samples, shift } = config
  const placement = placements[location]
  const f = frame(placement)
  const triple = preset === 'triple'
  const large = preset === 'large'
  const half = large ? 137.5 : triple ? 20 : 10
  const radius = large ? 100 : 5
  const left = disk(f, 'A', -half, -offset / 2, radius, a)
  const right = disk(f, triple ? 'C' : 'B', half, offset / 2, radius, b)
  const bodies = [preset === 'nose' ? promontory(left, samples, shift) : left]
  if (triple) bodies.push(disk(f, 'B', 0, 0, radius, 0))
  bodies.push(right)
  return { frame: f, bodies, pairs: pairs(bodies), duration: large ? 3 : 1 }
}
