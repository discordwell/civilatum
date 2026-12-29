import { clamp, wrap } from '../../../roll/math'
import { heightAt } from '../../solid'
import { frameOf } from '../../ride/cars'
import { say } from '../../ride/moments'
import { DT } from '../../ride/tuning'
import type { Car, Input, State, V3, World } from '../../types'
import { toss } from './crew'
import { DAISIES, EDGE, SHEDS } from './map'
import type { Ox, Run } from './run'
import { tell } from './words'

// On dry land: Greg and whoever has joined him pull. They have wishes of their own, and never take the wheel away.

export const TEAM = {
  /** The first pair stands so far before the middle of the wagon, and each next pair so much farther. */
  first: 7.1, next: 4.5, side: 1.35,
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
  const s = side * (n === 1 ? 0 : TEAM.side)
  return { x: x + Math.sin(yaw) * s, z: z + Math.cos(yaw) * s, yaw }
}

const greg = (r: Run): Ox => r.oxen[0]!

/** The keys as the engine gets them: with what Greg wants in them. */
export function pulled(r: Run, s: State, _w: World, key: Input): Input {
  const c = s.ride as Car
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
    else if (f && f.t > 60) out.lean = clamp((out.lean ?? 0) + wish(r, c), -1, 1)
  }
  if (r.now === 'west') out = { drive: c.v > 0.4 ? -0.35 : 0, lean: 0 }
  return out
}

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
  if (c.air > 6) r.pegs.forEach((p) => { if (p.where === 'roof' && !p.h) p.v = Math.max(p.v, 1.6 + c.vy * 0.2) })
  for (const m of s.moments) if (m.tick === s.tick && (m.kind === 'land' || m.kind === 'bump')) toss(r.pegs, 0.35 + m.power)
  if (r.off === TEAM.thinks + 1) {
    r.off++
    toss(r.pegs, 0.8)
    c.dent = 0.3
    say(s, 'jerk', 2, c.at)
  }
  flowers(r, s, c)
  shop(r, s, c)
  if (r.goods?.what === 'piano') slide(r, c.roll + c.steer * 0.05 * Math.abs(c.v))
}

function flowers(r: Run, s: State, c: Car): void {
  const g = greg(r).at
  const f = r.flower
  if (!f) {
    if (Math.abs(c.v) < 3 || c.push > 0 || r.now !== 'road' || r.hour >= 12) return
    const i = DAISIES.findIndex((d, k) => {
      if (r.eaten.includes(k)) return false
      const [x, z] = [d.x - g[0], d.z - g[2]]
      const [ahead, far] = [x * Math.cos(c.yaw) - z * Math.sin(c.yaw), Math.hypot(x, z)]
      return far < TEAM.sees && ahead > far * 0.75
    })
    if (i < 0) return
    r.flower = { i, t: 0, eats: 0 }
    tell(r, s, r.eaten.length || r.said.includes('GREG HAS SEEN A FLOWER.') ? 'GREG HAS SEEN ANOTHER FLOWER.' : 'GREG HAS SEEN A FLOWER.')
    say(s, 'sees', 2, g)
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
      r.fuel = Math.min(100, r.fuel + 15)
      c.push = TEAM.runs
      say(s, 'hya', 3, g)
      tell(r, s, 'GREG IS HAPPY.')
    }
    return
  }
  if (Math.hypot(x, z) < TEAM.eats) {
    f.eats = 1
    say(s, 'nom', 2, g)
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

/** Under a shed something falls into the wagon. */
function shop(r: Run, s: State, c: Car): void {
  if (r.goods || c.at[0] > SHEDS.x + 1 || c.at[0] < SHEDS.x - 6) {
    if (r.goods && s.tick - r.goods.tick === 26) {
      toss(r.pegs, 1.5)
      c.dent = 1
      c.vy = -4
      say(s, r.goods.what, 3, c.at)
      tell(r, s, r.goods.what === 'piano' ? 'YOU BOUGHT A PIANO.' : 'YOU BOUGHT FOUR BARRELS.')
    }
    return
  }
  const what = Math.abs(c.at[2] - SHEDS.z[1]) < Math.abs(c.at[2] - SHEDS.z[0]) ? 'piano' : 'barrels'
  r.goods = { what, tick: s.tick, z: 0, v: 0 }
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

export const onPlate = (c: Car): boolean => c.at[0] < EDGE - 4
/** Where he sits. */
export const wagonOf = (s: State) => frameOf(s.ride as Car)
export { dir }
