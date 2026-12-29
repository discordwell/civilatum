// What Gamblor hides behind, drawn: his sunglasses, his back and the hands behind it, his sweat.
import { INK, body, dot } from '../../bigwinFace'
import { hash } from '../../bigwinCoins'
import type { Shop, Way, Wear } from '../wear'

const TAU = Math.PI * 2
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
type C = CanvasRenderingContext2D

function lens(c: C, s: number): void {
  c.beginPath()
  c.moveTo(s * 0.07, -0.42)
  c.lineTo(s * 0.66, -0.47)
  c.quadraticCurveTo(s * 0.72, -0.2, s * 0.56, 0.02)
  c.quadraticCurveTo(s * 0.36, 0.12, s * 0.17, -0.02)
  c.quadraticCurveTo(s * 0.06, -0.16, s * 0.07, -0.42)
  c.closePath()
}

function shades(c: C, { on, glint, flash }: { on: number; glint: Way; flash: number }): void {
  // They fall, and sit after a bounce.
  const land = on < 0.7 ? (on / 0.7) ** 2 : 1 - 0.1 * Math.sin(((on - 0.7) / 0.3) * Math.PI)
  c.save()
  c.translate(0, -1.5 * (1 - land))
  c.rotate(0.05 - 0.25 * (1 - land))
  c.strokeStyle = INK
  c.lineWidth = 0.09
  for (const s of [-1, 1]) {
    c.beginPath()
    c.moveTo(s * 0.62, -0.42)
    c.lineTo(s * 0.92, -0.36)
    c.stroke()
  }
  c.lineWidth = 0.1
  c.beginPath()
  c.moveTo(-0.16, -0.38)
  c.quadraticCurveTo(0, -0.46, 0.16, -0.38)
  c.stroke()
  for (const s of [-1, 1] as const) {
    const lit = glint === s ? flash : 0
    c.save()
    lens(c, s)
    const glass = c.createLinearGradient(0, -0.47, 0, 0.12)
    glass.addColorStop(0, '#1b0b2e')
    glass.addColorStop(0.65, '#2d1049')
    glass.addColorStop(1, '#7a2f86')
    c.fillStyle = glass
    c.fill()
    c.save()
    c.clip()
    if (lit > 0) {
      c.fillStyle = `rgba(255, 255, 255, ${0.9 * lit})`
      const x = s * 0.36 - 0.5 + 0.55 * lit
      c.beginPath()
      c.moveTo(x, -0.6)
      c.lineTo(x + 0.2, -0.6)
      c.lineTo(x - 0.02, 0.2)
      c.lineTo(x - 0.22, 0.2)
      c.fill()
      c.beginPath()
      c.moveTo(x + 0.28, -0.6)
      c.lineTo(x + 0.35, -0.6)
      c.lineTo(x + 0.13, 0.2)
      c.lineTo(x + 0.06, 0.2)
      c.fill()
    }
    c.restore()
    lens(c, s)
    c.strokeStyle = '#120318'
    c.lineWidth = 0.075
    c.stroke()
    c.restore()
    if (lit > 0) star(c, s * 0.56, -0.36, 0.52 * lit)
  }
  c.restore()
}

function star(c: C, x: number, y: number, r: number): void {
  c.save()
  c.translate(x, y)
  c.rotate(0.2)
  const glow = c.createRadialGradient(0, 0, 0, 0, 0, r * 0.9)
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)')
  glow.addColorStop(0.3, 'rgba(190, 240, 255, 0.45)')
  glow.addColorStop(1, 'rgba(150, 220, 255, 0)')
  c.fillStyle = glow
  dot(c, 0, 0, r * 0.9)
  c.fill()
  c.fillStyle = '#ffffff'
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU
    const k = i % 2 ? r * 0.12 : r
    c.lineTo(Math.cos(a) * k, Math.sin(a) * k)
  }
  c.fill()
  c.restore()
}

