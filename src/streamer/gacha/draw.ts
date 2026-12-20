// Draws the board on a canvas: the pegs, bins and chute once per size, then each frame the glows, balls, sparks and
// prize numbers. Board units (board.ts) map to pixels here, with rows and peg gaps scaled apart so the board fills
// windows from wide and short to tall.
import { BINS, JACKPOT_HALF, ROWS, Y_CHUTE, Y_FLOOR, Y_RIM, pegRow } from './board'
import type { Slot } from './types'

export interface SlotLook {
  name: string
  label: string
  fill: string
  ink: string
  /** The colour of its sparks and glows. */
  glow: string
}

export const SLOT_LOOK: Record<Slot, SlotLook> = {
  common: { name: 'Common', label: '0.2×', fill: '#9df2c6', ink: '#062a1c', glow: '#7dffc0' },
  rare: { name: 'Rare', label: '1×', fill: '#ffd15c', ink: '#2a1a00', glow: '#ffd15c' },
  epic: { name: 'Epic', label: '3×', fill: '#ff8f3f', ink: '#2a1000', glow: '#ffa25c' },
  legendary: { name: 'Legendary', label: '10×', fill: '#ff4fa3', ink: '#ffffff', glow: '#ff6ac0' },
  jackpot: { name: 'Jackpot', label: '100×', fill: '#fff1a8', ink: '#4a1600', glow: '#fff275' },
}

/** Candy balls: [light, body, rim, glow]. A ball's colour comes from its path id. */
export const BALL_COLORS = [
  ['#fff7d1', '#ffd84d', '#e07b12', 'rgba(255, 196, 70, 0.85)'],
  ['#ffe0f6', '#ff7ad9', '#b0247f', 'rgba(255, 110, 220, 0.85)'],
  ['#e0fbff', '#5fd8ff', '#1279b5', 'rgba(110, 220, 255, 0.85)'],
  ['#e3fff0', '#5cf0a8', '#0f8a58', 'rgba(110, 255, 180, 0.8)'],
] as const

const FONT = '"Archivo Variable", "Archivo", system-ui, sans-serif'
const Y_TOP = Y_CHUTE - 0.75

export interface Geo {
  w: number
  h: number
  dpr: number
  /** Pixels per peg gap, and per row. */
  ux: number
  vy: number
  /** Pixel x of the middle, pixel y of the top of the board, of the bins' rims, and of the prize tiles. */
  cx: number
  top: number
  rim: number
  tile: number
  tileH: number
  pegR: number
  ballR: number
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function geometry(w: number, h: number, dpr: number): Geo {
  const binH = clamp(h * 0.12, 26, 54)
  const tileH = clamp(binH * 0.56, 17, 28)
  const pad = 2
  let vy = (h - binH - pad) / (Y_RIM - Y_TOP)
  let ux = (w - 8) / (BINS.length + 0.6)
  // Keep the triangle between tall and flat; any spare height goes above, so the bins stay by the buttons. A narrow
  // window (half the stream frame) gets a tall board rather than a void over a short one.
  vy = Math.min(vy, ux * 1.8)
  ux = Math.min(ux, vy * 2.1)
  const top = h - pad - binH - (Y_RIM - Y_TOP) * vy
  const rim = top + (Y_RIM - Y_TOP) * vy
  const ballR = clamp(Math.min(ux, vy * 1.3) * 0.245, 5, 18)
  return { w, h, dpr, ux, vy, cx: w / 2, top, rim, tile: h - pad - tileH, tileH, pegR: clamp(ballR * 0.34, 2, 6), ballR }
}

export const px = (g: Geo, x: number): number => g.cx + x * g.ux

/** Rows above the rims scale by `vy`; below them the fall squeezes into the bins' fixed height. */
export function py(g: Geo, y: number): number {
  if (y <= Y_RIM) return g.top + (y - Y_TOP) * g.vy
  return g.rim + ((y - Y_RIM) / (Y_FLOOR - Y_RIM)) * (g.tile - g.rim)
}

/** Where the ball's centre sits for a board point: resting on top of the peg or rim it touches. */
export const ballY = (g: Geo, y: number): number => py(g, y) - g.pegR - g.ballR

export interface PegSpot {
  row: number
  x: number
  px: number
  py: number
  rail: boolean
}

export function pegSpots(g: Geo): PegSpot[] {
  const out: PegSpot[] = []
  for (let r = 0; r < ROWS; r++) {
    const xs = pegRow(r)
    xs.forEach((x, i) => out.push({ row: r, x, px: px(g, x), py: py(g, r + 1), rail: i === 0 || i === xs.length - 1 }))
  }
  return out
}

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  c.beginPath()
  // A window squashed short (the bottom-edge list open, a guest's call strip) leaves a tile no height: radius 0, no throw.
  c.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 2, h / 2)))
}

