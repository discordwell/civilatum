// Draws the board on a canvas: the glass and its pegs once per size, then each frame the cups, glows, balls, coins and
// prize numbers. Board units (board.ts) map to pixels here, with rows and peg gaps scaled apart so the board fills
// windows from wide and short to tall. Gamblor's head (host.ts) sits on top of it, his mouth where the balls come out.
import { drawCoin } from './bigwinCoins'
import { BINS, JACKPOT_HALF, ROWS, Y_CHUTE, Y_FLOOR, Y_RIM, pegRow } from './board'
import { MOUTH } from './host'
import { SHELF } from './lever'
import type { Slot } from './types'

export interface SlotLook {
  name: string
  label: string
  fill: string
  ink: string
  /** The colour of its sparks and glows, and its cup's lip and foot. */
  glow: string
  lip: string
  low: string
}

export const SLOT_LOOK: Record<Slot, SlotLook> = {
  common: { name: 'Common', label: '0.2×', fill: '#9df2c6', ink: '#062a1c', glow: '#7dffc0', lip: '#d6ffe8', low: '#4fc795' },
  rare: { name: 'Rare', label: '1×', fill: '#ffd15c', ink: '#2a1a00', glow: '#ffd15c', lip: '#fff0b8', low: '#f0a92e' },
  epic: { name: 'Epic', label: '3×', fill: '#ff8f3f', ink: '#2a1000', glow: '#ffa25c', lip: '#ffd0a0', low: '#e0601a' },
  legendary: { name: 'Legendary', label: '10×', fill: '#ff4fa3', ink: '#ffffff', glow: '#ff6ac0', lip: '#ffb0da', low: '#d62a83' },
  jackpot: { name: 'Jackpot', label: '100×', fill: '#fff1a8', ink: '#4a1600', glow: '#fff275', lip: '#fff6c0', low: '#ff9a2e' },
}

/** Candy balls: [light, body, rim, glow]. A ball's colour comes from its path id. */
export const BALL_COLORS = [
  ['#fff7d1', '#ffd84d', '#e07b12', 'rgba(255, 196, 70, 0.85)'],
  ['#ffe0f6', '#ff7ad9', '#b0247f', 'rgba(255, 110, 220, 0.85)'],
  ['#e0fbff', '#5fd8ff', '#1279b5', 'rgba(110, 220, 255, 0.85)'],
  ['#e3fff0', '#5cf0a8', '#0f8a58', 'rgba(110, 255, 180, 0.8)'],
] as const

