// What a call does to the board: the half he said lights up from Gamblor's mouth down and the other goes dark, the side the
// ball ends on flashes, and how many were right in a row stands in the glass in neon, till a wrong one brings it down
// through the pegs.
import { ROWS, Y_CHUTE } from '../board'
import { px, py } from '../draw'
import type { Geo } from '../draw'
import type { Side } from '../types'

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))

export interface Called {
  side: Side
  at: number
  /** When the ball was down, and whether it was right. */
  down: number | null
  right: boolean
  /** In the middle: neither half was wrong. */
  middle: boolean
}

/** How long the board shows the answer. */
const ANSWER_SEC = 0.6

/** Half the pane, from under his chin to the cups. */
function half(g: Geo, side: Side): Path2D {
  const off = g.pegR * 2.6 + 3
  const p = new Path2D()
  p.moveTo(g.cx, py(g, Y_CHUTE))
  p.lineTo(px(g, side * 0.75) + side * off, py(g, 0.5))
  p.lineTo(px(g, side * 4.5) + side * off, py(g, ROWS))
  p.lineTo(px(g, side * 4.5) + side * off, g.h)
  p.lineTo(g.cx, g.h)
  p.closePath()
  return p
}

/** Under the pegs and the balls. */
export function paintHalves(c: CanvasRenderingContext2D, g: Geo, k: Called | null, now: number): void {
  if (!k) return
  const on = clamp((now - k.at) / 0.12) * (k.down === null ? 1 : clamp(1 - (now - k.down) / ANSWER_SEC))
  if (on <= 0) return
  // The light runs down from his mouth.
  const reach = py(g, Y_CHUTE) + (g.h - py(g, Y_CHUTE)) * clamp((now - k.at) / 0.3)
  const won = k.down !== null && k.right
  const lost = k.down !== null && !k.right
  c.save()
  c.fillStyle = `rgba(8, 0, 20, ${0.55 * on})`
  c.fill(half(g, -k.side as Side))
  if (lost) c.fillStyle = `rgba(8, 0, 20, ${0.4 * on})`
  if (lost) c.fill(half(g, k.side))
  const lit = lost ? (-k.side as Side) : k.side
  const beam = c.createLinearGradient(0, py(g, Y_CHUTE), 0, Math.max(py(g, Y_CHUTE) + 1, reach))
  // From his mouth down: gold into the machine's pink. Right, it is all gold; wrong, the other half is red.
  const [top, foot] = lost ? [[255, 70, 80], [190, 10, 70]] : won ? [[255, 236, 130], [255, 150, 40]] : [[255, 196, 70], [226, 40, 150]]
  const [r, gg, b] = top as [number, number, number]
  const paint = ([x, y, z]: number[], a: number) => `rgba(${x}, ${y}, ${z}, ${a * on})`
  const much = lost ? 0.7 : won ? 0.85 : 0.6
  beam.addColorStop(0, paint(top!, much))
  beam.addColorStop(0.7, paint(foot!, much * 0.62))
  beam.addColorStop(1, paint(foot!, reach >= g.h ? much * 0.5 : 0))
  c.fillStyle = beam
  const pane = half(g, lit)
  if (won && k.middle) c.fill(half(g, -k.side as Side))
  c.fill(pane)
  c.restore()
  // Its edge, as bright as the rails.
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.beginPath()
  c.rect(0, 0, g.w, reach)
  c.clip()
  c.lineJoin = 'round'
  for (const [wide, alpha] of [[10, 0.16], [4.5, 0.4], [2, 1]] as const) {
    c.strokeStyle = `rgba(${r}, ${Math.min(255, gg + 20)}, ${Math.min(255, b + 40)}, ${alpha * on})`
    c.lineWidth = wide * (g.w > 640 ? 1.3 : 1)
    c.stroke(pane)
  }
  c.restore()
}

