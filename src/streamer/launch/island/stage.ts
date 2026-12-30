import { add, hex, mix3, Sink, smooth, turned, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import type { Loaded } from '../../builds/worldGame'
import { publishButton } from '../../roll/props/summit'
import { hero } from '../../world/hero'
import { squash } from '../../world/land/stage'
import { say } from '../../world/ride'
import { towerHigh } from '../../world/ride/hats'
import { newWheel } from '../../world/ride/state'
import type { Eye, Look, Shot, State, Weather, World } from '../../world/types'
import { climb, launch } from '../timing'
import { FACES, near, out, over, right, round, shaken, TAU, TOP } from './beats'
import { confetti, cork, drivers, hatPart, rings, rockets, sunburst, wedges } from './burst'
import { crowd, gather } from './crowd'
import { backOf, greg, gregAt, left } from './greg'
import { mice, pile } from './mice'

// The show on the island: he presses the button he has rolled towards for days, and whoever watches comes to play. All of it is
// worked out from the second alone, so that a stream that was reloaded has the same picture; only the world round it, and how his
// hats sway, go on by their own rules.

export interface Run { seed: number; hats: readonly string[]; names?: readonly string[] }

/** The button is so much higher before it is pressed. */
const DOWN = 0.57
/** Seconds of the jump out of which he comes down on it, and of the one that Greg gives him. */
const THROWN = 0.95

/** He at this second: how high over where the button ends, how tall, ticks in the air, and how far he has turned. */
export function him(t: number, tower: number): { high: number; tall: number; air: number; turn: number } {
  if (t < launch.press) return { high: DOWN + 1.7 * (1 - (t / launch.press) ** 2), tall: 1.05, air: 12, turn: 0 }
  const lands = t < launch.slam ? t - launch.press : t - launch.slam - THROWN
  const tall = lands < 0 ? 1 : 1 - 0.32 * shaken(lands, 21, 7)
  if (t > launch.count && t < launch.stick) {
    // With the march, and higher the higher the number is; with a tower on his head not quite as high.
    const c = climb(t), beat = c * 6
    const hop = Math.abs(Math.sin(Math.PI * (beat * 1.5 + (beat * beat) / 6))) * smooth((launch.stick - t) / 0.16)
    return { high: (hop * (0.25 + 1.1 * c)) / (1 + 0.12 * tower), tall, air: hop > 0.15 ? 10 : 0, turn: 0 }
  }
  const u = over(t, launch.slam, THROWN)
  if (u > 0 && u < 1) return { high: (4 * u * (1 - u) * 2.6) / (1 + 0.12 * tower), tall, air: 14, turn: TAU * smooth(u) }
  return { high: 0, tall, air: 0, turn: 0 }
}

export function stage({ w, create, step }: Loaded, run: Run) {
  const s: State = create(w, { seed: run.seed, bugs: [], ride: 'wheel', at: { at: TOP, yaw: FACES }, found: run.hats })
  Object.assign(s, { auto: true, held: 'launch', place: 'heap', act: null, names: run.names?.filter((name) => name.length < 10) }) // a longer one would lie behind the title
  const tower = towerHigh(s)
  const worn = s.hats, comes = gather(w, TOP)
  let all: ReturnType<typeof crowd> | null = null
  let now = 0, begun = false, made = 0
  /** The tick at which it began. The island's own clock only goes on: where a script jumps to another second, this one moves. */
  let from = s.tick

  /** One tick of the island: he where he is then, and what he does. */
  function tick(): void {
    const t = (s.tick + 1 - from) / 60
    const just = (when: number): boolean => t >= when && t < when + 1 / 60
    const { high, air } = him(t, tower)
    const flown = t >= launch.toss
    if (just(launch.press) || just(launch.slam + THROWN)) say(s, 'land', 1, TOP, 1)
    s.held = 'launch'
    s.ride = { ...newWheel({ at: add(TOP, [0, 1, 0], high), yaw: FACES }), turn: 2 + 0.1 * Math.sin(t * 2.2), air: air && s.ride.air + 1, v: 0.3 }
    s.act = does(t)
    s.gear = { head: flown ? 'bare' : 'helmet' }
    if (flown === s.hats.length > 0) Object.assign(s, { hats: flown ? [] : worn, sway: flown ? [] : worn.map(() => [0, 0]), swayV: flown ? [] : worn.map(() => [0, 0]) })
    step(w, s, {})
  }
  function does(t: number): State['act'] {
    const since = (when: number, kind: string, at?: V3): State['act'] => ({ kind, tick: from + Math.round(when * 60), at })
    if (t < launch.press) return null
    if (t < 2.4) return since(0.7, 'cheer')
    if (t < launch.stick) return null
    if (t < launch.slam) return since(launch.stick, 'point', add(gregAt(launch.stick), [0, 1, 0], 1))
    return t < launch.toss ? since(launch.slam, 'cheer') : since(launch.toss, 'tada')
  }

  return {
    /** The island goes on to this second. */
    to(t: number): State {
      now = t
      const since = Math.round(t * 60)
      if (from + since - s.tick > 90 || from + since < s.tick || !begun) from = s.tick + 1 - since
      begun = true
      while (s.tick < from + since) tick()
      return s
    },
    eye: (shape: number): Eye => eyeAt(now, shape, tower),
    look(eye: V3): Look {
      // The crowd is put together bit by bit, before it is needed.
      for (const until = performance.now() + 3; !all && performance.now() < until;) {
        const next = comes.next()
        if (next.done) all = crowd(w, next.value, TOP)
      }
      if (all && made < worn.length) hatPart(worn[made++]!)
      return { style: 'trash', many: all?.(now, eye), weather: airAt(now, w), blaze: now < launch.slam ? 0 : out(over(now, launch.slam, 0.12)) }
    },
    more(sink: Sink, shot: Shot): void {
      const a = round(0.4)
      publishButton(sink, turned([TOP[0], TOP[1] - 0.51, TOP[2]], Math.atan2(Math.cos(a), Math.sin(a))), 1, smooth(over(now, 0.1, launch.press - 0.1)))
      rings(sink, now)
      sunburst(sink, now)
      wedges(sink, now)
      confetti(sink, now, shot)
      rockets(sink, now, shot)
      if (now < launch.stick) mice(sink, s, now, backOf(now), shot)
    },
    him(sink: Sink, shot: Shot): void {
      const { tall, turn } = him(now, tower)
      const start = sink.n
      s.ride.yaw = FACES + turn
      const top = hero(sink, s, w, shot)
      s.ride.yaw = FACES
      if (now >= launch.reveal) drivers(sink, s, now, top)
      if (Math.abs(tall - 1) > 0.004) squash(sink, start, turned(s.ride.at, 0), [1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall)])
      left(sink, now)
      const crown = greg(sink, now, shot)
      cork(sink, now, worn, crown)
      // With the line round it that these have, or they would be behind him and Greg wherever they stand.
      if (now < launch.stick) pile(sink, s, now)
    },
  }
}

