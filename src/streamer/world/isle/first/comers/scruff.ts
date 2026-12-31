import { Sink, stamp, turned } from '../../../../deadwatch/ending/mesh'
import { onTrack } from '../../../places/heap/ball'
import { JOY, refereeOf } from '../../../places/heap/way/acts'
import { beside, locate, ROUTE, yawOf } from '../../../places/heap/way/route'
import { asks, lifted } from '../../../places/heap/way/spots'
import { marked } from '../../../places/plate/pointer'
import { along, LONG, whereOn } from '../../../places/ring/road'
import { towerHigh } from '../../../ride/hats'
import { say } from '../../../ride/moments'
import { newWheel } from '../../../ride/state'
import { clamp, wrap } from '../../../ride/tuning'
import { waterAt } from '../../../ride/water'
import { heightAt } from '../../../solid'
import type { Aim, Eye, State, V3, Wheel, World } from '../../../types'
import { cursorOf } from '../../cursor/state'
import { ease } from '../../cursor/arrow'
import { DOWN, go, press } from '../../cursor/hand'
import { drawTag } from '../../cursor/menu'
import { speaker } from '../../pile'
import { farTo, netOf, onTheWay } from '../../route'
import { storyOf } from '../../story/story'
import { firstOf, type First } from '../state'
import type { Comer, ComerKind } from '../comers'
import { onALine } from '../../lines/plays'
import { byHim, flat, isFree } from '../feet'
import { now, secs } from './move'

// The arrow takes him by the scruff, cheese and all, and sets him down somewhere else. It does not say why. It tidies up.
//
//   home    he rolls towards the sea and steers nowhere, or he is in it already and does not get out: back on the road
//   over    he has fallen at one spot of the way up again and again: over that, and it looks innocent. Whoever has never steered hangs there until he does
//   up      he has been up there and is back at the doormat: up to where he had got. Only if he stands still on the mat or squeaks there; it waits, and he may ride as well
//
// It never takes him down the mountain. It had, after three falls: "NO! That was my mountain, the highest I ever was." (a stranger, 2026-12-31)

/** While it has him: State.held. */
const SCRUFF = 'scruff'
/** So high over the ground it takes hold: of whoever sits on top. It had gone right through Grandma (a stranger, 2026-12-31). */
const grip = (s: State): number => 3.5 + towerHigh(s)
const GRABS = 0.42, HANGS = 2.75

/** The sea is before him in less than so many seconds, and he does nothing about it. */
const seaAhead = (s: State, w: World): boolean => [0.7, 1.1, 1.5].some((t) => {
  const p = byHim(s, Math.max(3, s.ride.v) * t, 0), water = waterAt(w, p[0], p[2])
  // The land too, however high: up a hill what lies before him is over his head, and it had taken that for the sea and set him down fifteen metres back (a player, 2026-12-31).
  return water !== null && Math.max(heightAt(w.land, p[0], p[2]) || -9, w.solid.under(p[0], s.ride.at[1] + 1.5, p[2])?.y ?? -9) < water - 0.7
})
/** It has nothing else in hand. */
const idles = (s: State): boolean => {
  const c = cursorOf(s)
  return !!c?.on && !c.play && !c.chase && !c.glass
}
/** So near to where somebody on his hats wants to be, in metres. */
const DELIVERS = 130
/** He has come out of the sea and fallen back into it, so often within so many ticks: under the cliff by the race track that went on for seventy-seven seconds (a player, 2026-12-31).
 * Whoever only swims, or rolls in and out of it on a beach, is where he wants to be: he has to have been so many metres over it. */