/** A soft vertical glow rising from (x, base): a radial gradient stretched into a tall ellipse, feathered on all sides. */
export function glowColumn(c: CanvasRenderingContext2D, x: number, base: number, width: number, reach: number, color: string): void {
  const r = width / 2
  c.save()
  c.translate(x, base)
  c.scale(1, reach / r)
  const gr = c.createRadialGradient(0, 0, 0, 0, 0, r)
  gr.addColorStop(0, color)
  gr.addColorStop(1, 'rgba(0, 0, 0, 0)')
  c.fillStyle = gr
  c.beginPath()
  c.arc(0, 0, r, Math.PI, Math.PI * 2)
  c.fill()
  c.restore()
}

/** Bin i's prize tile, in pixels. */
export function tileRect(g: Geo, i: number): { x: number; y: number; w: number; h: number } {
  const b = BINS[i]!
  const inset = Math.max(1.5, g.ux * 0.04)
  const x = px(g, b.left) + inset
  return { x, y: g.tile, w: px(g, b.right) - inset - x, h: g.tileH }
}

/** The pegs, bin walls, prize tiles and chute: everything that only changes with the size. */
export function paintStatic(c: CanvasRenderingContext2D, g: Geo): void {
  c.clearRect(0, 0, g.w, g.h)
  // Neon rails along the board's two sloping sides, outside the outer pegs, from the chute down to the bins.
  for (const side of [-1, 1]) {
    const off = side * (g.pegR * 2.6 + 3)
    const pts: [number, number][] = [
      [px(g, side * 0.75) + off, py(g, 0.5)],
      [px(g, side * 4.5) + off, py(g, ROWS)],
      [px(g, side * 4.5) + off, g.tile + g.tileH * 0.5],
    ]
    const gr = c.createLinearGradient(0, py(g, 0.5), 0, g.tile)
    gr.addColorStop(0, 'rgba(255, 122, 217, 0)')
    gr.addColorStop(0.25, 'rgba(255, 122, 217, 0.9)')
    gr.addColorStop(1, 'rgba(125, 140, 255, 0.9)')
    c.strokeStyle = gr
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (const [width, alpha] of [
      [7, 0.12],
      [3, 0.3],
      [1.4, 0.9],
    ] as const) {
      c.lineWidth = width
      c.globalAlpha = alpha
      c.beginPath()
      pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)))
      c.stroke()
    }
    c.globalAlpha = 1
  }

  // A soft golden glow over the Jackpot's gap, so the eye knows where the money is.
  glowColumn(c, g.cx, g.tile, (px(g, JACKPOT_HALF) - g.cx) * 2.2, g.vy * 2.6, 'rgba(255, 225, 130, 0.22)')

  for (const p of pegSpots(g)) {
    const halo = c.createRadialGradient(p.px, p.py, 0, p.px, p.py, g.pegR * 3.2)
    halo.addColorStop(0, p.rail ? 'rgba(220, 190, 255, 0.16)' : 'rgba(255, 200, 245, 0.34)')
    halo.addColorStop(1, 'rgba(255, 200, 245, 0)')
    c.fillStyle = halo
    c.beginPath()
    c.arc(p.px, p.py, g.pegR * 3.2, 0, Math.PI * 2)
    c.fill()
    const core = c.createRadialGradient(p.px - g.pegR * 0.3, p.py - g.pegR * 0.35, 0, p.px, p.py, g.pegR)
    core.addColorStop(0, '#ffffff')
    core.addColorStop(1, p.rail ? 'rgba(200, 180, 235, 0.5)' : '#f0d8ff')
    c.fillStyle = core
    c.beginPath()
    c.arc(p.px, p.py, g.pegR, 0, Math.PI * 2)
    c.fill()
  }

  // The walls between bins, capped like pegs. The Jackpot's two walls are gold.
  for (let i = 1; i < BINS.length; i++) {
    const x = px(g, BINS[i]!.left)
    const gold = Math.abs(BINS[i]!.left) === JACKPOT_HALF
    c.strokeStyle = gold ? 'rgba(255, 225, 140, 0.55)' : 'rgba(255, 255, 255, 0.16)'
    c.lineWidth = Math.max(1.5, g.pegR * 0.7)
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x, g.rim)
    c.lineTo(x, g.tile - 1)
    c.stroke()
    c.fillStyle = gold ? '#ffe08a' : 'rgba(255, 255, 255, 0.7)'
    c.beginPath()
    c.arc(x, g.rim, g.pegR * (gold ? 1.05 : 0.85), 0, Math.PI * 2)
    c.fill()
  }

  const labelPx = clamp(g.tileH * 0.56, 10, 15)
  BINS.forEach((b, i) => {
    const r = tileRect(g, i)
    const look = SLOT_LOOK[b.slot]
    if (b.slot === 'jackpot') {
      const gr = c.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h)
      gr.addColorStop(0, '#ffd15c')
      gr.addColorStop(0.5, '#fffbe0')
      gr.addColorStop(1, '#ffb347')
      c.fillStyle = gr
    } else c.fillStyle = look.fill
    roundRect(c, r.x, r.y, r.w, r.h, 5)
    c.fill()
    c.fillStyle = 'rgba(255, 255, 255, 0.35)'
    roundRect(c, r.x + 1, r.y + 1, r.w - 2, Math.max(2, r.h * 0.35), 4)
    c.fill()
    c.fillStyle = look.ink
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    // The narrow Jackpot tile gets the narrowest letters that still read.
    const fit = (stretch: CanvasFontStretch, size: number) => {
      c.fontStretch = stretch
      c.font = `850 ${size}px ${FONT}`
      return c.measureText(look.label).width <= r.w - 3
    }
    let size = labelPx
    while (!fit('condensed', size) && size > 8) size -= 0.5
    c.fillText(look.label, r.x + r.w / 2, r.y + r.h / 2 + 0.5)
  })
  c.fontStretch = 'normal'

  // The chute: a glossy nozzle the balls drop out of.
  const mouth = ballY(g, Y_CHUTE)
  const half = g.ballR * 1.55
  const gr = c.createLinearGradient(g.cx - half, 0, g.cx + half, 0)
  gr.addColorStop(0, 'rgba(255, 140, 220, 0.35)')
  gr.addColorStop(0.5, 'rgba(255, 255, 255, 0.22)')
  gr.addColorStop(1, 'rgba(120, 140, 255, 0.35)')
  c.fillStyle = gr
  const topY = Math.max(0, mouth - g.ballR * 3)
  c.beginPath()
  c.moveTo(g.cx - half * 1.35, topY)
  c.lineTo(g.cx + half * 1.35, topY)
  c.lineTo(g.cx + half, mouth)
  c.lineTo(g.cx - half, mouth)
  c.closePath()
  c.fill()
  c.strokeStyle = 'rgba(255, 210, 245, 0.75)'
  c.lineWidth = 1.5
  c.beginPath()
  c.moveTo(g.cx - half, mouth)
  c.lineTo(g.cx + half, mouth)
  c.stroke()
}