/** In a picture wider than this for its height he stands left of the middle, Greg and the face to his right. */
export const WIDE = 1.25
const FOV = 1.02

/** From the foot of the cheese to the top of the tower it takes `has` of the picture's height, the foot lies `foot` of it below the middle, and he
 * stands so many of its heights to the left; nearer than `far` metres the eye does not come. At first the title is beside him and not over
 * him, and then he goes up to where the counter leaves him room. */
interface Framed { has: number; foot: number; left: number; far: number }
const FRAMES: Record<'wide' | 'tall', { first: Framed; then: Framed }> = {
  wide: { first: { has: 0.74, foot: 0.32, left: -0.095, far: 7.7 }, then: { has: 0.55, foot: 0.125, left: 0.02, far: 10.4 } },
  tall: { first: { has: 0.58, foot: 0.13, left: -0.08, far: 10.7 }, then: { has: 0.44, foot: 0.1, left: -0.08, far: 14.4 } },
}

/** Round the top, low and near while he comes down, then up and back; in at the end, to see who sits on his head. */
export function eyeAt(t: number, shape: number, tower: number): Eye {
  const wide = shape >= WIDE
  const a = round(t), per = 2 * Math.tan(FOV / 2)
  const { first, then } = FRAMES[wide ? 'wide' : 'tall']
  const close = 1 - out(over(t, 1.85, 0.8))
  const now = (k: keyof Framed): number => then[k] + (first[k] - then[k]) * close
  const he = 3.9 + tower * (1 - out(over(t, launch.toss + 0.15, 0.9)))
  const { high: up, tall } = him(t, tower), top = up + he * Math.max(1, tall)
  // When Greg throws him up it goes back as far as his topmost hat needs it.
  const far0 = Math.max(now('far'), he / now('has') / per, t < launch.slam ? 0 : top / (0.48 + now('foot')) / per)
  const stuck = out(over(t, launch.stick, 0.3)) * (1 - over(t, launch.slam, 0.05))
  const hit = t < launch.slam ? 0 : Math.exp(-(t - launch.slam) * 5)
  const end = smooth(over(t, launch.toss - 0.3, 1.1))
  // To look at Greg he need not see all of the tower.
  const greg = Math.min(far0, wide ? 10.8 : 14.4)
  const far = (far0 + (greg * 0.92 - far0) * stuck) * (1 + 0.16 * hit) * (1 - 0.34 * end) * (1 + 0.05 * climb(t))
  const tilt = 0.29 - 0.22 * close - 0.04 * end
  const high = per * far // so many metres of the picture stand over each other where he is
  const foot = now('foot') - (wide ? 0.06 : 0.03) * stuck
  const x = (now('left') + (wide ? 0.05 * end : 0)) * high * Math.min(shape, 1.8)
  // While he comes down on the button, and springs, it looks up to that hat.
  const above = t < launch.count ? Math.max(0, top - (0.47 + foot) * high) : 0
  const y = foot * high * (1 - 0.7 * end) + (1.6 - 0.2 * end) * end + above
  const aim = add(add(TOP, right(a), x + (wide ? 1.1 : 0.6) * stuck), [0, 1, 0], y)
  const at = add(add(aim, near(a), far * Math.cos(tilt)), [0, 1, 0], far * Math.sin(tilt))
  return { at, aim, up: [0, 1, 0], wide: FOV }
}