const DIPS = { many: 3, within: 60 * 50, dry: 24, high: 1.4 }
type Dips = NonNullable<First['dips']>
export function dips(s: State, had: Dips = { at: [], dry: 0, sea: 0, high: 0 }): Dips {
  if (s.ride.kind !== 'wheel') return had
  const { at, wet } = s.ride
  if (wet <= 0.4) return { ...had, dry: had.dry + 1, high: Math.max(had.high, at[1] - had.sea) }
  const again = had.dry > DIPS.dry && had.high > DIPS.high
  return { at: again ? [...had.at.filter((t) => s.tick - t < DIPS.within), s.tick] : had.at, dry: 0, sea: at[1], high: 0 }
}
const drowned = (s: State, had: Dips | undefined): boolean => !!had && had.at.length >= DIPS.many && s.tick - had.at[had.at.length - DIPS.many]! < DIPS.within
export const drowns = (s: State, had: Dips | undefined): boolean => drowned(s, had) && idles(s) && isFreeOrSwims(s) && (s.ride as Wheel).wet > 0.4
/** Seconds between two times it fetches him: out of the water it is sooner there. */
const AGAIN = { dry: 20, wet: 8 }
/** Seconds: whoever has not steered for so long rolls into the sea without meaning it; and so long he may swim before it comes: the cheese rolls away under him, he falls in and has his ring. "Water is over after 0.6 s though it is lovely" (a
 * stranger, 2026-12-31): it had come for whoever had simply gone straight on, and he had wanted to. */
const MEANT = 12, SWIMS = 8
export const swam = (s: State, had = 0): number => (s.ride.kind !== 'wheel' ? 0 : s.ride.wet > 0.3 ? had + 1 : Math.max(0, had - 3))
/** Whoever holds a key to the side knows where he wants to go. */
export function lostAt(s: State, w: World, { steered, lifted, swam = 1e6 }: { steered: number; lifted: number; swam?: number }): boolean {
  if (!idles(s) || !isFreeOrSwims(s) || s.place === 'coast') return false
  const r = s.ride as Wheel, swims = r.wet > 0.5
  if (s.place === 'heap' && !swims) return false
  if (s.tick - lifted < 60 * (swims ? AGAIN.wet : AGAIN.dry)) return false
  // With somebody on top who wants to be close by he is on his way, and nobody takes him off it: 25 m before the daisies the arrow had carried an ox back to the ring road, twice.
  const word = swims ? null : speaker(w, s)
  if (word && flat(r.at, word.goal) < DELIVERS) return false
  // The ring road leads him over its bridges by itself, and the rag road round its bends, each of which has the sea before it; and while the window is open the arrow is up there.
  // At the mountain's foot it has other things to do; but the pond there keeps whoever steers in it for half a minute.
  if (Math.hypot(r.at[0], r.at[2]) < (swims ? 78 : 120) || storyOf(s)?.show || (s.place === 'runner' && r.at[1] > 5) || (r.wet < 0.1 && Math.abs(whereOn(r.at[0], r.at[2]).side) < 4.6)) return false
  if (swims) return swam > 60 * SWIMS && s.tick - steered > 60 * 2.5
  return !r.air && r.v > 2 && s.tick - steered > 60 * MEANT && seaAhead(s, w)
}
/** On the way up, farther than its first slope, he keeps S down: for so many ticks, and it sets him down on the ring road. There was no way off the mountain but over the top, and somebody who had only held W had been led up it a second
 * time ("I do not want up now, I want to see the other side of the land", 2026-12-31). The mat takes him up again to where he was. */