export interface Row {
  /** Right in a row, as the glass shows it, and when that changed. */
  n: number
  at: number
  /** The number that is falling down through the pegs, and since when. */
  lost: number
  lostAt: number
}

export const newRow = (): Row => ({ n: 0, at: -9, lost: 0, lostAt: -9 })

/** Its colour climbs with it. */
const inkOf = (n: number): [number, number, number] => (n >= 7 ? [255, 206, 50] : n >= 5 ? [255, 122, 36] : n >= 3 ? [255, 70, 180] : [110, 190, 255])

const FALL = 1.05

/** The number in the glass, over the pegs and under the balls. `says`: while he is new to it, what it counts, in words (a newcomer had looked at a 2 for ten seconds, 2026-12-29). */
export function paintRow(c: CanvasRenderingContext2D, g: Geo, row: Row, now: number, still: boolean, says = false): void {
  const size = Math.min(g.vy * 4.7, g.ux * 4.1)
  const y = py(g, 5)
  if (row.n > 0) {
    const t = now - row.at
    const pop = still ? 1 : t < 0.1 ? 0.7 + 6.5 * t : 1 + 0.35 * Math.exp(-(t - 0.1) * 9) * Math.cos((t - 0.1) * 22)
    const beat = still || row.n < 7 ? 0 : 0.03 * Math.max(0, Math.sin(now * (5 + row.n))) ** 6
    neon(c, { x: g.cx, y, size: size * (pop + beat), ink: inkOf(row.n), text: String(row.n), lit: Math.exp(-t * 3.2), spin: 0, alpha: 1 })
    if (says) neon(c, { x: g.cx, y: y + size * 0.55, size: size * 0.21, ink: inkOf(row.n), text: row.n === 1 ? 'RIGHT' : 'IN A ROW', lit: 0.75, spin: 0, alpha: 1 })
  }
  const t = now - row.lostAt
  if (row.lost > 0 && t >= 0 && t < FALL) {
    // Down it comes, from peg to peg.
    const u = t / FALL
    const row0 = 5 + 8 * u * u
    const jolt = still ? 0 : Math.abs(Math.sin(row0 * Math.PI)) * 0.35 * g.vy
    const swing = still ? 0 : Math.sin(row0 * 2.2 + row.lost) * 0.32 * u
    neon(c, { x: g.cx + swing * g.ux * 2.2, y: py(g, Math.min(9.6, row0)) - jolt, size: size * (1 - 0.35 * u), ink: [255, 60, 90], text: String(row.lost), lit: 0, spin: swing * 1.6, alpha: 1 - u ** 3 })
  }
}

/** Lit like the rails: a tube of light round each figure, and full of it for a moment when it is new. */
function neon(
  c: CanvasRenderingContext2D,
  o: { x: number; y: number; size: number; ink: readonly [number, number, number]; text: string; lit: number; spin: number; alpha: number },
): void {
  const [r, g, b] = o.ink
  const rgba = (a: number, white = 0) => `rgba(${r + (255 - r) * white}, ${g + (255 - g) * white}, ${b + (255 - b) * white}, ${a * o.alpha})`
  c.save()
  c.translate(o.x, o.y)
  c.rotate(o.spin)
  c.globalCompositeOperation = 'lighter'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.lineJoin = 'round'
  c.fontStretch = o.text.length > 1 ? 'semi-condensed' : 'expanded'
  c.font = `italic 900 ${o.size}px "Archivo Variable", "Archivo", system-ui, sans-serif`
  c.fillStyle = rgba(0.2 + 0.7 * o.lit, 0.4 * o.lit)
  c.fillText(o.text, 0, 0)
  for (const [wide, alpha, white] of [[0.1, 0.16, 0], [0.05, 0.4, 0], [0.02, 1, 0.42]] as const) {
    c.strokeStyle = rgba(alpha, white)
    c.lineWidth = Math.max(1, o.size * wide)
    c.strokeText(o.text, 0, 0)
  }
  c.restore()
  c.fontStretch = 'normal'
}
