import { clamp, wrap } from '../../../roll/math'
import { heightAt } from '../../solid'
import { say } from '../../ride/moments'
import { DT } from '../../ride/tuning'
import type { Car, Input, State, V3, World } from '../../types'
import { toss } from './crew'
import { DAISIES, EDGE, east, GATE, land, lane, PLATE, SHEDS, SIGN, west } from './course'
import type { Goods, Ox, Run } from './run'
import { hush, tell } from './words'

// On dry land: Greg and whoever has joined him pull. They have wishes of their own, and never take the wheel away.

export const TEAM = {
  /** The first pair stands so far before the middle of the wagon, and each next pair so much farther. */
  first: 7.1, next: 4.5, side: 1.35,
  /** Greg goes a little to the left, alone and before the others: there one sees him past the wagon, and he sees you. */
  left: [1.8, 0.7],
  /** Greg thinks for so many ticks before he goes. */
  thinks: 21,
  /** How much of the steering his wish is worth, at most; from how far he sees a daisy, and from how near he eats it. */
  wish: 0.3, sees: 34, eats: 3.6,
  /** Eating, and how long he runs after it. Ticks, seconds. */
  meal: 72, runs: 4,
}
const dir = (yaw: number): V3 => [Math.cos(yaw), 0, -Math.sin(yaw)]

/** Where the so-manieth of a team stands, and which way he goes: the first alone, then two and two, the last pair nearest to the wagon. */
export function yoke(c: Car, i: number, n: number): { x: number; z: number; yaw: number } {
  const rows = Math.ceil((n - 1) / 2) + 1
  const row = rows - 1 - Math.ceil(i / 2)
  const side = i === 0 ? 0 : i % 2 ? -1 : 1
  let [x, z, yaw] = [c.at[0], c.at[2], c.yaw]
  // Each row goes a little further round the bend.
  const step = (long: number, bend: number): void => {
    yaw -= bend
    x += Math.cos(yaw) * long
    z -= Math.sin(yaw) * long
  }
  step(TEAM.first, c.steer * 0.16)
  for (let k = 0; k < row; k++) step(TEAM.next, c.steer * 0.2)
  const s = i ? side * TEAM.side : -TEAM.left[n === 1 ? 0 : 1]!
  return { x: x + Math.sin(yaw) * s, z: z + Math.cos(yaw) * s, yaw }
}

const greg = (r: Run): Ox => r.oxen[0]!
/** Ticks he looks at you. */
export const HEARD = 110
const looksBack = (r: Run, s: State): boolean => r.heard > 0 && s.tick - r.heard < HEARD

/** The keys as the engine gets them: with what Greg wants in them. */
export function pulled(r: Run, s: State, _w: World, key: Input): Input {
  const c = s.ride as Car
  r.key = { drive: key.drive ?? 0, lean: key.lean ?? 0, jump: !!key.jump, squeak: !!key.squeak }
  // This ox gets tired in his own way.
  c.breath = 1
  c.bug.rests = 0
  const drive = key.drive ?? 0
  let out: Input = { drive, lean: key.lean ?? 0, jump: r.late > 0, squeak: false }
  if (r.now === 'road') {
    r.idle = drive || key.lean || key.jump ? 0 : r.idle + 1
    if (!r.off && drive > 0) r.off = 1
    if (r.off && r.off <= TEAM.thinks) {
      r.off++
      out.drive = 0
    }
    // Nobody holds a key: he looks back, and by and by he goes on alone.
    if (r.off && r.idle > 480 && c.v < 3) out.drive = 0.5
    const f = r.flower
    if (f?.eats) out = { ...out, drive: -0.4 * Math.sign(c.v) * (Math.abs(c.v) > 0.6 ? 1 : 0), lean: 0 }
    else {
      // With no key to say otherwise he follows the trail. He has gone here before.
      const own = f && f.t > 60 ? wish(r, c) : key.lean ? 0 : follows(r, c)
      // And far from it he has had enough of the grass, whoever steers.
      const far = clamp((Math.abs(trail(r, c).near(c.at[0], c.at[2]).u) - 15) / 9)
      out.lean = clamp(((out.lean ?? 0) + own) * (1 - far) + follows(r, c) * 1.33 * far, -1, 1)
      const { mine, lean } = narrow(c)
      out.lean += (lean - out.lean) * mine
    }
  }
  // He has turned round, and waits for you to feel it.
  if (looksBack(r, s)) out = { drive: Math.abs(c.v) > 0.5 ? -Math.sign(c.v) : 0, lean: 0 }
  // So many of them, and the wheels do not turn any more.
  if (loaded(r, s)) out = { ...out, drive: Math.abs(c.v) > 0.4 ? -0.5 : 0 }
  // On the plate they stop by themselves, the first of them before the sign.
  if (r.now === 'west') {
    const left = c.at[0] - (SIGN.x + 7 + TEAM.first + TEAM.next * Math.ceil((r.team.length - 1) / 2))
    out = { drive: c.v > Math.max(0, left * 0.8) ? (c.v > 0.4 ? -1 : 0) : left > 1 ? 0.5 : 0, lean: clamp(-Math.sin(c.yaw) * 2 + (c.at[2] - PLATE.z) * 0.05, -0.6, 0.6) }
  }
  return out
}

