// The machine's lever, on a shelf at its right shoulder. It goes down with every ball. Bought, Claude Auto-Spin is Claude
// himself: he climbs up out of the button, takes the lever and tips his hat, and he stays there while Auto runs.
import { PULL_SEC, drawClaude } from '../ui/windows/terminal/scenes/pixelClaude'
import type { ClaudePose } from '../ui/windows/terminal/scenes/pixelClaude'
import { inOut, outBack, span } from '../ui/windows/terminal/scenes/pixels'
import type { Geo } from './draw'

/** Who has the lever: nobody, Claude at work, Claude with Auto off, or Claude with your money gone. */
export type Hand = 'none' | 'pulls' | 'rests' | 'broke'

/** His first day, in seconds: up out of the button, one pull to try it, and his hat. */
const UP = 1.15
export const TRIED = 2
export const HIRE_SEC = 3.3
/** The board is this dark round him meanwhile, and he is this much larger, where Gamblor's face leaves room at least so. */
const DIM = 0.6
const NEAR = 1.75
const NEAR_LEAST = 1.5

/** In his own pixels, from the shelf's left end: its width, the lever's foot, his middle, and his head over the shelf. */
export const SHELF = { w: 74, foot: 8, him: 43, tall: 56 }

const cv = { w: 96, h: 76, x: 47, ground: 66 }
let own: HTMLCanvasElement | null = null

/** Claude with his feet at x, y, each of his pixels `k` large, facing the machine. Where the hand by the lever is. */
function claude(c: CanvasRenderingContext2D, pose: ClaudePose, t: number, x: number, y: number): { x: number; y: number } {
  if (!own) {
    own = document.createElement('canvas')
    own.width = cv.w
    own.height = cv.h
  }
  const g = own.getContext('2d')!
  g.clearRect(0, 0, cv.w, cv.h)
  const at = drawClaude(g, pose, t, { x: cv.x, ground: cv.ground, dir: -1, hat: 'cowboy' })
  c.imageSmoothingEnabled = false
  c.drawImage(own, x - cv.x, y - cv.ground)
  c.imageSmoothingEnabled = true
  return { x: x - cv.x + at.left[0], y: y - cv.ground + at.left[1] }
}

export interface LeverNow {
  now: number
  /** When the last ball left. */
  spatAt: number
  hand: Hand
  /** When he was bought. */
  hiredAt: number
  still: boolean
}

export const hiring = (o: Pick<LeverNow, 'now' | 'hiredAt'>): boolean => o.now >= o.hiredAt && o.now < o.hiredAt + HIRE_SEC

/** Where the shelf's far end is, and how large he is: on his first day he comes near, in from the edge of the board. */
function placed(g: Geo, o: LeverNow): { x: number; y: number; k: number } {
  const { x, y, k } = g.shelf
  const t = o.now - o.hiredAt
  const near = hiring(o) && !o.still ? inOut(span(t, 0, 0.35)) * (1 - inOut(span(t, HIRE_SEC - 0.5, HIRE_SEC))) : 0
  const room = (g.w + g.beyond.right - 4 - g.face.x - g.face.r) / (SHELF.w - SHELF.foot + 2) / k
  const high = y / (SHELF.tall + 7) / k // his hat comes off
  const size = k * (1 + (Math.min(high, Math.max(NEAR_LEAST, Math.min(NEAR, room))) - 1) * near)
  const end = x + SHELF.w * k
  return { x: end + near * Math.min(g.w + g.beyond.right - 4 - end, SHELF.w * (size - k)), y, k: size }
}

/** The dark round him on his first day, and his light. */
export function paintSpot(c: CanvasRenderingContext2D, g: Geo, o: LeverNow): void {
  const t = o.now - o.hiredAt
  const on = span(t, 0, 0.25) * (1 - span(t, HIRE_SEC - 0.5, HIRE_SEC))
  c.fillStyle = `rgba(13, 2, 30, ${DIM * on})`
  // Past both ends of the canvas, wherever the board stands on it.
  const wide = g.beyond.left + g.w + g.beyond.right
  c.fillRect(-wide, 0, 3 * wide, g.h)
  const at = placed(g, o)
  const cx = at.x - (SHELF.w - SHELF.him) * at.k
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.globalAlpha = on
  // A cone of light from above, soft at its sides, and the pool it makes on the shelf.
  const reach = at.y + 6 * at.k
  for (const [wide, light] of [
    [1.25, 0.1],
    [1, 0.12],
    [0.75, 0.12],
  ] as const) {
    const beam = c.createLinearGradient(0, 0, 0, reach)
    beam.addColorStop(0, `rgba(255, 243, 200, ${light * 1.5})`)
    beam.addColorStop(1, `rgba(255, 220, 140, ${light * 1.1})`)
    c.fillStyle = beam
    c.beginPath()
    c.moveTo(cx - 12 * at.k * wide, 0)
    c.lineTo(cx + 12 * at.k * wide, 0)
    c.lineTo(cx + 44 * at.k * wide, reach)
    c.quadraticCurveTo(cx, reach + 9 * at.k, cx - 44 * at.k * wide, reach)
    c.fill()
  }
  c.restore()
}