const FONT = '"Archivo Variable", "Archivo", system-ui, sans-serif'
export interface Geo {
  w: number
  h: number
  dpr: number
  /** How far the canvas reaches past its sides, for what is larger than the board: nothing of the board is there. */
  beyond: { left: number; right: number }
  /** Pixels per peg gap, and per row. */
  ux: number
  vy: number
  /** Pixel x of the middle, pixel y of the chute, of the bins' rims, and of the prize cups. */
  cx: number
  top: number
  rim: number
  tile: number
  tileH: number
  pegR: number
  ballR: number
  /** Gamblor's head. */
  face: { x: number; y: number; r: number }
  /** The lever's shelf (lever.ts): its left end, its top, and how large one of Claude's pixels is there. */
  shelf: { x: number; y: number; k: number }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** A peg gap is at most this many rows wide: the board stays a board on a whole stream. */
const WIDEST = 1.9

export function geometry(w: number, h: number, dpr: number, beyond: Geo['beyond']): Geo {
  const binH = clamp(h * 0.125, 40, 64)
  const tileH = clamp(binH * 0.48, 20, 30)
  const pad = 3
  const room = h - binH - pad
  // As big a head as leaves his name room beside it and the first peg room under his chin.
  const r = Math.max(12, Math.min((0.138 * room + 2) / 0.756, h * 0.162, w * 0.2))
  const vy0 = Math.max(4, (room - 14 - r * (1.12 + MOUTH)) / (Y_RIM - Y_CHUTE))
  const ux = Math.min((w - 8) / (BINS.length + 0.4), vy0 * WIDEST)
  const vy = Math.min(vy0, ux * 1.8)
  const rim = h - pad - binH
  const top = rim - (Y_RIM - Y_CHUTE) * vy
  const ballR = clamp(Math.min(ux, vy * 1.3) * 0.245, 5, 18)
  const pegR = clamp(ballR * 0.34, 2, 6)
  const face = { x: w / 2, y: top - pegR - ballR - MOUTH * r, r }
  return { w, h, dpr, beyond, ux, vy, cx: w / 2, top, rim, tile: h - pad - tileH, tileH, pegR, ballR, face, shelf: shelfAt(w, ux, vy, top, face) }
}

/** Rows below the chute the shelf hangs at, where there is a choice. */
const SHELF_ROW = 2.6

/** At the right rail, as large as fits between the name above it and the view's edge. */
function shelfAt(w: number, ux: number, vy: number, top: number, face: Geo['face']): Geo['shelf'] {
  const out = 14
  /** The rail's distance from the middle at row y, and the row at which it is that far. */
  const rail = (y: number) => (0.5 * y + 0.5) * ux + out
  const row = (x: number) => ((x - out) / ux) * 2 - 1
  const px = (y: number) => top + (y - Y_CHUTE) * vy
  for (const k of [2, 1.5, 1]) {
    const lowest = row(w / 2 - SHELF.w * k)
    const highest = (face.y + SHELF.tall * k - top) / vy + Y_CHUTE
    if (k > 1 && lowest < highest) continue
    const y = Math.min(lowest, Math.max(highest, SHELF_ROW))
    return { x: Math.round(w / 2 + rail(y)), y: Math.round(px(y)), k }
  }
  throw new Error('unreachable')
}

/** The board keeps this clear of what stands before it, and of the view's edge. */
const CLEAR = 6

/**
 * How far the board steps aside for what stands before it (GachaView's cover), so that its last cup can be seen: as far
 * as it has room.
 */
export function sidestep(g: Geo, cover: { x: number; w: number } | null): number {
  if (!cover) return 0
  const right = cover.x + cover.w / 2 > g.cx
  const cups = (BINS.length / 2) * g.ux
  const over = cups + CLEAR - (right ? cover.x - g.cx : g.cx - cover.x - cover.w)
  const room = g.w / 2 - cups - railOut(g) - CLEAR
  return (right ? -1 : 1) * Math.max(0, Math.min(over, room))
}

export const px = (g: Geo, x: number): number => g.cx + x * g.ux

/** Rows above the rims scale by `vy`; below them the fall squeezes into the bins' fixed height. */
export function py(g: Geo, y: number): number {
  if (y <= Y_RIM) return g.top + (y - Y_CHUTE) * g.vy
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

/** How far outside the cups the rails stand. */
const railOut = (g: Geo): number => g.pegR * 2.6 + 3

/** The board's outline, from under his chin out to the bins and down their outer sides. */
function outline(g: Geo, off: number): [number, number][] {
  const side = (s: number): [number, number][] => [
    [px(g, s * 0.75) + s * off, py(g, 0.5)],
    [px(g, s * 4.5) + s * off, py(g, ROWS)],
    [px(g, s * 4.5) + s * off, g.h],
  ]
  return [...side(-1).reverse(), ...side(1)]
}

/** The glass, the rails and every peg but the last row (paintCups): what only changes with the size. */
export function paintStatic(c: CanvasRenderingContext2D, g: Geo): void {
  c.clearRect(0, 0, g.w, g.h)
  const line = outline(g, railOut(g))
  // His light on the wall behind him.
  const aura = c.createRadialGradient(g.face.x, g.face.y, g.face.r * 0.8, g.face.x, g.face.y, g.face.r * 2.6)
  aura.addColorStop(0, 'rgba(255, 150, 70, 0.5)')
  aura.addColorStop(0.4, 'rgba(255, 90, 190, 0.2)')
  aura.addColorStop(1, 'rgba(255, 90, 190, 0)')
  c.fillStyle = aura
  c.fillRect(0, 0, g.w, g.h)
  // The glass: a pane with a shine across it.
  const pane = new Path2D()
  line.forEach(([x, y], i) => (i === 0 ? pane.moveTo(x, y) : pane.lineTo(x, y)))
  pane.closePath()
  const sheet = c.createLinearGradient(0, g.top, 0, g.h)
  sheet.addColorStop(0, 'rgba(255, 130, 220, 0.16)')
  sheet.addColorStop(0.5, 'rgba(150, 110, 255, 0.1)')
  sheet.addColorStop(1, 'rgba(90, 120, 255, 0.2)')
  c.save()
  c.fillStyle = sheet
  c.fill(pane)
  c.clip(pane)
  c.fillStyle = 'rgba(255, 255, 255, 0.035)'
  for (const [at, wide] of [
    [-1.6, 1.5],
    [0.5, 0.5],
  ] as const) {
    c.beginPath()
    c.moveTo(px(g, at + 2.6), g.top)
    c.lineTo(px(g, at + 2.6 + wide), g.top)
    c.lineTo(px(g, at - 1.6 + wide), g.h)
    c.lineTo(px(g, at - 1.6), g.h)
    c.fill()
  }
  c.restore()
  // Neon rails down its two sides.
  for (const pts of [line.slice(0, 3), line.slice(3)]) {
    const gr = c.createLinearGradient(0, py(g, 0.5), 0, g.tile)
    gr.addColorStop(0, 'rgba(255, 122, 217, 0)')
    gr.addColorStop(0.2, 'rgba(255, 122, 217, 0.9)')
    gr.addColorStop(1, 'rgba(125, 140, 255, 0.9)')
    c.strokeStyle = gr
    c.lineCap = 'round'
    c.lineJoin = 'round'
    for (const [width, alpha] of [
      [9, 0.12],
      [4, 0.3],
      [2, 0.95],
    ] as const) {
      c.lineWidth = width
      c.globalAlpha = alpha
      c.beginPath()
      pts.forEach(([x, y], i) => (i === 0 ? c.moveTo(x, y) : c.lineTo(x, y)))
      c.stroke()
    }
    c.globalAlpha = 1
  }
  for (const p of pegSpots(g)) if (p.row < ROWS - 1) paintPeg(c, g, p.px, p.py, p.rail)
}

function paintPeg(c: CanvasRenderingContext2D, g: Geo, x: number, y: number, rail: boolean): void {
  const halo = c.createRadialGradient(x, y, 0, x, y, g.pegR * 3.2)
  halo.addColorStop(0, rail ? 'rgba(220, 190, 255, 0.16)' : 'rgba(255, 200, 245, 0.34)')
  halo.addColorStop(1, 'rgba(255, 200, 245, 0)')
  c.fillStyle = halo
  c.beginPath()
  c.arc(x, y, g.pegR * 3.2, 0, Math.PI * 2)
  c.fill()
  const core = c.createRadialGradient(x - g.pegR * 0.3, y - g.pegR * 0.35, 0, x, y, g.pegR)
  core.addColorStop(0, '#ffffff')
  core.addColorStop(1, rail ? 'rgba(200, 180, 235, 0.5)' : '#f0d8ff')
  c.fillStyle = core
  c.beginPath()
  c.arc(x, y, g.pegR, 0, Math.PI * 2)
  c.fill()
}

// ---------- the cups ----------

/** Sets the largest letters the label fits a cup in: narrower ones first, then smaller, but never under 12 pixels. */
function fitLabel(c: CanvasRenderingContext2D, w: number, h: number, label: string): boolean {
  const most = clamp(h * 0.52, 12, 18)
  const tries: [CanvasFontStretch, number][] = [['normal', most], ['condensed', most], ['extra-condensed', 13], ['extra-condensed', 12]]
  return tries.some(([stretch, size]) => {
    c.fontStretch = stretch
    c.font = `850 ${size}px ${FONT}`
    return c.measureText(label).width <= w - 4
  })
}

/**
 * One cup: a bucket in its slot's colour with what it pays on it; `bare`, the number without its ×. The Jackpot's is
 * gold, with its number on a sign.
 */
function cupSprite(g: Geo, i: number, bare: boolean): HTMLCanvasElement {
  const b = BINS[i]!
  const look = SLOT_LOOK[b.slot]
  const { w } = tileRect(g, i)
  const h = g.h - g.tile
  const cv = document.createElement('canvas')
  cv.width = Math.ceil((w + 4) * g.dpr)
  cv.height = Math.ceil((h + 4) * g.dpr)
  const c = cv.getContext('2d')!
  c.scale(g.dpr, g.dpr)
  c.translate(2, 2)
  const lip = Math.max(4, h * 0.18)
  const taper = Math.min(w * 0.08, 5)
  const fill = c.createLinearGradient(0, 0, b.slot === 'jackpot' ? w : 0, h)
  if (b.slot === 'jackpot') {
    fill.addColorStop(0, '#ffb52e')
    fill.addColorStop(0.45, '#fffbe0')
    fill.addColorStop(1, '#ff9a2e')
  } else {
    fill.addColorStop(0, look.fill)
    fill.addColorStop(1, look.low)
  }
  c.fillStyle = fill
  c.beginPath()
  c.moveTo(1, lip * 0.5)
  c.lineTo(w - 1, lip * 0.5)
  c.lineTo(w - taper, h - 5)
  c.quadraticCurveTo(w - taper - 1, h, w - taper - 5, h)
  c.lineTo(taper + 5, h)
  c.quadraticCurveTo(taper + 1, h, taper, h - 5)
  c.closePath()
  c.fill()
  c.fillStyle = b.slot === 'jackpot' ? '#fff6c0' : look.lip
  roundRect(c, 0, 0, w, lip, lip / 2)
  c.fill()
  c.fillStyle = 'rgba(30, 4, 40, 0.3)'
  c.fillRect(2, lip, w - 4, 1.5)
  c.fillStyle = look.ink
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  if (b.slot === 'jackpot') {
    star(c, w / 2, lip + (h - lip) * 0.5, Math.min(w * 0.3, (h - lip) * 0.4))
  } else {
    const label = bare ? look.label.slice(0, -1) : look.label
    fitLabel(c, w, h, label)
    c.fillText(label, w / 2, lip + (h - lip) * 0.52)
  }
  return cv
}

function star(c: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const k = i % 2 ? r * 0.45 : r
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k)
  }
  c.fill()
}