const lanes = { '-1': lane(-1), '1': lane(1) }
/** The trail as it goes here; round the porch on the side he is on, or on `side` (1 the right one). */
function trail(r: Run, c: Car, side: 1 | -1 = c.at[2] > 4.5 ? -1 : 1) {
  if (r.across) return west
  return c.at[0] > 200 && c.at[0] < 262 ? lanes[`${side}`] : east
}
/** The steering that keeps him on it. */
export function follows(r: Run, c: Car, side?: 1 | -1): number {
  const [x, , z] = c.at
  const t = trail(r, c, side)
  const { d, u } = t.near(x, z)
  if (Math.abs(u) > 90 || Math.abs(c.v) < 0.5) return 0
  const to = t.at(Math.min(t.long, d + 9))
  const off = wrap(Math.atan2(-(to.z - z), to.x - x) - c.yaw)
  return -clamp(off * 2.2, -1, 1) * 0.75
}

/** Where it is narrow, and half how long it is: a shed over each lane, and the gate. `porch`: the side on which there is no way past it. */
const NARROW = [...SHEDS.z.map((z) => ({ x: SHEDS.x, z, half: 5.6, porch: -Math.sign(z) })), { ...GATE, half: 0.6, porch: 0 }]
/** Beside one of them, so far from its middle, he comes past it on the outside. */
const PAST = 10
/**
 * Whoever steers: Greg does not walk into a post. The nearer it is, and the more he would hit it, the more of the steering is
 * his (`mine`, 0 to 1). Out in the open he wants nothing.
 */
function narrow(c: Car): { mine: number; lean: number } {
  const [x, , z] = c.at
  let [mine, lean] = [0, 0]
  if (Math.cos(c.yaw) > -0.2) return { mine, lean }
  for (const p of NARROW) {
    const [ahead, off] = [x - p.x - p.half, z - p.z]
    if (ahead > 40 || ahead < -2 * p.half - 3 || Math.abs(off) > PAST + 4 || NARROW.some((q) => q.x === p.x && Math.abs(z - q.z) < Math.abs(off))) continue
    // Where he comes out if he goes on like this. Too late for its door, he goes round it.
    const there = off + Math.max(0, ahead + 2 * p.half) * Math.tan(c.yaw)
    const inside = Math.abs(off) < 2.4 + Math.max(0, ahead) * 0.5 || Math.sign(off) === p.porch
    const to = inside ? 0 : Math.sign(off) * PAST
    const need = inside ? clamp((Math.max(Math.abs(off), Math.abs(there)) - 0.9) / 1.4) : clamp((PAST - Math.min(Math.abs(off), there * Math.sign(off))) / 2)
    mine = need * clamp((40 - ahead) / 18)
    lean = -clamp(wrap(Math.atan2(off - to, -clamp(ahead, 8, 16)) - c.yaw) * 2.6, -1, 1)
  }
  return { mine, lean }
}

