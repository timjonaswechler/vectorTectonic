import { DEG, EPS } from './motion.js'

export const colors = {
  open: '#51e4cb',
  close: '#ff886e',
  slide: '#f4c664',
  still: '#9cb0c4',
  white: '#f6fbff',
}

export function number(value, decimals = 2) {
  const clean = Math.abs(value) < 0.5 * 10 ** -decimals ? 0 : value
  return clean.toFixed(decimals).replace('.', ',').replace('-', '−')
}

export function bearing(angle) {
  return (((angle / DEG) % 360) + 360) % 360
}

export function siteName(angle) {
  const names = ['Ost', 'Nordost', 'Nord', 'Nordwest', 'West', 'Südwest', 'Süd', 'Südost']
  const degrees = bearing(angle)
  const i = Math.round(degrees / 45)
  return Math.abs(degrees - 45 * i) < 1e-6 ? names[i % 8] : 'Rand bei ' + number(degrees, 1) + '°'
}

export function sense({ across, along }) {
  if (Math.abs(across) > EPS)
    return across > 0
      ? { label: 'Öffnung', color: colors.open }
      : { label: 'Annäherung', color: colors.close }
  if (Math.abs(along) > EPS) return { label: 'Gleiten', color: colors.slide }
  return { label: 'Ruhe', color: colors.still }
}

export function occupancy({ count }) {
  if (count === 0) return { label: 'Lücke', color: colors.open }
  if (count === 2) return { label: 'Überdeckung', color: colors.close }
  return { label: 'Bündig', color: colors.still }
}
