// What one of those in the office does with himself, for the picture: how far he sits, where he looks, what his hands do with
// his ticket. When the board rings they all look up, then at their tickets, and all but one are disappointed. Worked out from
// the match alone, so a look only draws it. Pure.
import { poseOf, seated } from './bodies'
import type { Ghoul } from './bodies'
import type { DeadwatchState } from './engine'
import type { Point3 } from './map'
import { BOARDS } from './office'
import { CLAP_SEC, FLIP_SEC } from './queue'

export interface Manner {
  /** 1 on the bench, 0 on his feet. */
  seat: number
  /** Where his eyes are, and how much his head has turned there; `sag`: how far the head hangs and the back with it. */
  gaze: { at: Point3; u: number }
  sag: number
  /** His hands lie in his lap, round the ticket; one of them holds it up over his head; it points at the board. */
  fold: number
  raise: number
  point: number
  /** He claps, his hands over his head and the ticket between his teeth: how far they are up, and how far apart, 0 to 1. */
  clap?: { up: number; apart: number }
  /** Up before his turn, on the tips of his toes, the ticket before his face. */
  sly: number
}

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)
const ease = (x: number): number => clamp01(x) ** 2 * (3 - 2 * clamp01(x))
/** Up over `a` seconds from `from`, down over `b` seconds from `to`. */
const during = (t: number, from: number, to: number, a = 0.22, b = 0.3): number => Math.min(ease((t - from) / a), 1 - ease((t - to) / b))

/** Seconds he looks at the board, and then at his ticket. */
const BOARD_SEC = 0.62
const TICKET_SEC = 0.75
/** Seconds one who was hit before his turn looks at whoever did it, and points at the board. */
const HURT_SEC = 2.4

export function mannerOf(s: DeadwatchState, g: Ghoul, now: number): Manner | null {
  const q = s.queue
  const { ticket } = g
  if (!q || !ticket || g.diedAt !== null) return null
  const p = poseOf(g, now)
  const seat = seated(g, p.u)
  const own = g.look * 7 % 1
  if (g.act === 'come') return { seat, gaze: { at: BOARDS.hall, u: 0 }, sag: 0.15, fold: 0.5 + 0.5 * seat, raise: 0, point: 0, sly: 0 }
  const board = g.z < BOARDS.hall.z ? BOARDS.hall : BOARDS.desk
  const paper: Point3 = { x: p.hips.x + 0.3 * Math.sin(g.yaw), y: p.hips.y + 0.12, z: p.hips.z - 0.3 * Math.cos(g.yaw) }
  const eye: Point3 = { x: s.player.x, y: 1.62, z: s.player.z }
  if (ticket.up !== null) {
    const since = now - ticket.up
    const busy = g.act === 'swing' || g.act === 'recover' || g.act === 'climb' || g.act === 'reel'
    if (ticket.sly) return { seat, gaze: { at: eye, u: 0.4 }, sag: 0.35, fold: 0, raise: 0, point: 0, sly: ease((since - 0.6) / 0.5) }
    const reads = during(since, -1, 0.5)
    const raise = busy ? 0 : ease((since - 0.75) / 0.35)
    return { seat, gaze: reads > 0.4 ? { at: paper, u: reads } : { at: eye, u: 0.7 * ease((since - 0.6) / 0.3) }, sag: 0.3 * reads, fold: Math.min(seat, 1 - raise), raise, point: 0, sly: 0 }
  }
  // The ding is heard sooner by some.
  const lag = 0.24 * own
  const up = q.board.at + 0.08 + lag
  const read = q.board.at + FLIP_SEC + BOARD_SEC * (0.6 + 0.4 * own) + lag
  const looksUp = during(now, up, read)
  const looksDown = during(now, read, read + TICKET_SEC)
  const sigh = during(now, read + TICKET_SEC - 0.1, read + TICKET_SEC + 0.35, 0.2, 0.9)
  // Between numbers a third of them doze, the others look at nothing.
  const dozes = own > 0.66 ? ease((now - read - TICKET_SEC - 1) / 2.5) : 0
  const hurt = during(now - g.hitAt, 0.18, HURT_SEC, 0.15, 0.4)
  const sly = q.sly && s.ghouls.find((x) => x.id === q.sly!.id)
  const near = sly ? ease((4.5 - Math.hypot(sly.x - g.x, sly.z - g.z)) / 2) : 0
  const base: Manner = { seat, gaze: { at: paper, u: 0.25 + 0.35 * own }, sag: 0.25 + 0.3 * sigh + 0.75 * dozes, fold: 1, raise: 0, point: 0, sly: 0 }
  const claps = during(now, q.caughtAt + 0.25 + lag, q.caughtAt + CLAP_SEC + 0.5 * own)
  if (claps > 0 && hurt <= 0) return { ...base, gaze: { at: eye, u: 0.8 * claps }, sag: 0, clap: { up: claps, apart: 0.5 + 0.5 * Math.sin(now * (15 + 5 * own) + 9 * own) } }
  if (hurt > 0) return { ...base, gaze: { at: eye, u: hurt }, sag: 0, fold: 1 - 0.8 * hurt, point: during(now - g.hitAt, 0.7, HURT_SEC - 0.2, 0.25, 0.4) }
  // Somebody walks about among them with a gun: one looks, and says nothing.
  const close = ease((2.7 - Math.hypot(eye.x - g.x, eye.z - g.z)) / 0.8)
  // Nobody gets up. Whose is it? Then something in the corner moves.
  const pot = s.ghouls.find((x) => x.plant)
  const wonders = pot ? during(now - pot.ticket!.up!, 1.15 + lag, 4 + 2 * own, 0.35, 0.8) : 0
  if (pot && wonders > 0) return { ...base, gaze: { at: { x: pot.x, y: 1.3, z: pot.z }, u: wonders }, sag: 0 }
  if (looksUp > 0.02 && looksUp >= looksDown) return { ...base, gaze: { at: board, u: looksUp }, sag: base.sag * (1 - looksUp) }
  if (sly && near > 0) return { ...base, gaze: { at: { x: sly.x, y: 1.5, z: sly.z }, u: near }, sag: 0 }
  if (close > 0) return { ...base, gaze: { at: eye, u: close }, sag: base.sag * (1 - close) }
  if (looksDown > 0.02) return { ...base, gaze: { at: paper, u: Math.max(base.gaze.u, looksDown) } }
  return base
}
