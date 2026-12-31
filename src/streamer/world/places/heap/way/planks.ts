import { add, atIn, box, cross, hex, mul, stamp, type Sink, WORLD, turned, unit } from '../../../../deadwatch/ending/mesh'
import { partOf } from '../../../../roll/props/kit'
import { barrel } from '../../../../roll/props'
import { say } from '../../../ride'
import { clamp } from '../../../ride/tuning'
import { STUFF, type Actor, type Body, type Frame, type Site, type State, type V3 } from '../../../types'
import { ACTS, hard, MOUTH, pace, plankHalf, shove } from './acts'
import { onTrack } from '../ball'
import { beside, ROUTE, yawOf } from './route'
import { leaves, weighs } from './shows'

// The road has slid away. Three planks lie over what is left of it, each on one barrel, and each tips to the side he is on. In the middle it is still.

const K = ACTS.findIndex((a) => a.id === 'planks')
const LONG = 9.4, HALF = 1.9, THICK = 0.13
const FROM = MOUTH.to
export interface Tip { roll: number; rollV: number; nose: number; on: number }
type Me = { p: Tip[] }
export const T = { tips: 0.2, most: 0.44, still: 0.22, stiff: 30, damp: 5.2, back: 20, loose: 2.4, nose: 0.045, push: 1.6 }

/** Where each lies when nobody is on it. */
const PLANKS: readonly Frame[] = [0, 1, 2].map((i) => {
  const from = FROM + i * (LONG + 0.3)
  const [a, b] = [beside(from, 0, 0.06), beside(from + LONG, 0, 0.06)]
  const x = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]])
  const z = unit(cross(x, [0, 1, 0]))
  return { o: mul(add(a, b), 0.5), x, y: cross(z, x), z }
})
/** Where one ends and the next begins, in metres along the way. */
export const ends = (): number[] => [0, 1, 2, 3].map((i) => FROM + i * (LONG + 0.3) - 0.15)
/** The top of the plank next to this, for whoever lies on it: near its middle, where it is still. He gets up from there without a run. */
export function onPlank(d: number, aside: number): V3 {
  const i = clamp(Math.floor((d - FROM) / (LONG + 0.3)), 0, PLANKS.length - 1), f = PLANKS[i]!
  return add(add(f.o, f.x, clamp(d - FROM - i * (LONG + 0.3) - LONG / 2, -LONG / 2 + 1, LONG / 2 - 1)), f.z, clamp(aside, -0.2, 0.2))
}
/** It turns over the barrel: `roll` its right side down, `nose` its far end down. */
function lies(f: Frame, { roll, nose }: Tip): Frame {
  const [c, s, cn, sn] = [Math.cos(roll), Math.sin(roll), Math.cos(nose), Math.sin(nose)]
  const x = add(mul(f.x, cn), f.y, -sn), up = add(mul(f.y, cn), f.x, sn)
  return { o: f.o, x, y: add(mul(up, c), f.z, s), z: add(mul(f.z, c), up, -s) }
}

