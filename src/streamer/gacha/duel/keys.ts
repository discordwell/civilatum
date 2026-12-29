// ← and → beside his brows. They are drawn with the machine and not over it: his hand, his fist and Claude come before them.
// (Until 2026-12-29 they lay on the picture, and hid the second of two crossed fingers from whoever was new to it.)
import type { Geo } from '../draw'
import type { Side } from '../types'

/** What became of the last press, and when that was. */
export interface Press {
  side: Side
  at: number
  /** `early`: the last ball is nowhere near down, and nothing comes of it. */
  how: 'goes' | 'early'
}

const DOWN_SEC = 0.17
const SHAKES_SEC = 0.55

/** Where the key of a side stands: its middle, half its size, and an em of its letter. Over the machine's name, out of the way of his hands. */
export function keyAt(g: Pick<Geo, 'face'>, side: Side): { x: number; y: number; w: number; h: number; em: number } {
  const { x, y, r } = g.face
  const em = Math.max(14, r * 0.24)
  return { x: x + side * r * 1.45, y: Math.max(y - r * 0.79, em * 0.98), w: em * 0.875, h: em * 0.8, em }
}

export interface Keys {
  /** They stand there: he is new to it, or holds Alt. */
  on: boolean
  press: Press | null
  /** The side he has called for the ball after the one that falls: its key stays down until then. */
  kept: Side | null
}

export function paintKeys(c: CanvasRenderingContext2D, g: Geo, k: Keys, now: number, still: boolean): void {
  for (const side of [-1, 1] as const) {
    const since = k.press?.side === side && now >= k.press.at ? now - k.press.at : 9
    const kept = k.kept === side
    const shakes = k.press?.how === 'early' && !kept && since < SHAKES_SEC ? 1 - since / SHAKES_SEC : 0
    const alpha = k.on || kept ? 1 : Math.min(1, shakes * 3)
    if (alpha <= 0) continue
    const down = kept ? 1 : since < DOWN_SEC ? 1 - since / DOWN_SEC : 0
    key(c, keyAt(g, side), side, { down, lit: kept, alpha, aside: still ? 0 : Math.sin(since * 46) * shakes * 0.16 })
  }
}

function key(
  c: CanvasRenderingContext2D,
  { x, y, w, h, em }: ReturnType<typeof keyAt>,
  side: Side,
  o: { down: number; lit: boolean; alpha: number; aside: number },
): void {
  c.save()
  c.globalAlpha *= o.alpha
  c.translate(x + o.aside * em, y + o.down * 0.13 * em)
  const deep = 0.18 * em * (1 - 0.7 * o.down)
  const round = 0.32 * em
  const cap = (grow: number, foot: number): void => {
    c.beginPath()
    c.roundRect(-w - grow, -h - grow, 2 * (w + grow), 2 * (h + grow) + foot, round + grow)
  }
  // Its glow, its edge, its foot and its top.
  c.shadowColor = o.lit ? 'rgba(255, 226, 120, 0.95)' : 'rgba(255, 190, 90, 0.55)'
  c.shadowBlur = em * (o.lit ? 1.1 : 0.7) * c.getTransform().a
  c.fillStyle = '#4a0f2c'
  cap(0.09 * em, deep)
  c.fill()
  c.shadowBlur = 0
  c.shadowColor = 'transparent'
  c.fillStyle = '#b8611c'
  cap(0, deep)
  c.fill()
  const top = c.createLinearGradient(0, -h, 0, h)
  top.addColorStop(0, '#fffdf2')
  top.addColorStop(1, o.lit ? '#ffc93f' : '#ffe08a')
  c.fillStyle = top
  cap(0, 0)
  c.fill()
  // The arrow.
  c.scale(side, 1)
  c.strokeStyle = '#2a1400'
  c.lineWidth = 0.15 * em
  c.lineCap = c.lineJoin = 'round'
  c.beginPath()
  c.moveTo(-0.36 * em, 0)
  c.lineTo(0.36 * em, 0)
  c.moveTo(0.1 * em, -0.26 * em)
  c.lineTo(0.37 * em, 0)
  c.lineTo(0.1 * em, 0.26 * em)
  c.stroke()
  c.restore()
}