/** What is drawn once per size and stamped each frame. */
export interface Props {
  cups: HTMLCanvasElement[]
  pegs: PegSpot[]
  peg: [HTMLCanvasElement, HTMLCanvasElement]
}

export function makeProps(g: Geo): Props {
  const size = Math.ceil(g.pegR * 7)
  const peg = (rail: boolean) => {
    const cv = document.createElement('canvas')
    cv.width = cv.height = Math.ceil(size * g.dpr)
    const c = cv.getContext('2d')!
    c.scale(g.dpr, g.dpr)
    paintPeg(c, g, size / 2, size / 2, rail)
    return cv
  }
  // Where one cup has no room for its ×, none has one.
  const c = document.createElement('canvas').getContext('2d')!
  const bare = BINS.some((b, i) => b.slot !== 'jackpot' && !fitLabel(c, tileRect(g, i).w, g.h - g.tile, SLOT_LOOK[b.slot].label))
  return { cups: BINS.map((_, i) => cupSprite(g, i, bare)), pegs: pegSpots(g).filter((p) => p.row === ROWS - 1), peg: [peg(false), peg(true)] }
}

export interface Hit {
  at: number
  /** How hard it landed, 0 to 1. */
  force: number
}

/** The last row of pegs, shivering over a cup that was hit. */
export function paintLastPegs(c: CanvasRenderingContext2D, g: Geo, p: Props, hits: readonly (Hit | undefined)[], now: number): void {
  const size = Math.ceil(g.pegR * 7)
  for (const peg of p.pegs) {
    let dx = 0
    hits.forEach((hit, i) => {
      const age = hit ? now - hit.at : 9
      if (!hit || age < 0 || age > 0.6) return
      const far = Math.abs(peg.x - (BINS[i]!.left + BINS[i]!.right) / 2)
      const near = Math.max(0, 1 - far / (1.2 + 3.4 * hit.force))
      dx += Math.sin(age * 62 + peg.x) * Math.exp(-age * 7) * near * (1.5 + 5 * hit.force) * (g.pegR / 4)
    })
    c.drawImage(p.peg[peg.rail ? 1 : 0], peg.px - size / 2 + dx, peg.py - size / 2, size, size)
  }
}