const ID = 'heap.way.planks'
export const planksOf = (s: State): readonly Tip[] => (s.cast[ID] as Me | undefined)?.p ?? []
const planks: Actor<Me> = {
  id: ID, at: [55, 15, 57], wakes: 90, seen: 170,
  begin: () => ({ p: [0, 1, 2].map(() => ({ roll: 0, rollV: 0, nose: 0, on: 0 })) }),
  step(me, s) {
    const r = s.ride
    PLANKS.forEach((f, i) => {
      const p = me.p[i]!
      const d: V3 = [r.at[0] - f.o[0], r.at[1] - f.o[1], r.at[2] - f.o[2]]
      const [x, y, z] = [f.x, f.y, f.z].map((a) => d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) as [number, number, number]
      const on = !s.fall && (!s.held || !!s.hang) && r.kind === 'wheel' && !r.air && Math.abs(x) < LONG / 2 + 0.2 && Math.abs(z) < HALF + 0.5 && Math.abs(y) < 1.3
      const much = on ? hard(s, K) : 0
      // Somebody small goes over the first one before him.
      const duck = !on && i === 0 ? weighs(s) : null, back = i === 0 && leaves(s) ? 3 : 1
      const to = duck !== null ? clamp(0.42 * duck, -T.most, T.most) : on ? clamp(T.tips * Math.sign(z) * Math.max(0, Math.abs(z) - T.still) * Math.min(1.3 * pace(s), much + 0.3), -T.most, T.most) : 0
      if (on && !p.on) say(s, 'creak', 1, r.at, 0.6)
      if (on && Math.sign(p.rollV) !== Math.sign(to) && Math.abs(to - p.roll) > 0.12 && s.tick % 14 === 0) say(s, 'creak', 1, r.at, Math.abs(to))
      p.on = on ? p.on + 1 : 0
      // The next one lies on the end of this: it goes with it as he comes near.
      if (on && x > LONG / 2 - 3.4 && me.p[i + 1]) me.p[i + 1]!.roll += (p.roll - me.p[i + 1]!.roll) * Math.min(1, (x - LONG / 2 + 3.4) / 2.6) * 0.5
      p.rollV += ((to - p.roll) * (on || duck !== null ? T.stiff : T.back) * back - p.rollV * (on || duck !== null || back > 1 ? T.damp : T.loose) * back) / 60
      p.roll += p.rollV / 60
      p.nose += ((on ? clamp(x / LONG, -0.5, 0.5) * 2 * T.nose : 0) - p.nose) * 0.08
      if (on && r.kind === 'wheel' && Math.abs(p.roll) > 0.03) shove(s, r, Math.sign(p.roll) * Math.sign(Math.cos(r.yaw - Math.atan2(-f.x[2], f.x[0])) || 1), (Math.abs(p.roll) / 0.3) * T.push * much, { keeps: 0.25, slides: 0.3, tips: 0.85 })
    })
  },
  body: (me) => PLANKS.map((f, i): Body => {
    const g = lies(f, me.p[i]!)
    return { shape: 'box', f: { ...g, o: add(g.o, g.y, -THICK) }, half: [LONG / 2, THICK, HALF], floor: 'wood' }
  }),
  draw(me, sink, _, shot) {
    PLANKS.forEach((f, i) => {
      stamp(sink, decks[i], lies(f, me.p[i]!))
      const [x, y, z] = f.o
      const drum = Math.hypot(x - shot.at[0], y - shot.at[1], z - shot.at[2]) < 27 ? near : far
      for (let k = 0; k < 2; k++) stamp(sink, drum, {
        o: atIn(f, [-0.9, -1.36 - k * 1.3, 0]), x: mul(f.y, 1.2), y: mul(f.x, 1.4), z: mul(f.z, -1.2),
      })
    })
  },
}
const tones = [0xe89a4c, 0xd98740, 0xf0ab5c].map(hex), dark = hex(0x8f4a34)
const near = partOf(barrel), far = partOf(barrel, true)
const decks = PLANKS.map((_, i) => partOf(s => {
  const g = WORLD
  for (const [k, z] of [-1.14, 0, 1.14].entries())
    box(s, { ...g, o: atIn(g, [((k + i) % 3) * 0.12 - 0.12, -THICK, z]) },
      [LONG / 2 - 0.06, THICK, 0.55], tones[(i + k) % 3]!, STUFF.wood)
  for (const x of [-LONG / 2 + 0.7, LONG / 2 - 0.7])
    box(s, { ...g, o: atIn(g, [x, -THICK * 2 - 0.05, 0]) }, [0.16, 0.06, HALF], dark, STUFF.wood)
}))
/** What is left of the road at the lower end: boards side by side, fewer and fewer, down to where the first plank lies. */
function mouth(s: Sink): void {
  const n = 9, step = (MOUTH.to - MOUTH.from) / n
  for (let i = 0; i < n; i++) {
    const d = MOUTH.from + (i + 0.5) * step
    const { go } = onTrack(ROUTE, d)
    const half = plankHalf(d) + ((i * 7) % 3) * 0.12
    box(s, turned(beside(d, 0, 0.06 - THICK), yawOf(go), 0, Math.asin(go[1])),
      [step / 2 + 0.04, THICK, half], tones[i % 3]!, STUFF.wood)
  }
}
export function planking(site: Site): void {
  site.actor(planks)
  site.draw(mouth, { solid: true, floor: 'wood', seen: 260 })
}