const BACKS = 114, HIGH = 24
export const wantsBack = (s: State): boolean => s.input.drive < 0 && s.place === 'heap' && isFree(s) && !s.inside && (locate(s.ride.at, 9)?.d ?? 0) > HIGH
const down = (s: State): boolean => (firstOf(s)?.backs ?? 0) > BACKS
/** On the mountain it has something to do for him: over the spot, or up to where he was. */
export function helps(s: State): boolean {
  // Nor while he has it in his own hand (isle/finale).
  if (!idles(s) || cursorOf(s)!.hand || !isFree(s) || s.ride.air || storyOf(s)?.show) return false
  return down(s) || !!asks(s) || (offers(s) && flat(MAT.at, s.ride.at) < MAT.near)
}
/** The doormat (places/heap/mat.ts): half of it along x and z; at its upper end the arrow waits, where whoever stands on it sees it; from so near it waits over it, and so far off or so far up the road it has waited in vain. */
const MAT = { at: [12.2, 7.3, 95.1] as V3, half: [8.6, 3] as const, waits: [17.6, 12.7, 92] as V3, near: 24, gone: 38, past: 38 }
/** He has been farther up than the first slope. */
const offers = (s: State): boolean => (refereeOf(s)?.best ?? 0) > JOY.to
/** On it, and all that looks like it from behind him: at its edge, well inside the blue frame as he saw it, a stranger had stood and hopped for two seconds, and nothing had happened (2026-12-31). */
const onMat = ([x, , z]: V3): boolean => Math.abs(x - MAT.at[0]) < MAT.half[0] + 2.6 && Math.abs(z - MAT.at[2]) < MAT.half[1] + 2.8
/** He stands, or all but stands: slower than this for so many ticks, and it is no matter if he moves a little in between. */
const STILL = { v: 1.6, ticks: 22 }
const isFreeOrSwims = (s: State): boolean => isFree(s) || (s.ride.kind === 'wheel' && s.ride.wet >= 0.3 && !onALine(s) && !s.fall && !s.held && !s.rail)

/** So far from where it has picked him up it looks for a road that is dry, and level so far round him. */
const BESIDE = 46, LEVEL = 2.6
/** With somebody on his hats who wants to be somewhere: on that side of the water, on the way there, and never farther from it than he was. Before that he was put back on the ring road wherever he was going, and into the river
 * he went once more: 65 m to the daisies had become 105, six times in ninety seconds (a stranger, 2026-12-31). */
function towards(s: State, w: World, aim: Aim): { at: V3; yaw: number } | null {
  const net = netOf(w), him = s.ride.at, left = farTo(w, him, aim.goal)
  let best: { at: V3; cost: number } | null = null
  for (let i = 0; i < net.n; i++) {
    const at: V3 = [net.x[i]!, net.y[i]!, net.z[i]!], d = flat(at, him)
    if (d > BESIDE) continue
    const far = farTo(w, at, aim.goal), cost = far + d * 0.4
    if (far > left || (best && best.cost <= cost) || !dry(w, at)) continue
    best = { at, cost }
  }
  if (!best) return null
  const on = onTheWay(w, best.at, aim.goal, 14)
  return { at: [best.at[0], w.solid.under(best.at[0], best.at[1] + 1.5, best.at[2])!.y, best.at[2]], yaw: Math.atan2(best.at[2] - on[2], on[0] - best.at[0]) }
}
/** Room to stand, with nothing over him and no edge beside him. */
const dry = (w: World, [x, y, z]: V3): boolean => !w.solid.ray([x, y + 0.5, z], [x, y + 6, z]) && [[0, 0], [LEVEL, 0], [-LEVEL, 0], [0, LEVEL], [0, -LEVEL]].every(([a, b]) => {
  const g = w.solid.under(x + a!, y + 1.5, z + b!), water = waterAt(w, x + a!, z + b!)
  return !!g && Math.abs(g.y - y) < 0.8 && (water === null || water < g.y - 0.2)
})
/** The nearest road that is dry, whichever that is, and along it the way he was going. It had been the ring road every time, a hundred and forty metres away from the ramp he was about to jump: "here I would have closed the
 * tab" (a stranger, 2026-12-31). */