/** stopEverySecond: from the fourth on he cannot pull it. */
export const loaded = (r: Run, s: State): boolean => s.bugs.includes('stopEverySecond') && (r.goods?.n ?? 0) > 3

/** To the daisy, as far as he may. */
function wish(r: Run, c: Car): number {
  const at = DAISIES[r.flower!.i]!
  const g = greg(r).at
  const off = wrap(Math.atan2(-(at.z - g[2]), at.x - g[0]) - c.yaw)
  return -clamp(off * 1.4, -1, 1) * TEAM.wish * (1 - 0.5 * clamp(c.v / 14))
}

export function road(r: Run, s: State, w: World, key: Required<Input>): void {
  const c = s.ride as Car
  r.gait += c.v * DT
  // He jumps when the key is let go, and the wagon a quarter of a second after him.
  if (key.jump) r.late = 15
  else if (r.late > 0) {
    if (r.late === 15) r.hopV = 5.2
    r.late--
  }
  r.hopV -= 14 * DT
  r.hop = Math.max(0, r.hop + r.hopV * DT)
  if (!r.hop) r.hopV = 0
  for (const [i, k] of r.team.entries()) {
    const o = r.oxen[k]!
    if (o.where !== 'pulls') continue
    const p = yoke(c, i, r.team.length)
    const y = heightAt(w.land, p.x, p.z)
    const beat = Math.abs(Math.sin(r.gait * 0.55 + i)) * clamp(Math.abs(c.v) / 14) * 0.35
    o.at = [p.x, (y === y ? y : c.at[1]) + r.hop + beat, p.z]
    o.yaw = p.yaw
  }
  if (r.oxen[0]!.where === 'rides') r.oxen[0]!.at = c.at
  if (c.air > 6) r.pegs.forEach((p) => { if (p.where === 'roof' && !p.h) p.v = Math.max(p.v, 1.6 + c.vy * 0.2) })
  for (const m of s.moments) if (m.tick === s.tick && (m.kind === 'land' || m.kind === 'bump')) toss(r.pegs, 0.35 + m.power)
  if (r.off === TEAM.thinks + 1) {
    r.off++
    toss(r.pegs, 0.8)
    c.dent = 0.3
    say(s, 'jerk', 2, c.at, 1, 'knock')
  }
  asked(r, s, c, key)
  title(r, s, c)
  flowers(r, s, c)
  shop(r, s, c)
  if (r.goods?.what === 'piano') slide(r, c.roll + c.steer * 0.05 * Math.abs(c.v))
}

/** E: once, and he goes faster. Twice, and he stops, and looks at who said it. */
function asked(r: Run, s: State, c: Car, key: Required<Input>): void {
  if (!key.squeak) r.squeaks = r.squeaks.map((t) => Math.abs(t))
  // The last one is below zero as long as the key is down.
  if (!key.squeak || (r.squeaks.at(-1) ?? 1) < 0 || r.now !== 'road' || !r.team.length) return
  const last = Math.abs(r.squeaks.at(-1) ?? -999)
  r.squeaks = [...r.squeaks.slice(-3), -s.tick]
  if (r.squeaks.length > 1 && s.tick - last < 300 && s.tick - r.heard > 400) {
    r.heard = s.tick
    c.push = 0
    tell(r, s, r.said.includes('heard') ? 'GREG HEARD THAT TOO.' : 'GREG HEARD YOU THE FIRST TIME.')
    r.said.push('heard')
    say(s, 'moo', 2, greg(r).at)
  } else if (s.tick - r.heard > 100) {
    c.push = Math.max(c.push, 1.6)
    say(s, 'hya', 2, greg(r).at)
  }
}

