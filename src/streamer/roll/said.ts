import { courseOf } from './course'
import { along } from './fall'
import { foresee, present, type Sight } from './foresee'
import { spread, TALL } from './letters'
import { clamp, ease, mix } from './math'
import { point, spotAt } from './model'
import { best, crooked, everywhere, inside, type Box, type Room, type Seen, type Shape } from './places'
import type { Look, Moment, Shot, State } from './types'
import type { V3 } from '../deadwatch/ending/mesh'

// What is written over the picture, and where: what just happened, close to where it did, THUNK, BOING; and how deep he
// falls, beside him while he does, or AGAIN, when it was a whole game. One word at a time, gone in half a second, and never
// over him, over your face, over anything else that is written there, or over the way ahead. words.tsx draws it.

/** A box smaller than this is a tile: no words there. */
export const TILE = 300

/** A word as it stands there now: how high its letters are, its middle, and the rest as CSS has it. */
export interface Shown {
  text: string
  px: number
  ink?: 'milk'
  x: number
  y: number
  turn: number
  size: number
  opacity: number
}

/** Something that stands where it happened: there it was put, and it goes by a little with the world. */
interface Stands {
  at: V3
  drift: number
  put: { x: number; y: number }
  from: { x: number; y: number }
  /** Which side of him it is on, -1 to 1 each way: it grows to there, and not over him. */
  off: { x: number; y: number }
}
interface Said extends Stands {
  text: string
  ink?: 'milk'
  /** How high its letters are, as a share of the picture, and in pixels. */
  share: number
  px: number
  tick: number
  lasts: number
  turn: number
}

/** Seconds. A big one stays a little longer. */
const LASTS = 0.5
const BIG = 0.15
/** Between two of the words for the best jumps, and how long such a jump is in the air. */
const RARE = { between: 40, air: 0.95 }
const PRAISE = ['GRATE', 'SHARP']
/**
 * Metres of the way that make a fall more than a stumble, however low it was: he sits where he has been before. Down a
 * turn of the ramps he only loses 4 m of height, and 80 of the way.
 */
const AGAIN = { from: 40, size: 0.16, lasts: 1.1 }
/** So many seconds the number stays when something has him, and so big it is as it comes down, if there is room. */
const DEEP = { stays: 1, slam: 1.28 }
/** Where it counts beside him, best first: so many times their widths and heights off. */
const BESIDE = [[1, 0], [0.8, -1], [-1, 0], [-0.8, -1], [0, -1], [0.8, 1], [-0.8, 1]] as const
/**
 * The world goes by under a word at this share of its pace: long enough to be read, and it still belongs to the place. In
 * a fall the eye goes back with him a long way, and quickly.
 */
const DRIFT = { rides: 0.4, falls: 0.12 }

/** Where he is, or where a fall has just taken him. */
const heIs = (s: State): V3 => {
  if (!s.fall) return point(courseOf(s), s.x, s.height, s.z)
  const m = along(s.fall.mouse, s.fall.time)
  return spotAt([m.turn, m.out, m.up])
}

const lastFall = (s: State) => s.falls.at(-1)?.tick ?? -1
/** Letters as high as the picture has room for: a narrow one has less. */
const letters = ({ w, h }: Room) => Math.min(h, w * 0.72)

/** The word for it, and how big: or none, for most of what happens. */
function wordFor(s: State, m: Moment): [text: string, size: number] | null {
  switch (m.kind) {
    case 'thunk':
      return m.weight > 1 ? ['THUNK', 0.115] : null
    case 'boing':
      return ['BOING', s.fall ? 0.17 : 0.125]
    case 'up':
      return ['BOING', 0.19]
    case 'honk':
      return ['HONK', s.fall ? 0.17 : 0.115]
    case 'bonk':
      return m.power > 0.4 ? ['BONK', 0.08 + 0.05 * m.power] : null
    case 'case':
      return ['BONK', 0.115]
    case 'splash':
      return ['SPLASH', 0.15]
    default:
      return null
  }
}

/** Over a gap off the thunk, high, and down again in one piece. */
function praise(s: State, m: Moment, last: number): string | null {
  if (m.kind !== 'land' || s.fall || (m.tick - s.launch) / 60 < RARE.air || m.tick - last < RARE.between * 60)
    return null
  const off = s.moments.find((k) => k.kind === 'thunk' && k.weight > 1 && k.tick === s.launch)
  if (!off || Math.abs(s.lean) > 0.35 || !courseOf(s).gaps.some((g) => off.x <= g.from && m.x >= g.to)) return null
  return PRAISE[s.thunkJumps % PRAISE.length]
}

/** How much of the picture a word takes that stands so crooked. */
const takes = (text: string, px: number, turn: number) => crooked(spread(text) * px, TALL * px, turn)
/** Where that has got to which was put there. */
const now = ({ at, put, from, drift }: Stands, on: Sight['on']) => {
  const p = on(at)
  return { x: put.x + (p.x - from.x) * drift, y: put.y + (p.y - from.y) * drift }
}