const BANK = 75
function bank(s: State, w: World): { at: V3; yaw: number } | null {
  const net = netOf(w), him = s.ride.at, of = (i: number): V3 => [net.x[i]!, net.y[i]!, net.z[i]!]
  let [best, least] = [-1, BANK]
  for (let i = 0; i < net.n; i++) {
    const d = Math.hypot(net.x[i]! - him[0], net.z[i]! - him[2]) + Math.abs(net.y[i]! - him[1])
    if (d < least && dry(w, of(i))) [best, least] = [i, d]
  }
  if (best < 0) return null
  const at = of(best)
  // Of the ways on from there: none that leads back into it.
  let yaw = s.ride.yaw, most = -9
  for (let k = net.from[best]!; k < net.from[best + 1]!; k++) {
    let [i, was] = [net.to[k]!, best]
    const way = Math.atan2(at[2] - net.z[i]!, net.x[i]! - at[0])
    while (Math.hypot(net.x[i]! - at[0], net.z[i]! - at[2]) < 12) {
      const on = Array.from({ length: net.from[i + 1]! - net.from[i]! }, (_, n) => net.to[net.from[i]! + n]!).filter((j) => j !== was)
      if (!on.length) break
      ;[was, i] = [i, on.reduce((a, b) => (Math.hypot(net.x[a]! - at[0], net.z[a]! - at[2]) > Math.hypot(net.x[b]! - at[0], net.z[b]! - at[2]) ? a : b))]
    }
    const good = Math.cos(way - s.ride.yaw) - (dry(w, of(i)) ? 0 : 3)
    if (good > most) [yaw, most] = [way, good]
  }
  return { at: [at[0], w.solid.under(at[0], at[1] + 1.5, at[2])!.y, at[2]], yaw }
}
/** Out of the water to the nearest bank; and whoever falls back in there again and again, or rolls towards the sea and never steers, back on the ring road, where he is nearest to it, and on he goes the way he went. */
function home(s: State, w: World): { at: V3; yaw: number } {
  const there = (s.aim && towards(s, w, s.aim)) || ((s.ride as Wheel).wet > 0.3 && !drowned(s, firstOf(s)?.dips) ? bank(s, w) : null)
  if (there) return there
  const on = whereOn(s.ride.at[0], s.ride.at[2]), way = Math.cos(wrap(along(on.s).yaw - s.ride.yaw)) >= -0.2 ? 1 : -1
  const p = along((on.s + 10 * way + LONG) % LONG, 0.6 * way)
  return { at: [p.x, w.solid.under(p.x, 30, p.z)?.y ?? 6, p.z], yaw: way > 0 ? p.yaw : wrap(p.yaw + Math.PI) }
}
/** From farther back, so that one sees who has him there: an arrow as high as a house. */
export function scruffEye(s: State, own: Eye): Eye | null {
  if (s.held !== SCRUFF) return null
  const { at } = s.ride, [dx, dz] = [own.at[0] - at[0], own.at[2] - at[2]], l = Math.hypot(dx, dz) || 1, tall = towerHigh(s), far = 13 + tall * 0.9
  return { ...own, at: [at[0] + (dx / l) * far, at[1] + 2.2, at[2] + (dz / l) * far], aim: [at[0], at[1] + 3.8 + tall * 0.45, at[2]], up: [0, 1, 0], wide: 0.98 }
}
const from = (c: Comer): V3 => [c.yaw, c.v, c.hop]
/** So long it holds whoever has never steered, over the edge, and swings him: until he presses A or D. And metres a second along the way up, and so long at least and at most. */
const HELD = 3, FLIES = { v: 62, least: 1.9, most: 4.6, out: 8, high: 7 }
/** How long it looks as if nothing had been. */
const WHISTLES = 1.7

