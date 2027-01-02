import type { CSSProperties } from 'react'
import { add, atIn, smooth, turned, type V3 } from '../../deadwatch/ending/mesh'
import { progress } from '../../builds/titles/frame'
import type { Loaded } from '../../builds/worldGame'
import { bones, directs } from '../../world/alp/folk/greg'
import type { GregPose } from '../../world/alp/folk/shapes/ox'
import { HOURS, lightAt } from '../../world/alp/hours'
import { GREG } from '../../world/alp/places/meadow/plan'
import { UPRIGHT } from '../../world/hero/rolls'
import { diceOf } from '../../world/ride/dice'
import { heightAt } from '../../world/solid'
import type { Act, Eye, Look, MapDef, State, Style, World } from '../../world/types'
import { launch } from '../timing'

// The finished game is seen for the first time: eight and a half seconds in which nobody says anything, in three pictures, cut hard, and it is a day. At sunrise, as low as a beetle among the flowers over the abyss, and his
// wheel rolls through the picture. A little later, along the edge of the alp, the sea of clouds under him. In the evening he stands on Greg's neck, looks at the peak, and then at us. All of it is the real game: its places, its
// hours, its ox. `director` says for each second of the show who is where, and from where one looks.

export interface Shown { s: State; eye: Eye; look: Look }
type Director = (t: number, /** The same seconds, but these go on while the show waits for its button. */ life: number, /** How much wider than high the picture is that one sees of it, and the window in which it is. */ shape: number, window?: number) => Shown
export const REVEALS: { map: () => Promise<MapDef>; style: Style; director: (w: World, create: Loaded['create']) => Director } = {
  map: () => import('../../world/alp/map').then((m) => m.alp),
  style: 'alp',
  director,
}

const RAD = Math.PI / 180, UP = [0, 1, 0] as V3
/** Towards somewhere: in degrees from the east over the south, as the sun's are (alp/hours.ts), and over the horizon. */
const towards = (round: number, high: number): V3 => [Math.cos(high * RAD) * Math.cos(round * RAD), Math.sin(high * RAD), Math.cos(high * RAD) * Math.sin(round * RAD)]
/** As wide as a window mostly is. The pictures are composed for that, and for one that is higher than it is wide, or not much broader: there the streamer's face would lie over him. */
const BROAD = 16 / 9, TALL = 1.55
/** From `a` to `b` while it goes from `from` on for so many seconds, slow at both ends. */
const glides = (t: number, from: number, long: number, a: number, b: number): number => a + (b - a) * smooth(progress(t, from, long))

/** How one looks at a point: which way, and up; from how many metres; how high the picture is, in radians; and where in it that point is, 0 to 1 from the left and from above. `x` is that of a broad picture. In a wider one
 * there is more on both sides of it. */
interface View { round: number; up: number; far: number; wide: number; x: number; y: number }
function sees(p: V3, { round, up, far, wide, x, y }: View, shape: number): Pick<Eye, 'at' | 'aim' | 'up' | 'wide'> {
  const half = Math.tan(wide / 2), at = add(p, towards(round, up), -far)
  const way = towards(round - Math.atan((x - 0.5) * 2 * half * Math.min(shape, BROAD)) / RAD, up - Math.atan((0.5 - y) * 2 * half) / RAD)
  return { at, aim: add(at, way, 20), up: UP, wide }
}

/** One of the three: where he is, which way he goes and how fast, what he does; and the eye. */
interface Picture { at: V3; round: number; v: number; turn: number; act?: Act | null; acting?: State['acting']; eye: Eye }
type Scene = { /** From when on. */ from: number; hour: number; /** The tick it begins with, whatever the show has waited for until then: the clouds go by it. */ tick: number; /** Where everybody is awake. */ place: V3; shows: (t: number, shape: number, s: State, window: number) => Picture }