/** How far a cup that was hit has gone down, in pixels: down hard, up past its place, and still. */
export const dipOf = (g: Geo, hit: Hit | undefined, now: number): number => {
  const age = hit ? now - hit.at : 9
  if (!hit || age < 0 || age > 0.7) return 0
  return Math.sin(Math.min(age, 0.06) / 0.06 * (Math.PI / 2)) * Math.cos(Math.max(0, age - 0.06) * 21) * Math.exp(-age * 6) * g.tileH * (0.16 + 0.3 * hit.force)
}

export function paintCups(c: CanvasRenderingContext2D, g: Geo, p: Props, hits: readonly (Hit | undefined)[], now: number): void {
  p.cups.forEach((cv, i) => {
    const r = tileRect(g, i)
    c.drawImage(cv, r.x - 2, r.y - 2 + dipOf(g, hits[i], now), cv.width / g.dpr, cv.height / g.dpr)
  })
}

/** The Jackpot's sign, over its cup: never under 14 pixels, however little of the stream the machine has. */
export function signBox(g: Geo): { x: number; y: number; w: number; h: number; size: number } {
  const h = g.tile - g.rim - 1
  const size = clamp(h * 0.72, 14, 26)
  const w = size * 3.35
  return { x: g.cx - w / 2, y: g.rim - g.pegR, w, h, size }
}

