// node node_modules/tsx/dist/cli.mjs src/streamer/world/ride/calm.check.ts [ride 0-5] [second]: how calm the picture is for somebody who rides the ring and through its places, not very well, six times 45 s:
// how fast it turns, tilts, comes nearer and opens, at the middle and at the 75th, 90th, 97th and 99th of a hundred; the longest zooms; and how much of it something right before the lens takes.
// Two who watched the camera of 2026-12-31 were queasy: it zoomed ten times as often as the one before it. With a ride and a second: that moment, tick by tick.
import { cross, dot, sub, unit } from '../../deadwatch/ending/mesh'
import { bigCheese } from '../games/bigCheese'
import type { Rules } from '../games/bigCheese/rules'
import { buildNow } from '../land/build'
import { along, LONG, whereOn } from '../places/ring/road'
import type { Eye, V3, Wheel, World } from '../types'
import { create, eyeOf, step } from './index'
import { shareOf } from './frame'
import { lentOf } from './lent'
import { wrap } from './tuning'

const [only, second] = process.argv.slice(2).map(Number), WIDE = 16 / 9, DEG = 180 / Math.PI
const w = buildNow(bigCheese.map)
/** How much of the picture stands nearer to the eye than he does, but for the ground. */
function covered(world: World, e: Eye, far: number): number {
  const f = unit(sub(e.aim, e.at)), r = unit(cross(f, e.up)), u = cross(r, f), high = Math.tan(e.wide / 2)
  let n = 0
  for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) {
    const [a, b] = [((i + 0.5) / 8 - 1) * high * WIDE, (1 - (j + 0.5) / 4.5) * high]
    const hit = world.solid.ray(e.at, [0, 1, 2].map((k) => e.at[k]! + (f[k]! + r[k]! * a + u[k]! * b) * far) as unknown as V3)
    if (hit && Math.abs(hit.n[1]) < 0.7) n++
  }
  return n / 144
}
interface Look { turn: number; tilt: number; far: number; wide: number; roll: number }
function look(e: Eye, him: V3): Look {
  const d = sub(e.aim, e.at), turn = Math.atan2(-d[2], d[0]), him_ = sub(e.at, him)
  return { turn, tilt: Math.atan2(d[1], Math.hypot(d[0], d[2])), far: Math.sqrt(dot(him_, him_)), wide: e.wide, roll: Math.atan2(e.up[0] * Math.sin(turn) + e.up[2] * Math.cos(turn), e.up[1]) }
}
const all: Record<string, number[]> = { 'turns, deg/s': [], 'turns more or less, deg/s2': [], 'tilts, deg/s': [], 'nearer or farther, m/s': [], 'opens, deg/s': [], 'rolls, deg/s': [] }
const zooms: { at: string; ticks: number; most: number; till: number }[] = [], shares: number[] = [], hides: number[] = []
let swings = 0, hid = 0
for (let k = Number.isFinite(only) ? only! : 0; k < (Number.isFinite(only) ? only! + 1 : 6); k++) {
  let seed = 11 + k * 7
  const dice = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647
  const p = along((k * LONG) / 6), s = create(w, { seed: k + 1, ride: 'wheel', at: { at: [p.x, w.solid.under(p.x, 60, p.z)!.y, p.z], yaw: p.yaw } })
  const g = (s.game = bigCheese.begin(s, w, 0)) as Rules
  Object.assign(s, { saves: 99, tick: 60 * 60 * 2 })
  let [lean, until, wander, next, jump, turned] = [0, 0, 0, 0, 0, 0], was: Look | null = null
  for (let i = 0; i < 60 * 45; i++) {
    const r = s.ride as Wheel
    if (i >= next) [wander, next] = [(dice() - 0.5) * 7, i + 50 + dice() * 90]
    if (i % 10 === 0 && i >= until) {
      const to = along((whereOn(r.at[0], r.at[2]).s + 8 + dice() * 6) % LONG, wander), off = wrap(Math.atan2(r.at[2] - to.z, to.x - r.at[0]) - r.yaw)
      ;[lean, until] = Math.abs(off) > 0.14 ? [off > 0 ? -1 : 1, i + 8 + dice() * 22] : [0, until]
      if (dice() < 0.02) jump = i + 20
    }
    if (i >= until) lean = 0
    const keys = bigCheese.input!(g, s, w, { drive: 1, lean, jump: i < jump })
    step(w, s, keys)
    bigCheese.step(g, s, w, keys)
    const e = eyeOf(w, s, WIDE, false, (own) => bigCheese.eye!(g, s, w, own, WIDE)), him = s.fall ? s.fall.him.at : r.at, now = look(e, him), t = i / 60
    if (was) {
      const turn = wrap(now.turn - was.turn) * DEG * 60, opens = (now.wide - was.wide) * DEG * 60
      // A cut is a cut.
      if (Math.abs(turn) < 900) {
        const of = { 'turns, deg/s': turn, 'turns more or less, deg/s2': (turn - turned) * 60, 'tilts, deg/s': (now.tilt - was.tilt) * DEG * 60, 'nearer or farther, m/s': (now.far - was.far) * 60, 'opens, deg/s': opens, 'rolls, deg/s': (now.roll - was.roll) * DEG * 60 }
        for (const [name, v] of Object.entries(of)) all[name]!.push(Math.abs(v))
        if (Math.abs(turn) > 140) swings++
        const last = zooms.at(-1)
        if (Math.abs(opens) > 18) {
          if (last && last.at.startsWith(`${k}:`) && t - last.till < 0.3) Object.assign(last, { ticks: last.ticks + 1, most: Math.max(last.most, Math.abs(opens)), till: t })
          else zooms.push({ at: `${k}:${t.toFixed(1)}`, ticks: 1, most: Math.abs(opens), till: t })
        }
      }
      turned = turn
    }
    was = now
    if (!s.fall && lentOf(s) !== 'game' && i % 2 === 0) {
      shares.push(shareOf(e, s) ?? 0)
      if (covered(w, e, now.far - 1.2) > 1 / 8) hid += 2
      else if (hid) hides.push(hid / 60), (hid = 0)
    }
    if (Math.abs(t - (second ?? -9)) < 1 && i % 3 === 0) console.log(t.toFixed(2), 'open', (now.wide * DEG).toFixed(1), 'far', now.far.toFixed(2), 'tilt', (now.tilt * DEG).toFixed(1), 'turn', (now.turn * DEG).toFixed(1), lentOf(s) || 'his own', s.moments.filter((m) => m.tick === s.tick).map((m) => m.kind).join(' '))
  }
}
const at = (v: number[], u: number): number => [...v].sort((a, b) => a - b)[Math.floor(v.length * u)] ?? 0
for (const [name, v] of Object.entries(all)) console.log(name.padEnd(28), [0.5, 0.75, 0.9, 0.97, 0.99].map((u) => at(v, u).toFixed(1).padStart(8)).join(''))
console.log(`turns faster than 140 deg/s for ${swings} ticks; ${zooms.length} zooms over 18 deg/s, ${zooms.reduce((n, z) => n + z.ticks, 0)} ticks of them`)
console.log('the longest (ride:second):', zooms.sort((a, b) => b.ticks - a.ticks).slice(0, 6).map((z) => `${z.at} ${z.ticks} ticks up to ${z.most.toFixed(0)}`).join(', '))
console.log(`something before the lens over an eighth of the picture: ${hides.length} times, longest ${Math.max(0, ...hides).toFixed(2)} s; he takes ${[0.5, 0.9, 0.99].map((u) => at(shares, u).toFixed(2)).join(' / ')} of its height (50, 90, 99 of a hundred)`)
