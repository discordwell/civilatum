import { cross, dot, sub, unit } from '../../../deadwatch/ending/mesh'
import { edge } from '../../alp/height'
import { along, LONG, middle, POOL } from '../../alp/stream'
import { blot } from '../../land/blots'
import { clamp, rise } from '../../land/noise'
import type { Eye, State, V3, World } from '../../types'
import { hearer } from '../near'

// Where things are on the alp, for an ear: what is before him and what behind, where the wind goes, where the water falls, and what kind of country he is in.

export interface Placed { far: number; gain: number; pan: number; low: number | undefined; late: number }
/** As on the island (../near.ts), and what is behind one's back is a little duller: so one hears that it is there. */
export function placed(s: State, eye?: Eye | null): (at: V3, far: number) => Placed {
  const here = hearer(s, eye), me = s.fall ? s.fall.him.at : s.ride.at
  const ahead = eye ? unit(sub(eye.aim, eye.at)) : ([Math.cos(s.ride.yaw), 0, -Math.sin(s.ride.yaw)] as V3)
  return (at, far) => {
    const p = here(at, far), to = sub(at, me), back = p.far > 4 ? clamp(-dot(to, ahead) / p.far) : 0
    return back > 0.05 ? { ...p, gain: p.gain * (1 - 0.2 * back), low: Math.min(p.low ?? 20000, 7500 - 4300 * back) } : p
  }
}
/** How far to the right a direction lies as one looks now, -1 to 1: for what is so far away that it has no place. `round`: degrees from the east over the south. */
export function side(s: State, eye: Eye | null | undefined, round: number): number {
  const right = eye ? unit(cross(sub(eye.aim, eye.at), eye.up)) : ([Math.sin(s.ride.yaw), 0, Math.cos(s.ride.yaw)] as V3), a = (round * Math.PI) / 180
  return clamp(Math.cos(a) * right[0] + Math.sin(a) * right[2], -1, 1)
}

/** The wave of wind that goes over the grass there now, 0 to 1: the very one that lays it down in the picture (draw/alp/glsl.ts, `blown`). */
export function gustAt(x: number, z: number, sec: number): number {
  const u = (blot(0)(x / 83 - sec * 0.031, z / 83 - sec * 0.019) - 0.5) * 1.35 + 0.5, v = (blot(1)(x / 27 - sec * 0.067, z / 27 - sec * 0.041) - 0.5) * 1.35 + 0.5
  return rise(0.4, 0.82, clamp(u) * 0.64 + clamp(v) * 0.42)
}

/** What a country sounds like: how much of each there is in it, 0 to 1. */
export interface Country {
  /** Grass that rustles, air that goes by, and room: nothing for a kilometre. */
  grass: number; wind: number; room: number
  /** Needles far overhead; insects in the grass; those who come to flowers; what sings over open land. */
  spruces: number; crickets: number; bees: number; larks: number
}
export type Voices = keyof Country
const OPEN: Country = { grass: 0.8, wind: 0.5, room: 0, spruces: 0, crickets: 0.9, bees: 0.35, larks: 0.9 }
const COUNTRY: Readonly<Record<string, Partial<Country>>> = {
  yard: { grass: 0.12, wind: 0.22, crickets: 0.4, bees: 0.2, larks: 0.6 }, hut: { grass: 0, wind: 0.6, crickets: 0.3, bees: 0.1, larks: 0.6 }, garden: { grass: 0.35, wind: 0.3, crickets: 0.7, bees: 1, larks: 0.7 },
  hens: { grass: 0.2, wind: 0.3, crickets: 0.45, bees: 0.15, larks: 0.6 }, edge: { grass: 0.6, wind: 0.5, room: 0.35, crickets: 0.4, bees: 0.2, larks: 0.45 }, brook: { grass: 0.4, wind: 0.35, crickets: 0.5, larks: 0.5 },
  tree: { grass: 0.7, wind: 0.4, crickets: 0.8, bees: 0.8, larks: 0.6 }, meadow: { grass: 1, wind: 0.6, crickets: 1, bees: 0.6, larks: 1 }, rocks: { grass: 0.25, wind: 1, room: 0.45, crickets: 0.12, bees: 0.1, larks: 0.4 },
  // One comes in, and everything stops.
  wood: { grass: 0.03, wind: 0.07, spruces: 1, crickets: 0, bees: 0, larks: 0.06 },
}
/** Metres over which one country goes over into the next. */
const SEAM = 22
export function countryAt(w: World, [x, y, z]: V3, land: number): Country {
  const out = { ...OPEN }
  for (const p of w.map.places) {
    const own = COUNTRY[p.id]
    if (!own) continue
    const k = 1 - rise(0, SEAM, Math.hypot(Math.max(0, Math.abs(x - p.x) - p.rx), Math.max(0, Math.abs(z - p.z) - p.rz)))
    if (k > 0) for (const id of Object.keys(own) as Voices[]) out[id] += (own[id]! - out[id]) * k
  }
  // Who stands high up, on a ridge or a wire, is in the wind; and where the land ends there is nothing else.
  const brink = 1 - rise(3, 34, edge(x, z)), high = rise(8, 40, y - land), room = Math.max(brink, 0.75 * high)
  out.room = Math.max(out.room, room)
  out.wind = Math.max(out.wind, 0.8 * high)
  for (const id of ['grass', 'crickets', 'bees'] as const) out[id] *= 1 - 0.75 * Math.max(high, 0.7 * brink)
  out.larks *= 1 - 0.7 * brink
  return out
}