/** The walls between the cups, capped like pegs, and 100x in lights on the Jackpot's two. `hot`: a ball may go in. */
export function paintSign(c: CanvasRenderingContext2D, g: Geo, now: number, hot: boolean, still: boolean): void {
  for (let i = 1; i < BINS.length; i++) {
    const x = px(g, BINS[i]!.left)
    const gold = Math.abs(BINS[i]!.left) === JACKPOT_HALF
    c.strokeStyle = gold ? '#ffc94a' : 'rgba(255, 255, 255, 0.2)'
    c.lineWidth = Math.max(1.5, g.pegR * (gold ? 1 : 0.7))
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(x, g.rim)
    c.lineTo(x, g.tile + 2)
    c.stroke()
    if (gold) continue
    c.fillStyle = 'rgba(255, 255, 255, 0.7)'
    c.beginPath()
    c.arc(x, g.rim, g.pegR * 0.85, 0, Math.PI * 2)
    c.fill()
  }
  const { x, y, w, h, size } = signBox(g)
  c.fontStretch = 'normal'
  c.font = `900 ${size}px ${FONT}`
  const lit = still ? 0.8 : hot ? 0.5 + 0.5 * Math.sin(now * 26) : 0.7 + 0.3 * Math.sin(now * 2.6)
  const glow = c.createRadialGradient(g.cx, y + h / 2, 0, g.cx, y + h / 2, w)
  glow.addColorStop(0, `rgba(255, 205, 90, ${0.55 * lit})`)
  glow.addColorStop(1, 'rgba(255, 180, 60, 0)')
  c.fillStyle = glow
  c.fillRect(g.cx - w, y + h / 2 - w, w * 2, w * 2)
  const gold = c.createLinearGradient(0, y, 0, y + h)
  gold.addColorStop(0, '#fff7c2')
  gold.addColorStop(0.5, '#ffd84d')
  gold.addColorStop(1, '#ff9f2e')
  c.fillStyle = gold
  c.strokeStyle = '#6b2408'
  c.lineWidth = 2
  roundRect(c, x, y, w, h, h * 0.24)
  c.fill()
  c.stroke()
  c.fillStyle = '#4a1005'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillText('100×', g.cx, y + h / 2 + size * 0.04)
  // Its bulbs, one after the other.
  const n = 7
  const chase = still ? 0 : Math.floor(now * (hot ? 16 : 5))
  for (let i = 0; i < n * 2; i++) {
    const bx = x + (w * ((i % n) + 0.5)) / n
    const by = i < n ? y : y + h
    c.fillStyle = (i + chase) % 3 === 0 ? '#ffffff' : '#ff5fb4'
    c.beginPath()
    c.arc(bx, by, Math.max(1.4, h * 0.065), 0, Math.PI * 2)
    c.fill()
  }
}

