import { clamp, wrap } from '../world/ride/tuning'
import { steer } from '../world/isle/steer'
import { lettersOf, place, slot, TITLE, type Stand, type Title } from '../world/places/plate/letters'
import { ROW } from '../world/places/plate/title'
import { along, LONG, whereOn } from '../world/places/ring/road'
import type { Eye, Input, Spot, State, V3, World } from '../world/types'

// How the page begins. He is rolling along the ring road already, all by himself, and his own title stands across it. He looks round at you, and that is
// why he does not see it. Behind it lies the road that sings. The first key, finger or stick, whenever it comes, and he is yours: the eye swings round
// behind him, and nothing stops.

/** Metres along the ring from the plate's crossing: where he is in the first picture, and where the title stands. The planks begin at 40. */
const FROM = 3, STANDS = 31
/** Metres to the right of the road's middle: past his cheek one reads all of it. */
const ASIDE = 4.4
const SPEED = 8
/** Seconds: he looks round at you, and ahead again when it is too late; the eye goes over to him. */
const LOOKS = { from: 1.1, till: 3.3 }, OVER = 1.15

export interface Film {
  /** The tick of the first key, 0 while nobody plays. */
  woke: number
  /** How the eye stood to him when he was woken. */
  from?: Pose
}
/** An eye, as one goes round him: so far round to his right from straight behind, so far away, so much higher than his feet; how far beside him and over his feet it looks,
 * and how far past him; and how wide. */
interface Pose { aside: number; back: number; up: number; right: number; high: number; ahead: number; wide: number }

const spotAt = (s: number, side = 0): Spot => {
  const { x, z, yaw } = along(s, side)
  return { at: [x, 90, z], yaw }
}
/** Where a new run begins: on the road, with the world under him. */
export function start(w: World): Spot {
  const spot = spotAt(FROM)
  return { ...spot, at: [spot.at[0], w.solid.under(spot.at[0], 30, spot.at[2])?.y ?? 6, spot.at[2]] }
}

export function begin(s: State, w: World): Film {
  Object.assign(s.ride, { v: SPEED })
  const { at, yaw } = spotAt(STANDS, ASIDE)
  const stand: Stand = { at: [at[0], w.solid.under(at[0], 30, at[2])?.y ?? 5, at[2]], look: yaw + Math.PI }
  s.cast[TITLE] = { row: ROW.map((_, k) => k), fly: [], hit: 0, again: 0, self: false, big: 0, way: [0, 0, -1], stand } satisfies Title
  for (const [k, i] of lettersOf(w).entries()) {
    const { at, q } = slot(stand, k)
    place(s, i, at, q)
  }
  return { woke: 0 }
}

const hit = (s: State): number => (s.cast[TITLE] as Title | undefined)?.hit ?? 0

/** What he does by himself: the ring road, as far as it sings. Null: from here on anybody who knows the island. */
export function hands(s: State): Input | null {
  const at = whereOn(s.ride.at[0], s.ride.at[2])
  const d = at.s > LONG - 60 ? at.s - LONG : at.s
  if (d > 96 || Math.abs(at.side) > 8) return null
  const t = s.tick / 60
  if (!hit(s) && t > LOOKS.from && t < LOOKS.till && !s.act) s.act = { kind: 'look', tick: s.tick }
  if (s.act?.kind === 'look' && (hit(s) || t >= LOOKS.till)) s.act = null
  const to = along(d + 9)
  return steer(s, [to.x, 0, to.z], SPEED + 0.6)
}

const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const ease = (u: number): number => u * u * (3 - 2 * u)
const blend = (a: Pose, b: Pose, u: number): Pose => Object.fromEntries((Object.keys(a) as (keyof Pose)[]).map((k) => [k, k === 'aside' ? a[k] + wrap(b[k] - a[k]) * u : mix(a[k], b[k], u)])) as unknown as Pose

/** Near behind him and low: his face when he looks round, and what he should have looked at. */
const TITLE_SHOT: Pose = { aside: 0.5, back: 6.4, up: 1.5, right: 2.6, high: 2.6, ahead: 4, wide: 0.84 }
/** Beside him, while the road sings: on his left, where the sun is behind us and the mountain behind him. */
const SONG: Pose = { aside: -1.15, back: 9.5, up: 2.2, right: 0, high: 3.2, ahead: 2.6, wide: 0.84 }

const face = (s: State): number => (s.ride.kind === 'wheel' ? along(whereOn(s.ride.at[0], s.ride.at[2]).s + 1).yaw : s.ride.yaw)
/** An eye as a pose round him, and back. */
function posed(s: State, e: Eye, yaw: number): Pose {
  const [x, y, z] = s.ride.at
  const back = Math.hypot(e.at[0] - x, e.at[2] - z)
  const [f, r]: [V3, V3] = [[Math.cos(yaw), 0, -Math.sin(yaw)], [Math.sin(yaw), 0, Math.cos(yaw)]]
  const d = [e.aim[0] - x, e.aim[2] - z] as const
  return { aside: wrap(Math.atan2(z - e.at[2], e.at[0] - x) - yaw + Math.PI), back, up: e.at[1] - y, right: d[0] * r[0] + d[1] * r[2], high: e.aim[1] - y, ahead: d[0] * f[0] + d[1] * f[2], wide: e.wide }
}
function eyeAt(s: State, p: Pose, yaw: number): Eye {
  const [x, y, z] = s.ride.at
  const a = yaw + Math.PI + p.aside
  const [f, r]: [V3, V3] = [[Math.cos(yaw), 0, -Math.sin(yaw)], [Math.sin(yaw), 0, Math.cos(yaw)]]
  return { at: [x + Math.cos(a) * p.back, y + p.up, z - Math.sin(a) * p.back], aim: [x + f[0] * p.ahead + r[0] * p.right, y + p.high, z + f[2] * p.ahead + r[2] * p.right], up: [0, 1, 0], wide: p.wide, on: [x, y + 2, z] }
}

/** The eye of the film; null where his own is as good. */
export function eye(m: Film, s: State, own: Eye): Eye | null {
  if (s.fall || s.rail || s.held) return null
  const yaw = face(s)
  if (m.woke) {
    const u = (s.tick - m.woke) / 60 / OVER
    if (u >= 1 || !m.from) return null
    return eyeAt(s, blend(m.from, posed(s, own, yaw), ease(u)), yaw)
  }
  const now = shot(s, posed(s, own, yaw))
  return now && eyeAt(s, now, yaw)
}
function shot(s: State, own: Pose): Pose | null {
  const t = (s.tick - hit(s)) / 60
  if (!hit(s)) return s.tick > 60 * 9 ? null : TITLE_SHOT
  if (t < 5.6) return blend(TITLE_SHOT, SONG, ease(clamp((t - 0.35) / 2.2)))
  return t < 7.6 ? blend(SONG, own, ease((t - 5.6) / 2)) : null
}
/** Somebody plays. */
export function wake(m: Film, s: State, own: Eye | null): void {
  m.woke = Math.max(1, s.tick)
  const now = own && shot(s, posed(s, own, face(s)))
  if (now) m.from = now
  s.auto = false
  if (s.act?.kind === 'look') s.act = null
}
