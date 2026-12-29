import { add, hex, mix3, mul, Sink, smooth, stamp, turned, type RGB, type V3 } from '../../deadwatch/ending/mesh'
import { publishButton } from '../../roll/props/summit'
import { openRind, spin } from '../../roll/cheese'
import type { Loaded } from '../../builds/worldGame'
import { ox } from '../../world/cast'
import { himself, squash } from '../../world/land/stage'
import { TOP } from '../../world/places/heap/gate'
import { say } from '../../world/ride'
import { towerHigh } from '../../world/ride/hats'
import { newWheel } from '../../world/ride/state'
import { cloud } from '../../world/things'
import { within } from '../../deadwatch/ending/mesh'
import type { Eye, Look, Many, Shot, State, Weather, World } from '../../world/types'
import { climb, launch } from '../timing'
import { crowd, gather } from './crowd'

// The show on the island: he, who presses the button; Greg, who does not join until everybody else has; and the eye that goes
// round them. All of it by the second alone, so that a stream that was reloaded, or a script that looks at one second, has the
// same picture. The world round it lives on by its own rules.

const TAU = Math.PI * 2
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const over = (t: number, from: number, span: number) => clamp((t - from) / span)
const out = (u: number) => 1 - (1 - u) ** 3
const back = (u: number) => 1 + (u - 1) ** 2 * (2.6 * u - 1)

export interface Run { seed: number; hats: readonly string[]; names?: readonly string[] }

/** Where the eye stands round the top, in degrees from the east towards the south, at the first second and when all look at Greg. */
const ROUND = { from: 252, to: 205 }
/** He looks past the eye, so that one sees the round face of the cheese and his own. */
const FACES = (-(ROUND.to - 56) * Math.PI) / 180
/** The button is so much higher before it is pressed. */
const DOWN = 0.57

const round = (t: number): number => {
  const u = clamp((t - 0.4) / (launch.stick - 0.4))
  const deg = ROUND.from + (ROUND.to - ROUND.from) * u * (2 - u) - 5 * out(over(t, launch.toss, 2.6))
  return (deg * Math.PI) / 180
}
/** To the right in the picture, and towards the eye. */
const right = (a: number): V3 => [Math.sin(a), 0, -Math.cos(a)]
const here = (a: number): V3 => [Math.cos(a), 0, Math.sin(a)]

/** He at this second: how high over where the button ends, how flat, and whether he is in the air. */
function him(t: number): { high: number; tall: number; air: number; turn: number } {
  const u = t / launch.press
  if (u < 1) return { high: DOWN + 2.6 * (1 - u * u), tall: 1.04, air: 12, turn: 0 }
  const since = t - launch.press
  const spring = Math.exp(-since * 7) * Math.cos(since * 21)
  let high = 0, tall = 1 - 0.34 * spring * smooth(since / 0.03), air = 0, turn = 0
  // He cannot stand still: with the march, and higher the higher the number is.
  if (t > launch.count && t < launch.stick) {
    const c = climb(t), beat = c * 6
    const hop = Math.abs(Math.sin(Math.PI * (beat * 1.5 + (beat * beat) / 6)))
    high = hop * (0.25 + 1.1 * c) * smooth((launch.stick - t) / 0.16)
    air = hop > 0.12 ? 10 : 0
  }
  const thrown = over(t, launch.slam, 0.92)
  if (thrown > 0 && thrown < 1) {
    high = 4 * thrown * (1 - thrown) * 3.4
    air = 14
    turn = TAU * smooth(thrown)
  } else if (thrown === 1) tall = 1 - 0.3 * Math.exp(-(t - launch.slam - 0.92) * 8) * Math.cos((t - launch.slam - 0.92) * 22)
  return { high, tall, air, turn }
}

/** Greg, his cloud and the cheese that is left over: metres to the right and towards the eye. */
const GREG = { right: 4.05, near: 0.3, high: 1.15, cheese: 1.72 }
/** The cheese nobody sits on is down, and he lets himself go. */
const LEFT = { down: 7.95, slides: launch.slam - 0.34 }

const cheeseOf = openRind()
const cloudOf = new Sink()

