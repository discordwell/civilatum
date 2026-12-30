// The chase, ridden by three hands: how long it takes, how often each goes through a hole, and where. Not a test: numbers to look at.
//
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/cursor/chase.check.ts [seeds] [beginner|average|good] [seed]      with K=1: the keys of that one run
import { dice } from '../../../deadwatch/ending/mesh'
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { along } from '../../places/ring/road'
import { create, step } from '../../ride'
import { clamp, wrap } from '../../ride/tuning'
import type { Input, State } from '../../types'
import { ACTS, actOf, hunt } from './chase'
import { cutOf } from './boxes'
import { gap, isOn } from './ringroad'
import { ringAt } from './rings'
import { cursorOf } from './state'
import { KINDS } from './things'

/** Seconds until he sees a thing and does something about it; how far off he lets it get before he steers; how often he jumps when he should; what he leaves for luck. */
const HANDS = {
  beginner: { late: 0.55, dead: 0.2, jumps: 0.35, room: 0.5, holds: 0.3 },
  average: { late: 0.32, dead: 0.1, jumps: 0.75, room: 0.9, holds: 0.14 },
  good: { late: 0.2, dead: 0.05, jumps: 1, room: 0.95, holds: 0.07 },
}
type Skill = keyof typeof HANDS
interface Mind { lean: number; till: number; space: number; want: number }

/** Keys as such a person would have them down now. */
export function hands(s: State, skill: Skill, m: Mind): Input {
  const h = HANDS[skill], me = cursorOf(s), r = s.ride
  const on = isOn(s, 30)
  if (!on || !me || r.kind !== 'wheel') return { drive: 1 }
  const way = me.chase?.way ?? on.way, side = on.way === way ? on.side : -on.side
  const seen = (tick: number): boolean => s.tick - tick > h.late * 60
  // Whatever is in the way: how far ahead its middle is, how far to the right, and half its sides.
  const list: { d: number; side: number; a: number; b: number; wide: boolean }[] = []
  const at = (x: number, z: number): { d: number; side: number } => {
    const p = isOn({ ...s, fall: null, ride: { ...r, at: [x, 0, z] } } as State, 60)!
    return { d: gap(on.s, p.s) * way, side: p.way === way ? p.side : -p.side }
  }
  for (const b of me.boxes) {
    const c = cutOf(s, b.id)
    // What takes one along one wants to be in, once one has seen it.
    if (!c || b.thing || b.id.startsWith('e') || (skill !== 'beginner' && me.play?.kind === 'drag' && b.id === me.play.id && b.is === 'marked') || (c.moved && me.play?.id === b.id && on.side < 99 && at(c.at[0], c.at[2]).d < 3) || (b.is !== 'gone' && !(b.is === 'marked' && seen(b.tick)))) continue
    list.push({ ...at(c.at[0], c.at[2]), a: c.half[0], b: c.half[2], wide: c.half[2] > 5 })
  }
  for (const d of me.things) if (d.is === 'lies' || seen(d.tick)) {
    const k = KINDS[d.kind]!
    list.push({ ...at(d.at[0], d.at[2]), a: Math.max(k.half[0], k.half[2]) * d.size, b: Math.max(k.half[0], k.half[2], 1) * d.size, wide: false })
  }
  // One after the other: first past this one, then past the next.
  const near = list.filter((q) => q.d > -q.a - 0.6 && q.d < 27).sort((a, b) => a.d - b.d)
  let [best, cost] = [0, Infinity]
  for (let c = -10; c <= 10; c += 0.5) {
    let k = Math.abs(c) * (Math.abs(c) > 3.6 ? 0.5 : 0.1) + Math.abs(c - side) * 0.12
    for (const [i, q] of near.entries()) if (Math.abs(c - q.side) < q.b + h.room && !(q.wide && skill === 'good')) k += [40, 1.2, 0.3][i] ?? 0
    if (k < cost) [best, cost] = [c, k]
  }
  m.want += (best - m.want) * 0.2
  const yaw = along(on.s + way * 5).yaw + (way > 0 ? 0 : Math.PI)
  const err = wrap(yaw - clamp((m.want - side) * 0.16, -0.62, 0.62) - r.yaw)
  // He holds a key for a moment, and lets go before the wheel is over.
  if (s.tick >= m.till) {
    const lean = Math.abs(r.lean) > 0.5 ? -Math.sign(r.lean) : err > h.dead ? -1 : err < -h.dead ? 1 : 0
    if (lean !== m.lean) m.till = s.tick + Math.round(h.holds * 60)
    m.lean = lean
  }
  // Space: over a ring, and over a hole that takes all of the road.
  const hole = near.find((q) => q.wide && q.d - q.a > 0 && q.d - q.a < 8)
  const ring = (s.rings ?? []).map((q) => ({ q, d: Math.hypot(q.at[0] - r.at[0], q.at[2] - r.at[2]), r: ringAt((s.tick - q.tick) / 60).r })).find((q) => q.d > q.r)
  const dares = dice(Math.floor((me.chase?.i ?? 0) * 7.3 + (me.chase?.k ?? 0) + s.seed)) < h.jumps
  if (dares && skill === 'good' && hole) m.space = hole.d - hole.a > 1.1 ? 2 : 0
  else if (dares && ring) {
    const t = (ring.d - ring.r) / (15 + Math.max(0, r.v))
    m.space = t < 0.42 && t > 0.13 ? 2 : 0
  } else m.space = 0
  const front = me.chase && actOf(me.chase) === 'eaten' ? -1 : 1
  return { drive: 1, lean: m.lean * front, jump: m.space > 0 }
}