export function paintLever(c: CanvasRenderingContext2D, g: Geo, o: LeverNow): void {
  const t = o.now - o.hiredAt
  const first = hiring(o)
  const at = placed(g, o)
  const since = o.now - o.spatAt
  c.save()
  c.translate(at.x, at.y)
  c.scale(at.k, at.k)
  c.translate(-SHELF.w, 0)
  // Room for one more, once he is hired.
  shelf(c, o.hand === 'none' && !first ? 0 : first ? outBack(span(t, 0.1, 0.45)) : 1, first ? 0 : (0.5 * g.ux) / g.vy)

  // How far down the lever is when nobody holds it: with the ball, and it springs back.
  const down = since < 0.07 ? span(since, 0, 0.07) : 1 - outBack(span(since, 0.16, 0.46))
  let knob = { x: SHELF.foot + 5, y: -37 + 22 * down }
  if (first) {
    if (t < UP) {
      // Up from the button, hand over hand, and over the edge with a hop.
      const left = 1 - span(t, 0.05, UP - 0.15)
      const reach = Math.sin(left * 22) * 0.02 * Math.min(1, left * 6)
      const hop = 9 * Math.sin(span(t, UP - 0.32, UP) * Math.PI)
      rod(c, knob)
      claude(c, 'climb', t, SHELF.him, Math.round(((g.h - at.y) / at.k + 44) * (left + reach) - hop))
      c.restore()
      return
    }
    knob = t < TRIED ? claude(c, 'pull', ((t - UP) / (TRIED - UP)) * PULL_SEC, SHELF.him, 0) : claude(c, 'tip', t - TRIED + 0.05, SHELF.him, 0)
    if (t >= TRIED) knob = { x: SHELF.foot + 5, y: -37 }
  } else if (o.hand === 'pulls') {
    knob = claude(c, 'pull', (Math.floor(o.now) + pullAt(since)) * PULL_SEC, SHELF.him, 0)
  } else if (o.hand !== 'none') claude(c, o.hand === 'broke' ? 'broke' : 'coffee', o.now, SHELF.him, 0)
  rod(c, knob)
  if (first && t >= UP && t < TRIED) shine(c, knob, t - UP)
  c.restore()
}

/**
 * How far through a pull he is, 0 to 1 (pixelClaude's 'pull'), `since` seconds after a ball: the lever is down as the
 * ball leaves, up again after it, and on its way down for the next one, due a second later. None comes: he lets go.
 */
function pullAt(since: number): number {
  const DOWN = 0.42
  if (since < 1 - DOWN) return DOWN + since
  if (since < 1.4) return Math.min(DOWN, since - (1 - DOWN))
  return Math.min(0.9, 0.55 + since - 1.4)
}

/** A gold rod out of its slot, and a candy knob. */
function rod(c: CanvasRenderingContext2D, knob: { x: number; y: number }): void {
  c.lineCap = 'round'
  for (const [ink, wide] of [
    ['#4a0f2c', 6],
    ['#e08a1c', 3.6],
    ['#ffe58a', 1.4],
  ] as const) {
    c.strokeStyle = ink
    c.lineWidth = wide
    c.beginPath()
    c.moveTo(SHELF.foot, -2)
    c.lineTo(knob.x, knob.y)
    c.stroke()
  }
  const r = 5.6
  const ball = c.createRadialGradient(knob.x - 2, knob.y - 2.4, 0.4, knob.x, knob.y, r)
  ball.addColorStop(0, '#ffe0f6')
  ball.addColorStop(0.45, '#ff6bc8')
  ball.addColorStop(1, '#b0247f')
  c.fillStyle = ball
  c.strokeStyle = '#4a0f2c'
  c.lineWidth = 1.4
  c.beginPath()
  c.arc(knob.x, knob.y, r, 0, Math.PI * 2)
  c.fill()
  c.stroke()
}

/**
 * What the lever stands on, a gold shelf on a strut to the rail (`rail`: how far that goes out for each step down, 0 for no
 * strut), and he too once it is `long`, 0 to 1.
 */
function shelf(c: CanvasRenderingContext2D, long: number, rail: number): void {
  const right = 18 + (SHELF.w - 20) * long
  const foot = 8 + 12 * long
  if (rail > 0) {
    c.strokeStyle = '#ff8ad6'
    c.lineWidth = 2.4
    c.lineCap = 'round'
    c.beginPath()
    c.moveTo(foot * rail - 1, foot)
    c.lineTo(Math.max(foot * rail + 6, right * 0.6), 5)
    c.stroke()
  }
  const gold = c.createLinearGradient(0, 0, 0, 6)
  gold.addColorStop(0, '#fff1a8')
  gold.addColorStop(0.45, '#ffc23d')
  gold.addColorStop(1, '#c8641a')
  c.fillStyle = gold
  c.strokeStyle = '#4a0f2c'
  c.lineWidth = 1.2
  c.beginPath()
  c.roundRect(-5, 0, right + 5, 6, 3)
  c.fill()
  c.stroke()
  // The slot the rod comes out of.
  c.fillStyle = '#4a0f2c'
  c.beginPath()
  c.roundRect(SHELF.foot - 5, -1.5, 10, 3.4, 1.7)
  c.fill()
}

/** The first pull lights the lever up. */
function shine(c: CanvasRenderingContext2D, at: { x: number; y: number }, t: number): void {
  const k = span(t, 0.2, 0.34) * (1 - span(t, 0.34, 0.8))
  if (k <= 0) return
  c.strokeStyle = `rgba(255, 246, 190, ${k})`
  c.lineWidth = 2.6
  c.lineCap = 'round'
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3
    const from = 9 + (1 - k) * 10
    c.beginPath()
    c.moveTo(at.x + Math.cos(a) * from, at.y + Math.sin(a) * from)
    c.lineTo(at.x + Math.cos(a) * (from + 6), at.y + Math.sin(a) * (from + 6))
    c.stroke()
  }
}