/** Where it carries him `k` of the way: straight there, or round the mountain over the road he came. */
function carried(c: Comer, k: number, u: number): V3 {
  const a = from(c), arc = Math.sin(Math.PI * Math.min(1, u * 1.02)) ** (c.goes?.how === 'over' ? 1.15 : 0.7)
  if (c.goes?.how !== 'up') return [a[0] + (c.at[0] - a[0]) * k, a[1] + (c.at[1] - a[1]) * k + (c.goes ? 5 : 7) * arc, a[2] + (c.at[2] - a[2]) * k]
  const { d, to } = c.goes, p = beside(d + (to - d) * k, FLIES.out * arc, FLIES.high * arc), near = Math.max(0, 1 - k * 9), there = Math.max(0, k * 9 - 8)
  return [0, 1, 2].map((i) => p[i]! + (a[i]! - beside(d)[i]!) * near + (c.at[i]! - beside(to)[i]!) * there) as unknown as V3
}
/** At the mat, its point down, tapping: here. */
function waits(c: Comer, s: State): boolean {
  const me = cursorOf(s)!, { at, v } = s.ride
  if (!idles(s) || s.held || storyOf(s)?.show || flat(at, MAT.at) > MAT.gone || (locate(at, 6)?.d ?? 0) > MAT.past) return false
  if (!me.move) me.at = [MAT.waits[0], MAT.waits[1] + 0.35 * Math.sin(secs(c, s) * 5), MAT.waits[2]]
  // For how long he has stood still there.
  c.m = onMat(at) && Math.abs(v) < STILL.v && isFree(s) ? c.m + 1 : Math.max(0, c.m - 2)
  if (c.m < STILL.ticks && !(onMat(at) && isFree(s) && s.moments.some((m) => m.tick >= s.tick - 1 && m.kind === 'squeak'))) return true
  const to = refereeOf(s)!.best
  c.goes = { how: 'up', d: locate(at, 30)?.d ?? 20, to, waits: false }
  now(c, s, 'comes')
  go(me, s, byHim(s, s.ride.v * GRABS, 0, grip(s)), DOWN, GRABS)
  return true
}