/** One ball, drawn once per colour and size, then stamped each frame. */
export function ballSprite(g: Geo, color: (typeof BALL_COLORS)[number]): HTMLCanvasElement {
  const r = g.ballR
  const size = Math.ceil((r * 2 + 4) * g.dpr)
  const cv = document.createElement('canvas')
  cv.width = cv.height = size
  const c = cv.getContext('2d')!
  c.scale(g.dpr, g.dpr)
  const m = r + 2
  const gr = c.createRadialGradient(m - r * 0.35, m - r * 0.4, r * 0.1, m, m, r)
  gr.addColorStop(0, color[0])
  gr.addColorStop(0.45, color[1])
  gr.addColorStop(1, color[2])
  c.fillStyle = gr
  c.beginPath()
  c.arc(m, m, r, 0, Math.PI * 2)
  c.fill()
  // The specular highlight sells the weight: glossy, hard candy.
  c.fillStyle = 'rgba(255, 255, 255, 0.85)'
  c.beginPath()
  c.ellipse(m - r * 0.33, m - r * 0.4, r * 0.28, r * 0.18, -0.6, 0, Math.PI * 2)
  c.fill()
  return cv
}

export interface Spark {
  x: number
  y: number
  vx: number
  vy: number
  born: number
  life: number
  size: number
  color: string
  /** Confetti tumbles as a flat rectangle; sparks are round. */
  flat: boolean
  spin: number
}

