import { clamp, wrap } from '../world/ride/tuning'
import { steer } from '../world/isle/steer'
import { lettersOf, place, slot, TITLE, type Stand, type Title } from '../world/places/plate/letters'
import { ROW } from '../world/places/plate/title'
import { along, LONG, whereOn } from '../world/places/ring/road'
import type { Eye, Input, Spot, State, V3, World } from '../world/types'

// How the page begins. He is rolling along the ring road already, all by himself, and his own title stands across it. He looks round at you, and that is
// why he does not see it. Behind it lies the road that sings. The first key, finger or stick, whenever it comes, and he is yours: the eye swings round
// behind him, and nothing stops.

/** How far a picture is on its way from upright to lying: 0 a phone in one hand, 1 a laptop. */
const lying = (shape: number): number => clamp((shape - 0.65) / 0.75)
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
/** Metres along the ring from the plate's crossing: where he is in the first picture, and where the title stands. The planks begin at 40. All of it has to be
 * in the first picture: upright, from farther away. */
const from = (shape: number): number => mix(-9, 3, lying(shape)), STANDS = 31
/** Metres to the right of the road's middle: past his cheek one reads all of it. Upright it stands over his head. */
const aside = (shape: number): number => mix(-0.5, 5.4, lying(shape))
const SPEED = 8
/** Seconds until he looks round at you; metres before the title at which he looks ahead again, and it is too late; seconds in which the eye goes over to him. */
const LOOKS = 0.95, LATE = 5.5, OVER = 1.15

/** How the eye stood to him when he was woken. Beside the state and not in it: the run is the same whoever looks on. */
const stood = new WeakMap<Film, Pose>()

export interface Film {
  /** The tick of the first key, 0 while nobody plays. */
  woke: number
  /** What whoever plays has found out (Hints.tsx). */
  went?: boolean
  leaned?: boolean
  jumped?: boolean
}
/** An eye, as one goes round him: so far round to his right from straight behind, so far away, so much higher than his feet; how far beside him and over his feet it looks,
 * and how far past him; and how wide. */
interface Pose { aside: number; back: number; up: number; right: number; high: number; ahead: number; wide: number }

const spotAt = (s: number, side = 0): Spot => {
  const { x, z, yaw } = along(s, side)
  return { at: [x, 90, z], yaw }
}
/** Where a new run begins: on the road, with the world under him. */
export function start(w: World, shape: number): Spot {
  const spot = spotAt(from(shape))
  return { ...spot, at: [spot.at[0], w.solid.under(spot.at[0], 30, spot.at[2])?.y ?? 6, spot.at[2]] }
}

export function begin(s: State, w: World, shape: number): Film {
  Object.assign(s.ride, { v: SPEED })
  const { at, yaw } = spotAt(STANDS, aside(shape))
  const stand: Stand = { at: [at[0], w.solid.under(at[0], 30, at[2])?.y ?? 5, at[2]], look: yaw + Math.PI }
  s.cast[TITLE] = { row: ROW.map((_, k) => k), fly: [], hit: 0, again: 0, self: false, big: 0, way: [0, 0, -1], stand } satisfies Title
  for (const [k, i] of lettersOf(w).entries()) {
    const { at, q } = slot(stand, k)
    place(s, i, at, q)
  }
  s.auto = true
  return { woke: 0 }
}

const hit = (s: State): number => (s.cast[TITLE] as Title | undefined)?.hit ?? 0

/** What he does by himself: the ring road, as far as it sings. Null: from here on anybody who knows the island. */
export function hands(s: State): Input | null {
  const at = whereOn(s.ride.at[0], s.ride.at[2])
  const d = at.s > LONG - 60 ? at.s - LONG : at.s
  if (d > 96 || Math.abs(at.side) > 8) return null
  const late = !!hit(s) || d > STANDS - LATE
  if (!late && s.tick > LOOKS * 60 && !s.act) s.act = { kind: 'look', tick: s.tick }
  if (late && s.act?.kind === 'look') s.act = null
  const to = along(d + 9)
  return steer(s, [to.x, 0, to.z], SPEED + 0.6)
}

const ease = (u: number): number => u * u * (3 - 2 * u)
const blend = (a: Pose, b: Pose, u: number): Pose => Object.fromEntries((Object.keys(a) as (keyof Pose)[]).map((k) => [k, k === 'aside' ? a[k] + wrap(b[k] - a[k]) * u : mix(a[k], b[k], u)])) as unknown as Pose

/** Near behind him and low: his face when he looks round, and what he should have looked at. */
const TITLE_SHOT: Pose = { aside: 0.5, back: 6.4, up: 1.5, right: 2.6, high: 2.6, ahead: 4, wide: 0.84 }
const UP_TITLE: Pose = { aside: 0.2, back: 8.6, up: 4.3, right: 0.9, high: 4, ahead: 4, wide: 1.12 }
/** Beside him, while the road sings: on his left, where the sun is behind us and the mountain behind him. */
const SONG: Pose = { aside: -1.15, back: 9.5, up: 2.2, right: 0, high: 3.2, ahead: 2.6, wide: 0.84 }
const UP_SONG: Pose = { aside: -1, back: 11, up: 3.6, right: 0.4, high: 3, ahead: 0.6, wide: 1 }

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
export function eye(m: Film, s: State, own: Eye, shape: number): Eye | null {
  if (s.fall || s.rail || s.held) return null
  const yaw = face(s)
  if (m.woke) {
    const u = (s.tick - m.woke) / 60 / OVER
    const from = stood.get(m)
    if (u >= 1 || !from) return null
    return eyeAt(s, blend(from, posed(s, own, yaw), ease(u)), yaw)
  }
  const now = shot(s, posed(s, own, yaw), shape)
  return now && eyeAt(s, now, yaw)
}
function shot(s: State, own: Pose, shape: number): Pose | null {
  const title = blend(UP_TITLE, TITLE_SHOT, lying(shape)), song = blend(UP_SONG, SONG, lying(shape))
  const t = (s.tick - hit(s)) / 60
  if (!hit(s)) return s.tick > 60 * 9 ? null : title
  if (t < 5.6) return blend(title, song, ease(clamp((t - 0.35) / 2.2)))
  return t < 7.6 ? blend(song, own, ease((t - 5.6) / 2)) : null
}
/** Somebody plays. */
export function wake(m: Film, s: State, own: Eye | null, shape: number): void {
  m.woke = Math.max(1, s.tick)
  const now = own && shot(s, posed(s, own, face(s)), shape)
  if (now) stood.set(m, now)
  s.auto = false
  if (s.act?.kind === 'look') s.act = null
}