/** The brook, by ear: where it falls over stones, how loud that is, and where it stands in pools and talks. Of two lines, from the spring and from the fall down (alp/stream.ts). */
interface Water { at: V3; loud: number }
let water: { steps: Water[]; pools: Water[] } | null = null
function brookByEar(): { steps: Water[]; pools: Water[] } {
  if (water) return water
  const steps: Water[] = [], pools: Water[] = []
  for (const run of [0, 1] as const) for (let i = 3; i < LONG[run]; i += 6) {
    const a = middle(run, i - 3), b = middle(run, i + 3), m = middle(run, i), falls = a.y - b.y
    // What goes over the edge falls out of hearing.
    if (falls > 0.7) steps.push({ at: [m.x, m.y, m.z], loud: 0.35 + 0.65 * clamp(falls / 4) })
    else pools.push({ at: [m.x, m.y, m.z], loud: 0.5 + 0.5 * clamp((9 - m.wide) / 5) })
  }
  return (water = { steps, pools })
}
/** Many that say the same, as one: how loud they are together, and from which side. */
export interface Sum { gain: number; pan: number; low: number }
const summed = (list: readonly Water[], here: ReturnType<typeof placed>, me: V3, far: number): Sum => {
  let [all, pan, near, low] = [0, 0, 0, 1200]
  for (const { at, loud } of list) {
    if (Math.abs(at[0] - me[0]) > 170 || Math.abs(at[2] - me[2]) > 170) continue
    const p = here(at, far), k = (p.gain * loud) ** 2
    all += k
    pan += k * p.pan
    if (k > near) (near = k), (low = p.low ?? 20000)
  }
  return { gain: Math.sqrt(all), pan: all ? pan / all : 0, low }
}
/** `spray` is the fall. Where a bank or a hill is in between one hears less of it; that is why it comes round the corner so suddenly. */
export function waterAt(here: ReturnType<typeof placed>, me: V3): { step: Sum; pool: Sum; fall: Sum } {
  const { steps, pools } = brookByEar(), p = here([POOL.x, POOL.y + 3, POOL.z - POOL.r * 0.7], 0.32)
  return { step: summed(steps, here, me, 0.05), pool: summed(pools, here, me, 0), fall: { gain: 1.25 * p.gain, pan: p.pan, low: p.low ?? 20000 } }
}
/** He is on the brook's gravel, and in its water. */
export function gravelAt(x: number, z: number): 'gravel' | 'washed' | null {
  const [a, b] = [along(0, x, z), along(1, x, z)], n = a.d - a.wide < b.d - b.wide ? a : b
  return n.d < n.wide + 0.6 ? 'washed' : n.d < n.wide + 4 ? 'gravel' : null
}