const [seeds = '6', only, one] = process.argv.slice(2)
if (process.argv[1]?.includes('chase.check')) {
  const w = buildNow(bigCheese.map)
  for (const skill of (only ? [only] : ['beginner', 'average', 'good']) as Skill[]) {
    const all: { time: number; caught: number; fell: number }[] = []
    const where = new Map<string, number>()
    for (let k = one ? Number(one) : 0; k < (one ? Number(one) + 1 : Number(seeds)); k++) {
      const from = along((k * 180 + 60) % 1079), way = k % 2 ? 1 : -1
      const s = create(w, { seed: 11 + k, ride: 'wheel', at: { at: [from.x, 40, from.z], yaw: way > 0 ? from.yaw : from.yaw + Math.PI }, found: ['cone', 'party', 'crown', 'duck', 'bowl'] })
      const r = bigCheese.begin(s, w, 0) as { open: unknown }
      r.open = null
      s.tick = 4000
      const m: Mind = { lean: 0, till: 0, space: 0, want: 0 }
      const go = (i: Input): void => {
        const input = bigCheese.input!(r, s, w, i)
        step(w, s, input)
        bigCheese.step(r, s, w, input)
      }
      for (let i = 0; i < 90; i++) go({ drive: 1 })
      hunt(cursorOf(s)!, s)
      const c = cursorOf(s)!.chase!
      const keys: string[] = [], took = new Map<string, number>()
      let [t, caught, fell] = [0, 0, 0]
      for (; cursorOf(s)!.chase && t < 60 * 240; t++) {
        const i = hands(s, skill, m)
        keys.push(`${i.drive ? 'w' : ''}${i.lean! < 0 ? 'a' : i.lean! > 0 ? 'd' : ''}${i.jump ? ' ' : ''}`)
        const a = `${c.i} ${actOf(c)}`
        took.set(a, (took.get(a) ?? 0) + 1 / 60)
        go(i)
        if (c.caught > caught) where.set(`${a} hole`, (where.get(`${a} hole`) ?? 0) + 1)
        if (c.fell > fell) where.set(`${a} fell`, (where.get(`${a} fell`) ?? 0) + 1)
        ;[caught, fell] = [c.caught, c.fell]
      }
      all.push({ time: t / 60, caught, fell })
      console.log(skill, 'seed', k, way > 0 ? 'clockwise' : 'back', `${(t / 60).toFixed(1)} s`, `through a hole ${caught}`, `fell ${fell}`, `${c.got.toFixed(0)} m`, c.i >= ACTS.length ? 'got away' : `ended in ${actOf(c)}`)
      if (process.env.T) console.log([...took].map(([a, n]) => `${a} ${n.toFixed(1)}`).join(', '))
      if (process.env.K) console.log(JSON.stringify(keys.reduce<[string, number][]>((q, v) => { const l = q.at(-1); if (l?.[0] === v) l[1]++; else q.push([v, 1]); return q }, [])))
    }
    const mid = (f: (a: (typeof all)[number]) => number): string => (all.reduce((a, b) => a + f(b), 0) / all.length).toFixed(1)
    console.log('==', skill, 'time', mid((a) => a.time), 'holes', mid((a) => a.caught), 'falls', mid((a) => a.fell), '|', [...where].sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${n}`).join(', '))
  }
}