// ---------- the coins ----------

export interface Coin {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  born: number
  turn: number
}

/** Pixels a second a second. */
const fall = (g: Geo): number => g.vy * 24

/** What a landing spits out of cup `i`: `n` coins, straight up and a little out. */
export function spit(g: Geo, i: number, n: number, now: number): Coin[] {
  const r = tileRect(g, i)
  const up = Math.min(2.2, 1 + n / 16)
  // Beside the Jackpot they go out, away from its sign.
  const side = r.x + r.w / 2 - g.cx
  const out = Math.abs(side) < g.ux * 1.5 ? Math.sign(side) * 0.5 : 0
  return Array.from({ length: n }, (_, k) => ({
    x: r.x + r.w * (0.3 + 0.4 * Math.random()),
    y: r.y + r.h * 0.4,
    vx: (n === 1 ? 0.3 : 1) * (Math.random() - 0.5 + out) * g.ux * (2 + n / 6),
    vy: -g.vy * (7 + 3 * Math.random()) * up,
    r: clamp(g.ballR * (0.62 + 0.25 * Math.random()), 5, 12),
    born: now + k * Math.min(0.03, 0.5 / n),
    turn: Math.random(),
  }))
}

/** Those still rising out of their cups go behind them (`up`), the rest come down in front. */
export function paintCoins(c: CanvasRenderingContext2D, g: Geo, coins: readonly Coin[], now: number, up: boolean): void {
  const G = fall(g)
  for (const k of coins) {
    const age = now - k.born
    if (age < 0 || k.vy + G * age < 0 !== up) continue
    const y = k.y + k.vy * age + (G * age * age) / 2
    drawCoin(c, g.dpr, k.x + k.vx * age, y, k.r, k.turn + age * 2.2, k.vx * age * 0.01)
  }
}
export const falling = (g: Geo, k: Coin, now: number): boolean => {
  const age = now - k.born
  return age < 0 || k.y + k.vy * age + (fall(g) * age * age) / 2 < g.h + k.r * 2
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

/** The bigger the sum, the longer it hangs. */
export const popLife = (p: Pop): number => 0.9 + p.size / 50

export function paintPops(c: CanvasRenderingContext2D, g: Geo, pops: Pop[], now: number): void {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fontStretch = 'semi-expanded'
  // The large ones over the small.
  for (const p of [...pops].sort((a, b) => a.size - b.size)) {
    const age = now - p.born
    const life = popLife(p)
    if (age < 0 || age > life) continue
    const k = age / life
    const grow = age < 0.12 ? 0.6 + (age / 0.12) * 0.5 : 1.1 - Math.min(0.1, (age - 0.12) * 0.4)
    c.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3
    c.font = `900 ${Math.round(p.size * grow)}px ${FONT}`
    const half = c.measureText(p.text).width / 2 + 4
    const x = Math.max(half, Math.min(g.w - half, p.x))
    const y = p.y - (24 + p.size * 0.7) * Math.sqrt(k) - p.size * 0.3
    c.lineWidth = Math.max(2, p.size * 0.22)
    c.strokeStyle = 'rgba(28, 6, 40, 0.85)'
    c.lineJoin = 'round'
    c.strokeText(p.text, x, y)
    const ink = c.createLinearGradient(0, y - p.size * 0.45, 0, y + p.size * 0.4)
    ink.addColorStop(0, '#ffffff')
    ink.addColorStop(0.35, p.color)
    ink.addColorStop(1, p.color)
    c.fillStyle = ink
    c.fillText(p.text, x, y)
  }
  c.globalAlpha = 1
  c.fontStretch = 'normal'
}