function director(w: World, create: Loaded['create']): Director {
  const scenes = [near(w), wide(w), both(w)].map((scene) => {
    const s = create(w, { seed: 3, bugs: [], ride: 'wheel', at: { at: scene.place, yaw: 0 }, found: [] }), hour = lightAt(scene.hour)
    Object.assign(s, { auto: true, gear: { head: 'helmet' }, night: hour.night })
    for (const a of w.actors) if (Math.hypot(a.at[0] - scene.place[0], a.at[2] - scene.place[2]) < (a.wakes ?? 120)) s.cast[a.id] = a.begin(diceOf(s.seed, a.id))
    return { ...scene, s, hour }
  })
  let last: (typeof scenes)[number] | null = null, waited = 0
  return (t, life, shape, window = shape) => {
    let on = scenes[0]!
    for (const scene of scenes) if (t >= scene.from) on = scene
    const { s, hour, shows } = on, cut = on !== last
    last = on
    if (cut) waited = life - t
    s.tick = on.tick + Math.floor((life - waited - Math.max(on.from, launch.over)) * 60)
    const { at, round, v, turn, act = null, acting, eye } = shows(t, shape, s, window), { ride } = s
    Object.assign(ride, { at, yaw: -round * RAD, v, turn })
    s.act = act
    s.acting = acting
    return { s, eye: { both: true, talk: 0, ...eye }, look: { hour, cut } }
  }
}

// ---- the first: near

/** Among the bellflowers at the edge; behind them there are only clouds, and the sun. */
const BELLS = [33, 206.4] as const
/** He comes by so many metres before the lens, this way and so fast: from farther off and towards it, so that one sees all of him first, his helmet too, and then hardly more than his wheel. */
const COMES = { far: 3.3, round: -97, v: 6 }
function near(w: World): Scene {
  const ground = (x: number, z: number, up: number): V3 => [x, heightAt(w.land, x, z) + up, z]
  const way = towards(COMES.round, 0), by = add(ground(...BELLS, 0), towards(44, 0), COMES.far)
  return {
    from: -Infinity, hour: HOURS.sunrise, tick: 1950, place: ground(...BELLS, 0),
    shows(t, shape) {
      const along = (t - launch.passes) * COMES.v, at = ground(by[0] + way[0] * along, by[2] + way[2] * along, 0)
      // The lens goes a hand's breadth aside, no more: what is near moves before what is far.
      const from = add(ground(...BELLS, 0.8), towards(130, 0), glides(t, launch.over, launch.rides - launch.over, 0.35, -0.25))
      return {
        at, round: COMES.round, v: COMES.v, turn: UPRIGHT + along,
        eye: { at: from, aim: add(from, towards(shape < TALL ? 50 : 46, 7), 20), up: UP, wide: shape < TALL ? 1.1 : 0.75, soft: 1.6, on: add(from, towards(42, 6), 3.8) },
      }
    },
  }
}

// ---- the second: wide

/** He rides down the edge of the alp, above the clouds: from so far on, this line, so fast (Codex's, 2027-01-01: two hands had made this scene, and this is the better one of its three pictures). */
const EDGE = { from: 102, z: 198, v: 7.6 } as const
function wide(w: World): Scene {
  const turf = (x: number): V3 => [x, heightAt(w.land, x, EDGE.z), EDGE.z]
  return {
    from: launch.rides, hour: 0.04, tick: 2100, place: turf(EDGE.from - 8),
    shows(t, shape) {
      const since = t - launch.rides, along = EDGE.v * since, at = turf(EDGE.from - along), narrow = smooth((1.4 - shape) / 0.95), round = 62 + 12 * narrow
      // The grass runs by, the peak hardly moves.
      const from = add(add(add(at, towards(round, 0), -24.5), towards(round + 90, 0), (4.8 - 1.1 * since) * Math.min(1, shape / TALL)), UP, 7.2)
      return {
        at, round: 180, v: EDGE.v, turn: 2 + along,
        eye: { at: from, aim: add(from, towards(round, -3.6 + narrow), 20), up: UP, wide: 0.94 + 0.14 * narrow, soft: 0.16, on: at },
      }
    },
  }
}

// ---- the last: he and Greg