/** Whatever stands in his way flies out of it, high and to the side: the name of the game, letter by letter. */
function title(r: Run, s: State, c: Car): void {
  const [ahead, right] = [dir(c.yaw), dir(c.yaw - Math.PI / 2)]
  for (const l of s.loose) {
    const d = [l.at[0] - c.at[0], l.at[2] - c.at[2]] as const
    const known = r.kicked.includes(l.i)
    // One that will not go, or that he pushes along before him, is asked again.
    if (Math.hypot(...d) > (known ? 7.5 : 9) || Math.abs(c.v) < (known ? 0.2 : 2) || (known && s.tick % 30)) continue
    if (!known) r.kicked.push(l.i)
    r.crash ||= s.tick
    const side = d[0] * right[0] + d[1] * right[2] > 0 ? 1 : -1
    const go = Math.max(5, Math.abs(c.v))
    l.v = [ahead[0] * go * 0.9 + right[0] * side * 6.5, 9 + (l.i % 3), ahead[2] * go * 0.9 + right[2] * side * 6.5]
    l.w = [side * 2.4, 1.6 - (l.i % 2) * 3.2, side * 1.7]
    l.quiet = 0
    toss(r.pegs, 0.4)
    say(s, 'letter', known ? 1 : r.kicked.length === 1 ? 3 : 2, l.at, r.kicked.length, 'coin')
  }
}

function flowers(r: Run, s: State, c: Car): void {
  const g = greg(r).at
  const f = r.flower
  if (!f) {
    if (Math.abs(c.v) < 3 || c.push > 0 || r.now !== 'road' || r.hour >= 12 || c.at[0] > SHEDS.x - 16) return
    const i = DAISIES.findIndex((d, k) => {
      if (r.eaten.includes(k)) return false
      const [x, z] = [d.x - g[0], d.z - g[2]]
      const [ahead, far] = [x * Math.cos(c.yaw) - z * Math.sin(c.yaw), Math.hypot(x, z)]
      return far < TEAM.sees && ahead > far * 0.75
    })
    if (i < 0) return
    r.flower = { i, t: 0, eats: 0 }
    tell(r, s, r.eaten.length || r.said.includes('GREG HAS SEEN A FLOWER.') ? 'GREG HAS SEEN ANOTHER FLOWER.' : 'GREG HAS SEEN A FLOWER.')
    say(s, 'sees', 2, g, 1, 'squeak')
    return
  }
  f.t++
  const at = DAISIES[f.i]!
  const [x, z] = [at.x - g[0], at.z - g[2]]
  if (f.eats) {
    if (++f.eats > TEAM.meal) {
      r.eaten.push(f.i)
      r.said.push(`ate ${f.i}`)
      r.flower = null
      r.fuel = Math.max(r.fuel, Math.min(100, r.fuel + 15))
      c.push = TEAM.runs
      say(s, 'hya', 2, g)
      tell(r, s, 'GREG IS HAPPY.')
    }
    return
  }
  if (Math.hypot(x, z) < TEAM.eats) {
    f.eats = 1
    say(s, 'nom', 2, g, 1, 'knock')
  } else if (x * Math.cos(c.yaw) - z * Math.sin(c.yaw) < -1) {
    // Past it. He looks after it for a while.
    r.eaten.push(f.i)
    r.flower = null
    if (!r.said.includes('sad')) {
      r.said.push('sad')
      tell(r, s, 'GREG WILL REMEMBER THIS.')
    }
  }
}