export function stage({ w, create, step }: Loaded, run: Run) {
  const s: State = create(w, { seed: run.seed, bugs: [], ride: 'wheel', at: { at: TOP, yaw: FACES }, found: run.hats })
  Object.assign(s, { auto: true, held: 'launch', place: 'heap', act: null })
  const tower = towerHigh(s)
  const folk = gather(w, TOP)
  let all: ReturnType<typeof crowd> | null = null
  let many: readonly Many[] = []
  let now = 0
  if (!cloudOf.n) cloud.draw(cloudOf)

  const from = s.tick
  /** The island goes on to this second. */
  function to(t: number): State {
    now = t
    const tick = from + Math.round(t * 60)
    if (tick - s.tick > 90 || tick < s.tick) s.tick = tick - 1
    while (s.tick < tick) {
      const at = (s.tick + 1 - from) / 60
      const { high, air } = him(at)
      s.held = 'launch'
      s.ride = { ...newWheel({ at: add(TOP, [0, 1, 0], high), yaw: FACES }), turn: 2.5 + 0.1 * Math.sin(at * 2.2), air: air && s.ride.air + 1 }
      if (once(at, launch.press) || once(at, launch.slam + 0.92)) say(s, 'land', 1, TOP, 1)
      s.act = act(at)
      step(w, s, {})
    }
    return s
  }
  const once = (at: number, when: number): boolean => at >= when && at < when + 1 / 60
  function act(at: number): State['act'] {
    const since = (when: number, kind: string, where?: V3): State['act'] => ({ kind, tick: from + Math.round(when * 60), at: where })
    if (at < launch.press) return null
    if (at < 2.45) return since(0.7, 'cheer')
    if (at < 3.5) return since(2.45, 'lookUp')
    if (at < launch.stick) return null
    if (at < launch.slam) return since(launch.stick, 'point', gregAt(launch.stick).o)
    if (at < launch.toss) return since(launch.slam, 'cheer')
    return since(launch.toss, 'tada')
  }

  /** Greg on his cloud: he comes in from the side, hangs there, and slides off it. */
  function gregAt(t: number): { o: V3; cloud: V3; sat: number; on: boolean } {
    const a = round(Math.min(t, launch.stick))
    const comes = 1 - out(over(t, 3.1, 1.9))
    const bob = 0.09 * Math.sin(t * 1.9)
    const place = add(add(add(TOP, right(a), GREG.right + 11 * comes), here(a), GREG.near), [0, 1, 0], GREG.high + bob + 1.5 * comes)
    const slide = over(t, LEFT.slides, launch.slam - LEFT.slides)
    if (!slide) return { o: place, cloud: place, sat: 1, on: true }
    const seat = add(add(TOP, right(a), GREG.cheese), here(a), GREG.near)
    const o = mix3(place, add(seat, [0, 1, 0], 0.34), slide)
    const up = t - LEFT.slides
    return { o: [o[0], o[1] + 1.5 * 4 * slide * (1 - slide) * 0.5, o[2]], cloud: [place[0], place[1] + 26 * Math.max(0, up - 0.06) ** 2, place[2]], sat: 0, on: slide < 1 }
  }

  function greg(sink: Sink, t: number, shot: Shot): void {
    const a = round(Math.min(t, launch.stick))
    if (t > 3) {
      const { o, cloud: c, sat, on } = gregAt(t)
      const yaw = -(a + 0.42)
      const chews = Math.max(0, Math.sin(t * 7.5))
      const looks = t < launch.stick + 0.42 ? 0 : t < launch.slam - 0.3 ? 1 : 0
      const lands = t > launch.slam ? Math.exp(-(t - launch.slam) * 6) * Math.cos((t - launch.slam) * 20) : 0
      const hop = t > launch.slam + 0.9 ? Math.abs(Math.sin(((t - launch.slam) / 0.4) * Math.PI)) * 0.1 : 0
      ox(sink, { ...turned(add(o, [0, 1, 0], sat ? 0.62 : hop), yaw), y: [0, 1 - 0.3 * lands, 0] }, {
        sit: 1, flat: on ? 0 : 0.55, chew: chews, daisy: 1, ears: Math.max(0, Math.sin(t * 1.7) * 3 - 2),
        ...(looks ? { target: shot.at } : { look: 0.35 }),
      })
      if (c[1] < TOP[1] + 40) stamp(sink, cloudOf, turned([c[0], c[1] - 0.72, c[2]], yaw + 0.3), 0.6)
    }
    // The cheese nobody has.
    const fell = t - LEFT.down
    if (fell < -0.8) return
    const at = add(add(TOP, right(round(launch.stick)), GREG.cheese), here(round(launch.stick)), GREG.near)
    const flat = t >= launch.slam ? 0.2 : 1
    const high = fell < 0 ? -fell * 46 : 1.3 * Math.exp(-fell * 5) * Math.abs(Math.sin(fell * 9))
    const lean = 0.3 * Math.exp(-Math.max(0, fell) * 3) * Math.sin(fell * 15)
    const f = within(turned([at[0], at[1] + high + flat, at[2]], FACES + 0.35, lean), spin(2.5))
    if (flat < 1) return stamp(sink, cheeseOf, { ...turned([at[0], at[1] + 0.14, at[2]], FACES, Math.PI / 2), o: [at[0], at[1] + 0.14, at[2]] }, [1.35, 1.35, 0.3])
    stamp(sink, cheeseOf, f)
  }

  return {
    s, w, to,
    get tower() { return tower },
    greg: (t: number): V3 => add(gregAt(t).o, [0, 1, 0], 1.3),
    /** The crowd is put together bit by bit before it is needed, a few milliseconds at a time. */
    ready(ms: number): void {
      const until = performance.now() + ms
      while (!all && performance.now() < until) {
        const next = folk.next()
        if (next.done) all = crowd(w, next.value, TOP)
      }
    },
    eye(shape: number): Eye {
      return eyeAt(now, shape, tower)
    },
    look(eye: V3): Look {
      if (!all) this.ready(4)
      many = all?.(now, eye) ?? []
      return { style: 'trash', many, weather: airAt(now, w) }
    },
    more(sink: Sink): void {
      const a = round(0.5)
      publishButton(sink, turned([TOP[0], TOP[1] - 0.51, TOP[2]], Math.atan2(Math.cos(a), Math.sin(a))), 1, smooth(over(now, 0.1, launch.press - 0.1)))
    },
    him(sink: Sink, shot: Shot): void {
      const { tall, turn } = him(now)
      const start = sink.n
      s.ride.yaw = FACES + turn
      himself(sink, w, s, shot)
      s.ride.yaw = FACES
      if (Math.abs(tall - 1) > 0.004) squash(sink, start, { ...turned(s.ride.at, 0) }, [1 / Math.sqrt(tall), tall, 1 / Math.sqrt(tall)])
      greg(sink, now, shot)
    },
  }
}
export type Stage = ReturnType<typeof stage>