/** Where he stands on Greg, behind the strap: along him, and to his right. What is solid of Greg lies so far inside of his skin (ox.ts, `gregSolid`). */
const STANDS = [1, 0.9] as const, SKIN = 0.16
/** The great peak (draw/alp/peaks.ts). */
const PEAK = towards(82, 16)
/** He has heard somebody. */
const TURNS = launch.both + 1.1
/** So long it takes him to turn round. What he does comes in nine ticks (hero/cue.ts): that is a start, and here nobody is startled. */
const SLOW = 0.45
/** One mouthful, in seconds: as he chews where he lies (folk/greg.ts). */
const CHEWS = 0.9
function both(w: World): Scene {
  // Beside the neck there is nothing under him, though from where the lens stands it looks as if there were (2027-01-01: he had hung in the air).
  const ox = turned(GREG.at, GREG.yaw), over = atIn(ox, [STANDS[0], 24, STANDS[1]]), back = (w.solid.under(...over)?.y ?? GREG.at[1] + 17.6) + SKIN - GREG.at[1]
  return {
    // At this minute a great cloud stands behind the shoulder of the peak (alp/clouds.ts), and the snow burns while the two of them still have the sun.
    from: launch.both, hour: 0.67, tick: 12_000, place: GREG.at,
    shows(t, shape, s, window) {
      // In an upright window he stands on Greg's head, and stays there while the page comes back round a broad picture; in a broad one he is only there on the shop's page, and that comes when one sees the page from its edge.
      const now = s.tick / 60, u = now / CHEWS, tall = Math.min(shape, window) < TALL, hears = progress(t, TURNS - 0.15, 0.25) * (1 - progress(t, TURNS + 1.1, 0.7))
      // Round along his own shoulder, to whoever stands on his neck; and he has seen it all before.
      const pose: GregPose = {
        turn: 2.88 + 0.02 * Math.sin(now * 0.7), nod: (tall ? 0.3 : 0.36) + 0.02 * Math.sin(now * 0.9), lids: 0.4, breath: Math.sin(now * 1.1),
        chew: Math.max(0, Math.sin(u * Math.PI * 2)), slide: Math.sin(u * Math.PI * 2 - 0.9), earL: 0.75 - 1.1 * smooth(hears), earR: 0.15 * Math.sin(now * 0.8), hang: 0.15,
      }
      directs(s, pose)
      const poll = bones(pose)[2], on = tall ? add(poll, [0.3, 1.4, 0]) : [STANDS[0], back + 0.12 * pose.breath!, STANDS[1]] as V3, at = atIn(ox, on)
      const looks: Act = { kind: 'lookUp', tick: -900, at: add(at, PEAK, 300) }, since = Math.max(0, t - TURNS), turns: Act = { kind: 'look', what: 'glad', tick: s.tick - 9 * Math.min(1, since / SLOW) - 60 * Math.max(0, since - SLOW) }
      const nears = glides(t, launch.both, 3.4, 1.6, 0)
      // From a phone's shape to the shop's without a step.
      const slim = 1 - smooth((shape - 0.5) / 0.35)
      const view: View = tall
        ? { round: 68, up: 4, far: 21 + nears, wide: 0.56 + 0.18 * slim, x: 0.47 + 0.06 * slim, y: 0.35 + 0.07 * slim }
        : { round: 80, up: 4.8, far: 19.5 + nears, wide: 0.44, x: Math.max(0.675, 0.065 + 1.06 / shape), y: 0.616 + 0.03 * smooth((BROAD - shape) / 0.2) }
      return {
        // (So that one can read what stands on his cheese.)
        at, round: 125, v: 0, turn: 7.6, ...(t < TURNS ? { act: looks, acting: { seen: looks, from: null, tick: -900 } } : { act: turns, acting: { seen: turns, from: looks, tick: turns.tick } }),
        eye: { ...sees(add(at, [0, 2, 0]), view, shape), soft: 1.2, on: add(at, [0, 2.2, 0]) },
      }
    },
  }
}

/** Its title, as it has it itself (games/alp/Over.tsx), in the clear sky left of Greg's horn: nothing on it any more that one could peel off. `high`: how many times the height of the sheet the window has (LaunchShow.tsx). */
export function Title({ t, high }: { t: number; high: number }) {
  if (t < launch.title || t > launch.back + 0.4) return null
  const k = progress(t, launch.title, 0.7), goes = progress(t, launch.back, 0.3), tall = BROAD / high < TALL
  // On a phone it has all the sky over him to itself; where the window is nearly square the horn comes up on the right.
  const slim = smooth((high - 1.8) / 1.4)
  return <p className="st-title" data-tall={tall || undefined} style={{ '--high': high, letterSpacing: `${0.14 + 0.04 * smooth(k)}em`, opacity: smooth(k) - goes, ...(tall && { fontSize: 84 + 54 * slim, left: `${31 + 19 * slim}%` }) } as CSSProperties}>BIG CHEESE</p>
}
