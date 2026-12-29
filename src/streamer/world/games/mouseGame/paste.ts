import { box, hex, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { bricks } from '../../places/plate/bricks'
import { slab, TOP } from '../../places/plate/ground'
import { say } from '../../ride/moments'
import type { State, World } from '../../types'
import { follow, sendTo, tk } from './arrow'
import { MID } from './plan'
import type { Round } from './round'
import type { Rules } from './rules'
import { airborne, hop, shy, stepShy, type Shy } from './shy'

// Round two, Paste: one green thing. Have it, and there are two more. Whoever races after them never gets one: who creeps up, or drives
// it into a corner, does.

const pale: RGB = hex(0xc9cfd8), step: RGB = hex(0xd6dbe3)
const FIELD = { x0: -56, x1: 56, z0: 195, z1: 291 } as const
const HIGH = 2.1, HALF = 4
const BLOCKS: readonly (readonly [number, number])[] = [[0, MID], [-40, MID - 20], [-40, MID + 20], [40, MID - 20], [40, MID + 20]]
/** Where they are pasted, two at a time: in the open. Up on the blocks a scripted person fell 19 times and was not done after four minutes. */
const SPOTS: readonly V3[] = [[16, TOP, 246], [28, TOP, 266], [-24, TOP, 248], [-10, TOP, 274], [16, TOP, 280]]
const NEED = SPOTS.length
/** It minds him from here if he is faster than this; and after so many hops it has to breathe, in ticks. */
const FEAR = { near: 6.5, fast: 4, hops: 2, breath: 340 }

interface Pasting { queue: { at: V3; tick: number }[]; from: V3; hops: number[]; tired: number[] }
const mine = (r: Rules): Pasting => r.more as Pasting

export const paste: Round = {
  news: 'paste',
  start: { at: [0, TOP, 287], yaw: Math.PI / 2 },
  lay(site) {
    slab(site, FIELD, TOP, pale)
    for (const [x, z] of BLOCKS) {
      bricks(site, [x - HALF, TOP, z - HALF], [x + HALF, TOP + HIGH, z + HALF], pale)
      // Stairs on the south side, seven of them.
      for (let i = 0; i < 6; i++) bricks(site, [x - 2, TOP, z + HALF + i * 1.3], [x + 2, TOP + HIGH - 0.3 * (i + 1), z + HALF + (i + 1) * 1.3], step)
    }
    for (const [x, z] of [BLOCKS[1], BLOCKS[3]]) {
      // From the middle one to the two behind it, a hand under the tops.
      const [dx, dz] = [x, z - MID]
      const long = Math.hypot(dx, dz)
      const yaw = Math.atan2(-dz, dx)
      const f = turned([x / 2, TOP + HIGH - 0.16, MID + dz / 2], yaw)
      site.draw((s) => box(s, f, [long / 2 - 3.2, 0.15, 1], step), { solid: true, floor: 'wood' })
    }
  },
  begin(r) {
    r.need = NEED
    r.greens = [shy(SPOTS[0], [])]
    r.more = { queue: [], from: SPOTS[0], hops: SPOTS.map(() => 0), tired: SPOTS.map(() => 0) } satisfies Pasting
  },
  step(r, s, w) {
    const m = mine(r)
    r.greens.forEach((g, i) => {
      flees(m, g, i, s, w, r.pace)
      if (!stepShy(g, s, 0)) return
      const left = NEED - r.greens.length - m.queue.length
      for (let k = 0; k < Math.min(2, left); k++) m.queue.push({ at: SPOTS[r.greens.length + m.queue.length], tick: 0 })
      m.from = g.at
      if (left > 0) {
        if (!r.arrow.shown) r.arrow.tip = [g.at[0] + 12, g.at[1] + 18, g.at[2] - 10]
        sendTo(r.arrow, s, 0.55)
      }
      if (r.greens.every((q) => q.faint) && !m.queue.length && r.greens.length === NEED) r.won = s.tick
    })
    pastes(r, m, s)
  },
  bot(r, s) {
    const at = s.ride.at
    // One after the other as they came, so that he does not waver between two.
    const next = r.greens.find((g) => !g.faint)
    if (!next) return { to: [at[0], 0, at[2]] }
    const far = Math.hypot(next.at[0] - at[0], next.at[2] - at[2])
    // Up there by its stairs, which begin here: with room enough he swings onto their middle line, or first he goes south of them for a run-up.
    const foot = next.at[2] + HALF + 7.8
    const off = at[0] - next.at[0]
    if (next.at[1] > TOP + 1 && at[1] < TOP + 0.2 && !(Math.abs(off) < 1.7 && at[2] > next.at[2] && at[2] < foot)) {
      if (at[2] > foot + 2 + Math.abs(off) * 1.3) return { to: [next.at[0], 0, at[2] - 5], slow: Math.abs(off) > 1 }
      return { to: [next.at[0] + (at[2] < foot + 3 && Math.abs(off) < 10 ? Math.sign(off || 1) * 10 : 0), 0, foot + 17] }
    }
    return { to: next.at, slow: far < 9 }
  },
}

/** First it copies the one that lies there, then it puts the new ones down. */
function pastes(r: Rules, m: Pasting, s: State): void {
  const a = r.arrow
  const next = m.queue[0]
  if (!next) {
    if (a.shown && !r.won && s.tick - a.tk > 40) {
      if (s.tick - a.tk === 41) sendTo(a, s, 0.9)
      if (follow(a, s, [a.from[0] + 20, a.from[1] + 26, a.from[2] - 26])) a.shown = false
    }
    return
  }
  if (!m.from[1]) {
    if (!follow(a, s, [next.at[0], next.at[1] + 2.4, next.at[2]])) return
    tk(a, s, 'paste')
    r.greens.push(shy(next.at, [], s.tick))
    say(s, 'plop', 2, next.at, 0.7, 'green')
    m.queue.shift()
    sendTo(a, s, 0.6)
    return
  }
  if (!follow(a, s, [m.from[0], m.from[1] + 1.4, m.from[2]])) return
  tk(a, s, 'copy')
  m.from = [0, 0, 0]
  sendTo(a, s, 0.7)
}

/** All of a green thing has room there: no plank, stair or block goes through it. */
const fits = (w: World, x: number, y: number, z: number): boolean =>
  [-1.1, 1.1].every((a) => [-1.1, 1.1].every((b) => Math.abs((w.solid.under(x + a, y + 2.4, z + b)?.y ?? Infinity) - y) < 0.3))

/** It hops off to where he is not, as long as there is somewhere; and twice in a row, then it has no breath left. */
function flees(m: Pasting, g: Shy, i: number, s: State, w: World, pace: number): void {
  if (g.faint || airborne(g, s) || s.fall || s.tick < g.born + 20) return
  if (m.hops[i] >= FEAR.hops) {
    if (s.tick - m.tired[i] > FEAR.breath / pace) m.hops[i] = 0
    return
  }
  const { at, yaw, v } = s.ride
  const [dx, dz] = [g.at[0] - at[0], g.at[2] - at[2]]
  const far = Math.hypot(dx, dz)
  if (far > FEAR.near || Math.abs(v) < FEAR.fast || (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * v < 0) return
  const away = Math.atan2(dz, dx)
  for (const turn of [0, 0.5, -0.5, 1, -1]) {
    const [x, z] = [g.at[0] + Math.cos(away + turn) * 7.5, g.at[2] + Math.sin(away + turn) * 7.5]
    if (x < FIELD.x0 + 2 || x > FIELD.x1 - 2 || z < FIELD.z0 + 2 || z > FIELD.z1 - 2) continue
    const y = w.solid.under(x, g.at[1] + 2.5, z)?.y
    if (y === undefined || !fits(w, x, y, z)) continue
    hop(g, s, [x, y, z], 30, 2.4)
    m.hops[i]++
    m.tired[i] = s.tick
    return
  }
}