/** In a picture wider than this for its height he stands left of the middle, Greg and the face to his right. */
export const WIDE = 1.25
const FOV = 1.02

function eyeAt(t: number, shape: number, tower: number): Eye {
  const wide = shape >= WIDE
  const a = round(t)
  // From the foot of the cheese to the top of the tower it has so much of the picture, and the foot lies so far below its middle.
  const has = wide ? 0.56 : 0.44, foot = wide ? 0.13 : 0.1
  const per = 2 * Math.tan(FOV / 2)
  const worn = 1 - out(over(t, launch.toss + 0.1, 0.8))
  const high = 3.5 + tower * worn
  const far0 = Math.max(wide ? 9.4 : 14, high / has / per)
  const close = 1 - out(over(t, 1.85, 0.8))
  const stuck = out(over(t, launch.stick, 0.3)) * (1 - over(t, launch.slam, 0.05))
  const hit = Math.exp(-Math.max(0, t - launch.slam) * 5) * Number(t >= launch.slam)
  const end = smooth(over(t, launch.toss - 0.25, 0.95))
  const far = far0 * (1 - 0.3 * close - 0.1 * stuck + 0.16 * hit) * (1 - 0.4 * end) * (1 + 0.05 * climb(t))
  const tilt = 0.27 - 0.2 * close - 0.05 * end
  const metres = per * far // the picture is so many metres high where he stands
  const x = wide ? 0.02 + 0.13 * close : -0.08
  const aim = add(add(TOP, right(a), x * metres * Math.min(shape, 1.8) + 0.9 * stuck), [0, 1, 0], foot * metres * (1 - 0.35 * end) + 0.5 * end)
  const at = add(add(aim, here(a), far * Math.cos(tilt)), [0, 1, 0], far * Math.sin(tilt))
  return { at, aim, up: [0, 1, 0], wide: FOV }
}

interface Air { top: RGB; low: RGB; glow: RGB; shade: RGB }
const DUSK: Air = { top: hex(0x5b3fc0), low: hex(0xffb08a), glow: [1.22, 0.95, 0.8], shade: [0.66, 0.52, 0.86] }
const NIGHT: Air = { top: hex(0x1b1450), low: hex(0xb84a9a), glow: [0.86, 0.68, 0.98], shade: [0.36, 0.32, 0.64] }
const GOLD: Air = { top: hex(0xff8418), low: hex(0xffe88c), glow: [1.24, 1.1, 0.84], shade: [0.86, 0.66, 0.72] }

/** The day goes down with the counter, and at the last one the sky is of gold. */
function airAt(t: number, w: World): Partial<Weather> {
  const { top, low, glow, shade } = w.map.weather
  const mix = (a: Air, b: Air, u: number): Air => ({ top: mix3(a.top, b.top, u), low: mix3(a.low, b.low, u), glow: mix3(a.glow, b.glow, u), shade: mix3(a.shade, b.shade, u) })
  if (t >= launch.slam) return mix(NIGHT, GOLD, out(over(t, launch.slam, 0.12)))
  return mix(mix({ top, low, glow, shade }, DUSK, smooth(over(t, 3.6, 2.6))), NIGHT, smooth(over(t, 6.3, 2)))
}
void mul
void back