interface Air { top: RGB; low: RGB; glow: RGB; shade: RGB }
const DUSK: Air = { top: hex(0x5b3fc0), low: hex(0xffb08a), glow: [1.22, 0.95, 0.8], shade: [0.66, 0.52, 0.86] }
const NIGHT: Air = { top: hex(0x1f1760), low: hex(0xc04f9e), glow: [0.92, 0.74, 1], shade: [0.42, 0.38, 0.7] }
/** Under the lamp: the rest of it lies in the dark (LaunchShow.tsx). */
const LAMP: Air = { top: hex(0x3b2a86), low: hex(0xd06aa8), glow: [1.3, 1.16, 0.92], shade: [0.7, 0.58, 0.74] }
/** Gold before him and rose high up, so that the paper and the beams stand out from it. */
const GOLD: Air = { top: hex(0xff2f7d), low: hex(0xffb52b), glow: [1.3, 1.16, 0.92], shade: [0.66, 0.5, 0.72] }

/** The day goes down with the counter, and at the last one the sky is of gold. */
function airAt(t: number, w: World): Partial<Weather> {
  const { top, low, glow, shade } = w.map.weather
  const mix = (a: Air, b: Air, u: number): Air => ({ top: mix3(a.top, b.top, u), low: mix3(a.low, b.low, u), glow: mix3(a.glow, b.glow, u), shade: mix3(a.shade, b.shade, u) })
  if (t >= launch.slam) return mix(NIGHT, GOLD, out(over(t, launch.slam, 0.12)))
  const falls = mix(mix({ top, low, glow, shade }, DUSK, smooth(over(t, 3.6, 2.6))), NIGHT, smooth(over(t, 6.3, 2)))
  return mix(falls, LAMP, over(t, launch.stick, 0.16))
}