const BOUGHT: Record<Goods, string> = { piano: 'YOU BOUGHT A PIANO.', barrels: 'YOU BOUGHT FOUR BARRELS.', anvil: 'YOU BOUGHT AN ANVIL.' }
/** So often he finds another last one before the pile topples, and ticks until he sells again. */
const HOLD = { more: 2, free: 11 * 60 }
/** Under a shed something falls into the wagon. */
function shop(r: Run, s: State, c: Car): void {
  if (r.goods || c.at[0] > SHEDS.x + 1 || c.at[0] < SHEDS.x - 6) {
    // stopEverySecond: and again. Reported, he shuts his shop; and nobody has to know that: a stranger stood there for 22 seconds and W did nothing (2026-12-29).
    const sells = s.bugs.includes('stopEverySecond')
    if (r.goods && r.goods.n > 1 && (!sells || (r.goods.more >= HOLD.more && s.tick - r.goods.tick >= 60))) {
      r.spilt = { tick: s.tick, n: r.goods.n - 1 }
      Object.assign(r.goods, { tick: s.tick - 60 + HOLD.free, n: 1, more: 0 })
      toss(r.pegs, 1.2)
      c.vy = 5
      say(s, 'burst', 4, c.at)
      hush(r)
      tell(r, s, sells ? 'IT ALL FALLS OFF. YOU KEEP ONE.' : 'THE MAN SHUTS HIS SHOP.')
    }
    if (r.goods && sells && r.now === 'road' && s.tick - r.goods.tick >= 60) Object.assign(r.goods, { tick: s.tick, n: Math.min(12, r.goods.n + 1) })
    if (r.goods && s.tick - r.goods.tick === 26) {
      toss(r.pegs, 1.5)
      c.dent = 1
      c.vy = -4
      const { n, what } = r.goods
      say(s, what, n > 1 ? 1 : 3, c.at, n, what === 'piano' ? 'win' : 'knock')
      if (n > 1) r.line = null
      const one = what.toUpperCase().replace(/S$/, '')
      // He has twelve. Then he looks in the back.
      if (n < 12) tell(r, s, BOUGHT[what])
      else {
        r.goods.more++
        tell(r, s, r.goods.more % 2 ? `THAT WAS THE LAST ${one}.` : `HE HAS FOUND ANOTHER ${one}.`)
      }
    }
    return
  }
  const i = SHEDS.z.findIndex((z) => Math.abs(c.at[2] - z) < 4)
  if (i < 0) return
  const what = r.round.sheds[i]!
  r.goods = { what, tick: s.tick, z: 0, v: 0, n: 1, more: 0 }
}

/** The piano goes to the lower side. */
export function slide(r: Run, tilt: number): void {
  const g = r.goods!
  g.v += (Math.sin(tilt) * 9 - g.v * 1.6) * DT
  g.z += g.v * DT
  if (Math.abs(g.z) > 1.1) {
    g.z = Math.sign(g.z) * 1.1
    g.v *= -0.25
  }
}

/** Pressed against a wall, or gone for ever: Greg takes one jump, and stands on the trail again. */
export function knowsTheWay(r: Run, s: State, key: Required<Input>): void {
  const c = s.ride as Car
  const { d, u } = trail(r, c).near(c.at[0], c.at[2])
  const pushes = key.drive > 0 && r.off > TEAM.thinks && !r.flower?.eats && !loaded(r, s) && !looksBack(r, s)
  if ((pushes && Math.abs(c.v) < 0.8) || Math.abs(u) > 55 || c.at[1] < -8) r.stuck++
  // A jerk is not the way out yet.
  else if (!pushes || Math.abs(c.v) > 3) r.stuck = 0
  // They pull it round, bit by bit, to where the trail goes on.
  if (r.stuck > 12) {
    const to = trail(r, c).at(d + 5)
    c.yaw += clamp(wrap(to.yaw - c.yaw), -0.03, 0.03)
    const [dx, dz] = [to.x - c.at[0], to.z - c.at[2]]
    const aside = clamp(dx * Math.sin(c.yaw) + dz * Math.cos(c.yaw), -1, 1) * 0.05
    c.at = [c.at[0] + Math.sin(c.yaw) * aside, c.at[1], c.at[2] + Math.cos(c.yaw) * aside]
  }
  if (r.stuck < 130) return
  r.stuck = 0
  const p = trail(r, c).at(Math.min(trail(r, c).long - 6, d + 6))
  Object.assign(c, { at: [p.x, land(p.x, p.z) + 2.5, p.z], yaw: p.yaw, v: 4, side: 0, vy: 0, roll: 0, pitch: 0, spin: [0, 0, 0] })
  tell(r, s, 'GREG KNOWS THE WAY.')
  say(s, 'hop', 3, c.at)
}

export const onPlate = (c: Car): boolean => c.at[0] < EDGE - 4