/**
 * Its middle and its size, when it should be so many times as big: its side to him stays where it is, and all of it can
 * be read. Beside your face it keeps off that too.
 */
function grown(mid: { x: number; y: number }, shape: Shape, off: Stands['off'], grow: number, room: Room) {
  const { w, h } = shape
  const at = inside(mid, shape, room)
  const { face } = room
  const level = face && at.y + h * 0.4 > face.y
  const from = level && at.x - w * 0.45 > face.x + face.w ? face.x + face.w : 0
  const to = level && at.x + w * 0.45 < face.x ? face.x : room.w
  const [x, y] = [at.x - (off.x * w) / 2, at.y - (off.y * h) / 2]
  const fits = (free: number, takes: number) => (takes > 1 ? free / takes : Infinity)
  const size = Math.min(
    grow,
    fits(x - from, (w * (1 - off.x)) / 2),
    fits(to - x, (w * (1 + off.x)) / 2),
    fits(y, (h * (1 - off.y)) / 2),
    fits(room.h - y, (h * (1 + off.y)) / 2),
  )
  return { x: x + (off.x * size * w) / 2, y: y + (off.y * size * h) / 2, size }
}

/** In at once and too big, then as it is, then gone. */
function pose(said: Said, mid: { x: number; y: number }, room: Room, age: number, calm: boolean): Shown {
  const { text, ink, px, turn, lasts, off } = said
  const grow = calm ? 1 : age < 0.06 ? mix(0.35, 1.22, age / 0.06) : 1 + 0.22 * (1 - ease((age - 0.06) / 0.09))
  const out = clamp((age - (lasts - 0.13)) / 0.13)
  const jolt = calm ? 0 : 5 * Math.sin(age * 90) * clamp(1 - age / 0.16)
  const { x, y, size } = grown(mid, takes(text, px, turn + jolt), off, grow * (1 - 0.25 * out), room)
  return { text, px, ink, x, y: y + out * 10, turn: turn + jolt, size, opacity: 1 - out }
}

/** A picture, and what a word needs of it to find its place there. */
interface Scene {
  s: State
  shot: Shot
  room: Room
  look: Look
  sees: Sight
}
/** Where there is no room for a word it is so much smaller, if that helps. */
const SMALLER = [0.85, 0.7]
/**
 * Puts something there for so many seconds, as near to a place as it can be without being in the way. `size` is how much of
 * the picture it takes with letters so many times as high as they should be.
 */
function placed(
  { s, shot, room, look, sees }: Scene,
  at: V3,
  near: { x: number; y: number },
  size: (k: number) => Shape,
  lasts: number,
  besides: Seen[],
) {
  const from = sees.on(at)
  const drift = s.fall ? DRIFT.falls : DRIFT.rides
  const life = foresee(s, shot, room, look, lasts).map(({ on, seen }) => {
    const p = on(at)
    return { goes: { x: (p.x - from.x) * drift, y: (p.y - from.y) * drift }, seen: [...seen, ...besides] }
  })
  let k = 1
  let put = best(everywhere(room), size(1), room, life, { near })
  for (const less of SMALLER) {
    if (put.hides < 1) break
    const is = best(everywhere(room), size(less), room, life, { near })
    if (is.hides < put.hides - 0.5) [k, put] = [less, is]
  }
  const { him } = sees
  const { w, h } = size(k)
  const off = {
    x: clamp((put.x - him.x - him.w / 2) / ((w + him.w) / 2), -1, 1),
    y: clamp((put.y - him.y - him.h / 2) / ((h + him.h) / 2), -1, 1),
  }
  return { at, drift, from, put, off, k }
}

/** The number, how deep he falls. */
interface Deep {
  /** Of which fall, what it says, and how high its letters are. */
  fell: number
  count: number
  px: number
  /** The tick something had him, and so many times as big it comes down there. */
  hit: number
  slam: number
  /** On which side of him it goes down with him, and where it stands after that. */
  side: number
  stands: Stands | null
  /** Where it is now. */
  box: Box | null
}