export const scruff: ComerKind = {
  can: () => true,
  begin(c, s) {
    const out = down(s), over = s.place === 'heap' && !out ? asks(s) : null
    if (out) c.out = true
    if (!out && !over && offers(s) && flat(MAT.at, s.ride.at) < MAT.near) {
      Object.assign(c, { does: 'waits', m: 0 })
      return go(cursorOf(s)!, s, MAT.waits, DOWN)
    }
    if (over) c.goes = { how: 'over', d: 0, to: over.to.d, waits: over.waits }
    c.does = 'comes'
    go(cursorOf(s)!, s, byHim(s, s.ride.v * GRABS, 0, grip(s)), DOWN, GRABS)
  },
  step(c, s, w) {
    const me = cursorOf(s)
    if (!me || s.ride.kind !== 'wheel') return false
    const r = s.ride, t = secs(c, s)
    // It has nothing else on its mind (cursor/mind.ts).
    me.rest = s.tick
    if (c.does === 'waits') return waits(c, s)
    if (c.does === 'whistles') return whistles(c, s, t)
    if (c.does === 'comes') {
      if (t < GRABS) return !s.fall
      if (s.fall || s.held) return false
      const there = c.goes ? { ...(c.goes.how === 'over' ? asks(s)?.to ?? seatAt(c.goes.to) : seatAt(c.goes.to)) } : home(s, w)
      me.move = null
      press(me, s, true)
      s.held = SCRUFF
      s.act = { kind: 'hang', tick: s.tick }
      // Where he was, kept in what this one does not need.
      Object.assign(c, { at: there.at, m: there.yaw, yaw: r.at[0], v: r.at[1], hop: r.at[2] })
      Object.assign(r, { v: 0, side: 0, vy: 0, leanV: 0, crouch: 0, wait: null, wet: 0, air: 0, trouble: 0, danger: 0, log: undefined })
      if (c.goes) lifted(s)
      now(c, s, c.goes?.waits ? 'holds' : 'hangs')
      say(s, 'startled', 3, r.at, 1)
      return true
    }
    if (s.held !== SCRUFF) return false
    if (c.does === 'holds') {
      // He has never steered. It has time.
      const u = ease(clamp(t / 0.5))
      r.lean = 0.3 * Math.sin(t * 3.2) * u
      r.at = [c.yaw, c.v + HELD * u, c.hop]
      me.at = [r.at[0], r.at[1] + grip(s), r.at[2]]
      if (t < 0.6 || Math.abs(s.input.lean) < 0.3) return true
      Object.assign(c, { v: r.at[1] })
      now(c, s, 'hangs')
      say(s, 'glad', 2, r.at, 1)
      return true
    }
    const a = from(c), up = c.goes?.how === 'up'
    const long = up ? clamp((c.goes!.to - c.goes!.d) / FLIES.v, FLIES.least, FLIES.most) : clamp(flat(a, c.at) / 30, 1.5, HANGS), u = clamp(t / long), k = ease(u)
    const at = carried(c, k, u)
    // He swings, and looks where he is carried.
    r.lean = 0.34 * Math.sin(t * 6.5) * (1 - k * 0.6)
    r.yaw = wrap(r.yaw + wrap((up && u < 0.8 ? Math.atan2(r.at[2] - at[2], at[0] - r.at[0]) : c.m) - r.yaw) * (up ? 0.12 : 0.05))
    r.at = at
    me.at = [at[0], at[1] + grip(s), at[2]]
    if (u < 1) return true
    s.held = null
    if (s.act?.kind === 'hang') s.act = null
    me.holds = false
    const fresh = newWheel({ at: c.at, yaw: c.m })
    s.ride = { ...fresh, radius: r.radius, body: r.body, v: 5, help: 60, turn: r.turn }
    s.safe = { at: c.at, yaw: c.m }
    say(s, 'letgo', 2, r.at, 1)
    if (c.goes) {
      lifted(s)
      now(c, s, 'whistles')
      return true
    }
    go(me, s, [c.at[0], c.at[1] + 9, c.at[2]], 0, 0.3)
    return false
  },
  draw(c, sink, s, shot) {
    // What it does with him then: as it is written there where one has a trash.
    if (c.out && s.held === SCRUFF) {
      const { at } = cursorOf(s)!, o: V3 = [at[0], at[1] + 3.4, at[2]]
      sign.clear()
      drawTag(sign, [0, 0, 0], [shot.at[0] - o[0], 0, shot.at[2] - o[2]], 'Take Out', Math.min(secs(c, s) * 3, 1), 9)
      return stamp(sink, sign, turned(o, 0), 1.6)
    }
    if (c.does !== 'waits') return
    // The mat is marked, as something one can drop a thing on; and what happens then stands over it.
    const t = secs(c, s), [x, y, z] = MAT.at
    marked(sink, turned([x, y + 0.25, z], 0.03), [MAT.half[0] + 0.5, 0.12, MAT.half[1] + 0.5], s.tick / 60, undefined, 0.09)
    sign.clear()
    // So high that he rides through under it.
    const at: V3 = [MAT.waits[0], y + 4.7, MAT.waits[2]]
    drawTag(sign, [0, 0, 0], [shot.at[0] - at[0], 0, shot.at[2] - at[2]], 'Put Back', Math.min(t, 1), 9)
    stamp(sink, sign, turned(at, 0), 1.9)
  },
}
const sign = new Sink()
const seatAt = (d: number): { at: V3; yaw: number } => ({ at: beside(d), yaw: yawOf(onTrack(ROUTE, d + 3).go) })
/** It was not here. It looks at the sky, a little way off, and whistles. */
function whistles(c: Comer, s: State, t: number): boolean {
  const me = cursorOf(s)!, here = locate(s.ride.at, 12)
  if (t >= WHISTLES || s.fall || s.held || !here) return false
  // Along with him, on the outer side, where he does not ride into it.
  const p = beside(here.d + 7, 6.5, 5.5)
  // Up first, or it would go right across him; and only over there it turns round.
  if (t < 1 / 60) go(me, s, p, DOWN, 0.3, 3.4)
  else if (!me.move) Object.assign(me, { at: p, over: DOWN * (1 - ease((t - 0.3) / 0.2)) + 0.22 * Math.sin(t * 7) * ease((t - 0.3) / 0.2) })
  const n = Math.floor((t - 0.35) / 0.24)
  if (n >= 0 && n < TUNE.length && Math.floor((t - 0.35 - 1 / 60) / 0.24) < n) say(s, 'note', 1, me.at, 0.7, `bird:${TUNE[n]}`)
  return true
}
const TUNE = [79, 76, 72, 76, 79]