/** A white glove with a pink cuff. Its middle is at 0, 0, and it points to +x. */
function glove(c: C, k: { point: number; crossed: boolean; wiggle: number }): void {
  c.strokeStyle = INK
  c.lineWidth = 0.055
  c.fillStyle = '#ff6bc8'
  c.beginPath()
  c.roundRect(-0.37, -0.17, 0.16, 0.34, 0.06)
  c.fill()
  c.stroke()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.roundRect(-0.24, -0.21, 0.42, 0.42, 0.17)
  c.fill()
  c.stroke()
  const finger = (x: number, y: number, long: number, a: number, wide = 0.15) => {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    c.beginPath()
    c.roundRect(-0.05, -wide / 2, long + 0.05, wide, wide / 2)
    c.fill()
    c.stroke()
    c.restore()
  }
  if (k.point > 0.05) {
    const long = 0.5 * k.point
    if (k.crossed) {
      finger(0.12, 0.05, long, -0.3, 0.16)
      finger(0.12, -0.12, long * 1.02, 0.26, 0.16)
    } else finger(0.12, -0.11, long, 0, 0.17)
    for (let i = 0; i < 2; i++) finger(0.06, 0.03 + i * 0.11, 0.13, 0)
  } else for (let i = 0; i < 4; i++) finger(0.08, -0.15 + i * 0.1, 0.14 + 0.02 * Math.sin(k.wiggle + i * 1.3), 0, 0.11)
  // The thumb, along the top.
  finger(-0.06, -0.2, 0.17, -0.5, 0.12)
}

function back(c: C, { point, out, crossed, t }: { point: Way; out: number; crossed: boolean; t: number }): void {
  body(c, 0, false)
  // Three hairs, combed with care.
  c.strokeStyle = INK
  c.lineWidth = 0.045
  for (const [x, bend] of [[-0.1, -0.34], [0, -0.3], [0.1, -0.24]] as const) {
    c.beginPath()
    c.moveTo(x, -0.98)
    c.bezierCurveTo(x + 0.05, -1.22, x + bend - 0.1, -1.2, x + bend, -0.86 + Math.sin(t * 2 + x * 9) * 0.02)
    c.stroke()
  }
  // The price is still on him.
  c.save()
  c.translate(0.34, -0.42)
  c.rotate(0.22 + Math.sin(t * 1.7) * 0.04)
  c.fillStyle = '#fff7d1'
  c.strokeStyle = INK
  c.lineWidth = 0.04
  c.beginPath()
  c.roundRect(-0.24, -0.15, 0.48, 0.3, 0.05)
  c.fill()
  c.stroke()
  c.fillStyle = '#c2185b'
  c.font = '900 0.2px "Archivo Variable", system-ui, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('$4.99', 0, 0.015)
  c.restore()
  for (const s of [-1, 1] as const) {
    const k = point === s ? clamp(out) : 0
    const fidget = Math.sin(t * 3.1 + s) * 0.02 * (1 - k)
    c.save()
    c.translate(s * (0.17 + 0.5 * k), 0.5 + 0.05 * s * (1 - k) + fidget - 0.06 * k)
    c.scale(k > 0.02 ? s : -s, 1)
    c.rotate(k > 0.02 ? -0.12 * k : 0.12)
    c.scale(0.95 + 0.15 * k, 0.95 + 0.15 * k)
    glove(c, { point: k, crossed, wiggle: t * 5 })
    c.restore()
  }
}

function sweat(c: C, { much, t }: { much: number; t: number }): void {
  const n = Math.round(2 + 6 * much)
  for (let i = 0; i < n; i++) {
    const life = 1.5 + hash(3, i) * 0.9
    const u = (t / life + hash(5, i)) % 1
    const s = i % 2 ? 1 : -1
    const x = s * (0.42 + 0.42 * hash(7, i))
    const top = -0.72 + 0.35 * Math.abs(x)
    const swell = Math.min(1, u / 0.3)
    const y = top + Math.max(0, u - 0.3) ** 1.6 * 2.1
    const r = (0.05 + 0.035 * hash(9, i)) * swell * (0.7 + 0.5 * much)
    c.globalAlpha = u > 0.88 ? (1 - u) / 0.12 : 1
    c.fillStyle = '#9fe6ff'
    c.strokeStyle = '#1c6f9c'
    c.lineWidth = 0.03
    c.beginPath()
    c.moveTo(x, y - r * 2)
    c.bezierCurveTo(x + r * 1.3, y - r * 0.2, x + r, y + r, x, y + r)
    c.bezierCurveTo(x - r, y + r, x - r * 1.3, y - r * 0.2, x, y - r * 2)
    c.fill()
    c.stroke()
    c.fillStyle = '#ffffff'
    dot(c, x - r * 0.3, y, r * 0.25)
    c.fill()
  }
  c.globalAlpha = 1
}

const none = () => {}
export const wear: Wear = { shades, back, sweat, wipe: none, moustache: none, wig: none, bag: none }
export const shop: Shop = { shutter: none, banner: none }