/** Says it, picture by picture. */
export function speaker() {
  let told = -1
  let praised = -1e9
  let word: Said | null = null
  /** Where the word is now. */
  let box: Box | null = null
  /** What else is written over the picture: looked at when something new comes. */
  let written: Seen[] = []
  /** The fall after which it said AGAIN. */
  let again = -1
  let deep: Deep = { fell: -1, count: 0, px: 0, hit: 0, slam: 1, side: -1, stands: null, box: null }

  function say(scene: Scene, says: Pick<Said, 'text' | 'ink' | 'share' | 'lasts' | 'turn'>, at: V3) {
    const { s, room, sees } = scene
    const { him } = sees
    const near = s.fall ? { x: him.x + him.w / 2, y: him.y + him.h / 2 } : sees.on(at)
    const px = (k: number) => Math.round(k * says.share * letters(room))
    const size = (k: number) => takes(says.text, px(k), says.turn)
    written = room.written().map((b) => [b, 8])
    const number: Seen[] = deep.stands && deep.box ? [[deep.box, 10]] : []
    const { k, ...stands } = placed(scene, at, near, size, says.lasts, [...written, ...number])
    word = { ...stands, ...says, px: px(k), tick: s.tick }
  }

  /** What has happened since the last picture. */
  function listen(scene: Scene) {
    const { s, room } = scene
    // A page that has just come up says nothing of what was before.
    if (told < 0 || told > s.moments.length) told = s.moments.length
    for (; told < s.moments.length; told++) {
      const k = s.moments[told]
      const good = praise(s, k, praised)
      if (good) praised = s.tick
      const says = good ? ([good, 0.125] as const) : wordFor(s, k)
      if (!says || room.h < TILE) continue
      const [text, share] = says
      if (word && word.share > share && (s.tick - word.tick) / 60 < 0.3) continue
      const turn = (told % 2 ? 1 : -1) * (6 + ((told * 5) % 6))
      const at = s.fall ? heIs(s) : point(courseOf(s), k.x, s.height, s.z + (k.kind === 'honk' ? 1.6 : 0.5))
      say(scene, { text, share, lasts: LASTS + (share > BIG ? 0.2 : 0), turn }, at)
    }
    const f = s.fall
    if (!f || f.kind === 'up' || f.from - f.to <= AGAIN.from || f.time < f.seat) return
    if (again === lastFall(s) || room.h < TILE) return
    again = lastFall(s)
    say(scene, { text: 'AGAIN', ink: 'milk', share: AGAIN.size, lasts: AGAIN.lasts, turn: -7 }, heIs(s))
  }

  /**
   * How deep: it counts beside him while he goes down, and stays a second where something had him. Over a whole turn of the
   * way it would say 4: that is no number for it (AGAIN).
   */
  function count(scene: Scene): Shown | null {
    const { s, room, look, sees } = scene
    const f = s.fall
    const fell = lastFall(s)
    if (f && f.kind !== 'up' && f.kind !== 'drop' && room.h >= TILE) {
      if (deep.fell !== fell) {
        const px = Math.round((0.1 + 0.09 * clamp(f.deep / 14)) * letters(room))
        deep = { fell, count: 0, px, hit: 0, slam: 1, side: -1, stands: null, box: null }
        written = room.written().map((b) => [b, 8])
      }
      const down = f.time < f.hit ? Math.min(f.deep, f.mouse[0].from[2] - along(f.mouse, f.time).up) : f.deep
      deep.count = Math.max(deep.count, Math.round(down))
      if (!deep.hit && f.time >= f.hit) deep.hit = s.tick
    }
    const age = deep.hit ? (s.tick - deep.hit) / 60 : 0
    if (!deep.count || deep.fell !== fell || age > DEEP.stays || s.tick < fell) {
      deep.stands = deep.box = null
      return null
    }
    const size = (k: number) => crooked(k * spread('−12') * deep.px, k * TALL * deep.px, 5)
    const { w, h } = size(1)
    const { him } = sees
    const [x, y] = [him.x + him.w / 2, him.y + him.h / 2]
    const rest: Seen[] = [...written, ...(box ? [[box, 10] as const] : [])]
    if (deep.hit && !deep.stands) {
      const big = (k: number) => Math.max(1, k * DEEP.slam)
      const { k, ...stands } = placed(scene, heIs(s), { x, y }, (k) => size(big(k)), DEEP.stays, rest)
      Object.assign(deep, { stands, slam: big(k) })
    }
    let to
    if (deep.stands) to = now(deep.stands, sees.on)
    else {
      const [dx, dy] = [(him.w * 1.2 + w) / 2, (him.h * 1.1 + h) / 2]
      const beside = BESIDE.map(([u, v]): [number, number] => [x + u * dx, y + v * dy])
      to = best(beside, size(1), room, [{ goes: { x: 0, y: 0 }, seen: [...sees.seen, ...rest] }], { now: deep.side })
      deep.side = to.i
    }
    deep.box = { x: to.x - w / 2, y: to.y - h / 2, w, h }
    const slam = deep.hit && !look.calm ? mix(deep.slam, 1, ease(age / 0.16)) : 1
    const is = grown(to, size(1), deep.stands?.off ?? { x: 0, y: 0 }, slam, room)
    const opacity = 1 - clamp((age - DEEP.stays + 0.15) / 0.15)
    return { ...is, text: `−${deep.count}`, ink: 'milk', px: deep.px, turn: to.x < x ? -5 : 5, opacity }
  }

  return (s: State, shot: Shot, room: Room, look: Look): { word: Shown | null; number: Shown | null } => {
    const scene: Scene = { s, shot, room, look, sees: present(s, shot, room) }
    listen(scene)
    let shown: Shown | null = null
    box = null
    if (word) {
      const age = (s.tick - word.tick) / 60
      if (age < 0 || age > word.lasts) word = null
      else {
        shown = pose(word, now(word, scene.sees.on), room, age, !!look.calm)
        const { w, h } = takes(word.text, word.px, word.turn)
        box = { x: shown.x - w / 2, y: shown.y - h / 2, w, h }
      }
    }
    return { word: shown, number: count(scene) }
  }
}