export interface Pop {
  /** The bin it rose from, so quick wins in one bin add up in one number. */
  bin: number
  amount: number
  x: number
  y: number
  text: string
  color: string
  size: number
  born: number
}

export function paintSparks(c: CanvasRenderingContext2D, sparks: Spark[], now: number, gravity: number): void {
  for (const s of sparks) {
    const age = now - s.born
    if (age < 0 || age > s.life) continue
    const k = 1 - age / s.life
    const x = s.x + s.vx * age
    const y = s.y + s.vy * age + 0.5 * gravity * age * age
    c.globalAlpha = Math.min(1, k * 1.6)
    c.fillStyle = s.color
    if (s.flat) {
      c.save()
      c.translate(x, y)
      c.rotate(s.spin * age)
      c.fillRect(-s.size, -s.size * 0.45 * Math.abs(Math.cos(s.spin * age * 1.7)), s.size * 2, s.size * 0.9)
      c.restore()
    } else {
      c.beginPath()
      c.arc(x, y, s.size * (0.4 + 0.6 * k), 0, Math.PI * 2)
      c.fill()
    }
  }
  c.globalAlpha = 1
}

export function paintPops(c: CanvasRenderingContext2D, pops: Pop[], now: number): void {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fontStretch = 'semi-expanded'
  for (const p of pops) {
    const age = now - p.born
    const life = 1.1
    if (age < 0 || age > life) continue
    const k = age / life
    const grow = age < 0.12 ? 0.6 + (age / 0.12) * 0.5 : 1.1 - Math.min(0.1, (age - 0.12) * 0.4)
    c.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3
    c.font = `900 ${Math.round(p.size * grow)}px ${FONT}`
    const half = c.measureText(p.text).width / 2 + 4
    const x = Math.max(half, Math.min(c.canvas.width / (c.getTransform().a || 1) - half, p.x))
    const y = p.y - 34 * Math.sqrt(k) - p.size * 0.3
    c.lineWidth = Math.max(2, p.size * 0.22)
    c.strokeStyle = 'rgba(28, 6, 40, 0.85)'
    c.lineJoin = 'round'
    c.strokeText(p.text, x, y)
    c.fillStyle = p.color
    c.fillText(p.text, x, y)
  }
  c.globalAlpha = 1
  c.fontStretch = 'normal'
}
