import { latLon } from '../../gemeinsam/sphere.mjs'

export const id = (key) => document.getElementById(key)
export const text = (key, value) => {
  id(key).textContent = value
}
export const press = (key, active) => id(key).setAttribute('aria-pressed', String(active))
export const show = (key, on) => {
  id(key).hidden = !on
}
export const tone = {
  left: '#5ee8cf',
  right: '#ffbf78',
  middle: '#c9b4ff',
  contact: '#fff2a3',
  white: '#edf7ff',
}

export function number(value, precision = 2) {
  if (!Number.isFinite(value)) return '–'
  const clean = Math.abs(value) < 0.5 * 10 ** -precision ? 0 : value
  const [whole, fraction] = clean.toFixed(precision).split('.')
  return whole.replace('-', '−').replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (fraction ? ',' + fraction : '')
}
export const years = (time) => number(time * 1e6, 0)
export const length = (km) =>
  Math.abs(km) > 0.0000001 && Math.abs(km) < 1 ? number(km * 1000, 1) + ' m' : number(km) + ' km'
export const pairName = (hit) => hit.material.map((m) => m.id).join(' · ')
export function coordinates(point) {
  const { lat, lon } = latLon(point)
  const angle = (v, pos, neg) =>
    number(Math.abs(v), 5) + '°' + (Math.abs(v) < 0.000005 ? '' : ' ' + (v > 0 ? pos : neg))
  if (lon === null) return lat > 0 ? 'Nordpol' : 'Südpol'
  return angle(lat, 'N', 'S') + ' / ' + (180 - Math.abs(lon) < 0.000005 ? '180°' : angle(lon, 'O', 'W'))
}
export const kindName = {
  approach: 'Erste Berührung',
  graze: 'Streifkontakt',
  rest: 'Berührung in Ruhe',
  separating: 'Trennung',
}

export function pictogram(key) {
  const disk = (x, y, r, color) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" fill-opacity=".12" stroke="${color}"/>`
  const left =
    key === 'nose'
      ? `<path d="M3 10 Q1 2 9 4 L12 7 17 10 11 13 Q3 19 3 10Z" fill="#5ee8cf1f" stroke="${tone.left}"/>`
      : disk(
          key === 'triple' ? 5 : 8,
          key === 'graze' ? 14 : key === 'miss' ? 15 : 10,
          key === 'triple' ? 3.5 : key === 'large' ? 7 : 5,
          tone.left,
        )
  const middle = key === 'triple' ? disk(15, 10, 3.5, tone.middle) : ''
  const right = disk(
    key === 'triple' ? 25 : 22,
    key === 'graze' ? 6 : key === 'miss' ? 5 : 10,
    key === 'triple' ? 3.5 : key === 'large' ? 7 : 5,
    tone.right,
  )
  return `<svg viewBox="0 0 30 20" aria-hidden="true">${left + middle + right}</svg>`
}
