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
import { titled } from './titled'

// Round two, Paste: one green thing. Have it, and there are two more. Whoever races after them never gets one: who creeps up, or drives
// it into a corner, does.

const pale: RGB = hex(0xc9cfd8), step: RGB = hex(0xd6dbe3)
const FIELD = { x0: -56, x1: 56, z0: 195, z1: 291 } as const
const HIGH = 2.1, HALF = 4
const BLOCKS: readonly (readonly [number, number])[] = [[0, MID], [-40, MID - 20], [-40, MID + 20], [40, MID - 20], [40, MID + 20]]
const up = (i: number): V3 => [BLOCKS[i][0], TOP + HIGH, BLOCKS[i][1]]
/** Where they are pasted, two at a time. */
const SPOTS: readonly V3[] = [[16, TOP, 246], up(3), [-20, TOP, 226], up(0), up(2)]
const NEED = SPOTS.length
/** It minds him from here if he is faster than this; and after so many hops it has to breathe, in ticks. */
const FEAR = { near: 6.5, fast: 4, hops: 3, breath: 260 }

interface Pasting { queue: { at: V3; tick: number }[]; from: V3; hops: number[]; tired: number[] }
const mine = (r: Rules): Pasting => r.more as Pasting

export const paste: Round = {
  news: 'now with paste',
  start: { at: [0, TOP, 287], yaw: Math.PI / 2 },
  lay(site) {
    slab(site, FIELD, TOP, pale)
    titled(site, [5, TOP, 273], Math.PI / 2, paste.news)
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
    const left = r.greens.filter((g) => !g.faint)
    const next = left.sort((a, b) => Math.hypot(a.at[0] - at[0], a.at[2] - at[2]) - Math.hypot(b.at[0] - at[0], b.at[2] - at[2]))[0]
    if (!next) return { to: [at[0], 0, at[2]] }
    const far = Math.hypot(next.at[0] - at[0], next.at[2] - at[2])
    // Up there by its stairs: first to a point well before them, then in a line.
    const foot = next.at[2] + 18
    const lined = Math.abs(at[0] - next.at[0]) < 1.6 && at[2] > next.at[2] && at[2] < foot + 1 && Math.cos(s.ride.yaw - Math.PI / 2) > 0.5
    if (next.at[1] > TOP + 1 && at[1] < TOP + 0.2 && !lined) {
      const off = Math.hypot(at[0] - next.at[0], at[2] - foot - 3)
      // Round to the south of it first, whichever side he comes from.
      return at[2] < foot ? { to: [next.at[0] + (at[0] < next.at[0] ? -9 : 9), 0, foot + 5] } : { to: [next.at[0], 0, foot + 0.5], slow: off < 6 }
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

/** It hops off to where he is not, as long as there is somewhere; and three times in a row, then it has no breath left. */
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
    if (y === undefined) continue
    hop(g, s, [x, y, z], 30, 2.4)
    m.hops[i]++
    m.tired[i] = s.tick
    return
  }
}
