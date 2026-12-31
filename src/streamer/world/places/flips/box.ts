import { atIn, Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { paddle } from '../../../roll/props'
import { at, block, honey, lathe, line, oak, tri } from '../../../roll/props/kit'
import { duckling } from '../../isle/duckling'
import type { LiftMe } from '../../isle/lift'
import { say } from '../../ride/moments'
import { INK, RED, write } from '../../signs'
import { STUFF, type Actor, type Body, type Site, type State } from '../../types'
import { canvas, givesAt, type CanvasState } from './canvas'
import { BOX, BOX_LATER, F } from './plan'
import { beatOf, hopAt } from './quake'
import { C } from './shapes'

// BOUNCE: a cupboard with a dial. Its scale goes from 1 to 5 and then on by hand, over the wood, over the edge and round the
// corner to 30. Whoever runs into it turns it up.

export interface BoxState { dial: number; hit: number }
const HALF: V3 = [1.5, 2, 1]
const STEP = [12, 17, 22, 27, 30]

const cupboardAt = (BOX: Readonly<{ x: number; z: number }>): Actor<BoxState> => ({
  id: 'flips.box', at: [BOX.x, F, BOX.z], wakes: 400,
  begin: () => ({ dial: STEP[0], hit: -999 }),
  body: (): readonly Body[] => [{ shape: 'box', f: turned([BOX.x, F + HALF[1], BOX.z], 0), half: HALF, floor: 'wood' }],
  step(me, s) {
    const it = s.cast[canvas.id] as CanvasState | undefined
    if (it) it.gives = givesAt(me.dial).canvas
  },
  hit(me, _i, hard, s) {
    if (hard < 3 || s.tick - me.hit < 40) return
    me.hit = s.tick
    const next = STEP.find((v) => v > me.dial)
    // Beyond 30 it goes round to the beginning.
    me.dial = next ?? STEP[0]
    say(s, 'dial', 3, [BOX.x, F + 3, BOX.z], me.dial / 30, box.id)
  },
  draw(me, sink, s) { paint(sink, me, s, BOX) },
})
export const box = cupboardAt(BOX)

/** Where the dial's hand points: 1 to 5 as it was printed, and beyond that as somebody went on by hand. */
const angle = (n: number): number => Math.PI * (n < 5 ? 1.17 - 0.13 * n : 0.52 - 0.0268 * (n - 5))
/** The cupboard, drawn once: its scale leaves the dial, runs over the front, over its edge and round the corner. */
let wood: Sink | null = null
function cupboard(): Sink {
  if (wood) return wood
  const s = (wood = new Sink())
  const f = turned([0, 0, 0], 0)
  block(s, at(f, [0, 2, 0]), [1.46, 1.86, 0.94], honey, 0.08, STUFF.wood)
  for (const y of [0.16, 3.92]) block(s, at(f, [0, y, 0]), [1.56, 0.12, 1.04], oak, 0.05, STUFF.wood)
  for (const x of [-1.42, 1.42]) block(s, at(f, [x, 2, 0.94]), [0.1, 1.8, 0.05], oak, 0.02, STUFF.wood)
  // The dial: a white plate, and black figures as a factory prints them.
  lathe(s, at(f, [-0.22, 1.62, 0.95], 0, Math.PI / 2), [[0, 1], [0.05, 1], [0.05, 0.01]], C.white, 24, 0, 'none')
  for (let n = 1; n <= 5; n++) {
    const a = angle(n)
    write(s, at(f, [-0.22 + Math.cos(a) * 0.76, 1.62 + Math.sin(a) * 0.76, 1.02]), String(n), { high: 0.26, colour: INK, middle: true, wobble: 0 })
  }
  // On the front by hand, larger and larger; then on the side.
  const onFront: readonly (readonly [string, number, number])[] = [['6', 0.42, 2.74], ['8', 0.72, 2.5], ['10', 0.98, 2.18], ['12!', 1.08, 1.76]]
  for (const [text, x, y] of onFront) write(s, at(f, [x, y, 0.96], 0, 0, (2 - y) * -0.2), text, { high: 0.3, colour: RED, middle: true, seed: x * 40 })
  const side = at(f, [1.47, 2, 0], Math.PI / 2)
  for (const [i, text] of ['15', '20', '25', '30!!'].entries()) write(s, at(side, [-0.5 + i * 0.36, -0.55 + i * 0.52, 0.02], 0, 0, 0.1), text, { high: 0.34 + i * 0.1, colour: RED, middle: true, seed: i + 3 })
  // Above it its name, and under it what somebody asked for.
  block(s, at(f, [0, 3.32, 0.98]), [1.28, 0.34, 0.04], C.white, 0.02)
  write(s, at(f, [0, 3.32, 1.03]), 'BOUNCE', { high: 0.46, wide: 2.4, middle: true, colour: INK, wobble: 0.4 })
  block(s, at(f, [0.16, 0.42, 0.98], 0, 0, 0.05), [0.62, 0.17, 0.02], C.yellow, 0.01)
  write(s, at(f, [0.16, 0.42, 1.01], 0, 0, 0.05), 'leave it', { high: 0.2, middle: true, colour: INK })
  return s
}

function paint(s: Sink, me: BoxState, state: State, BOX: Readonly<{ x: number; z: number }>): void {
  const t = state.tick - me.hit
  const wave = hopAt(beatOf(state), BOX.x, BOX.z, 0.4), hop = hops(t) + wave.up
  const lean = t < 60 ? Math.sin(t * 0.5) * Math.exp(-t / 16) * 0.16 : 0
  const f = turned([BOX.x, F + hop, BOX.z], 0, 0, lean)
  const k = (t < 60 ? Math.sin(t * 0.5) * Math.exp(-t / 12) * 0.12 : 0) + wave.lands * 0.07
  stamp(s, cupboard(), f, [1 + k, 1 - k, 1 + k])
  const o = at(f, [-0.22, 1.62, 0.99])
  const now = t < 30 ? me.dial + Math.sin(t * 0.8) * 3 * Math.exp(-t / 9) : me.dial
  const a = angle(now)
  // Its arrow is much too long for its plate.
  const long = 1.02
  line(s, o, [0, 0, 0.1], [Math.cos(a) * long, Math.sin(a) * long, 0.1], 0.085, C.orange, 6)
  const tip = at(o, [Math.cos(a) * long, Math.sin(a) * long, 0.1], 0, 0, a - Math.PI / 2)
  tri(s, atIn(tip, [-0.2, -0.04, 0]), atIn(tip, [0.2, -0.04, 0]), atIn(tip, [0, 0.34, 0]), f.z, C.orange)
  lathe(s, at(o, [0, 0, 0], 0, Math.PI / 2), [[0, 0.22], [0.18, 0.19], [0.22, 0.1]], C.ink, 12)
}
/** It hops, as everything here does. */
const hops = (t: number): number => (t < 46 ? Math.abs(Math.sin((t / 46) * Math.PI * 2)) * Math.exp(-t / 22) * 1.1 : 0)

export function setBox(site: Site, later: boolean): void {
  if (!later) return site.actor(box)
  const { x, z } = BOX_LATER
  site.actor(cupboardAt(BOX_LATER))
  // On top of it sits somebody who wants to be a jury. A bump shakes it down onto whoever it was, or he stops beside it.
  const since = (s: State): number => s.tick - ((s.cast[box.id] as BoxState | undefined)?.hit ?? -999)
  duckling(site, 'flips', x, z, -Math.PI / 2, {
    // From farther off it would hang in the loop, right before the sun.
    thinks: 30, y: 4.04, boards: (_me, s, _w, far) => far < 4.6 && (Math.abs(s.ride.v) < 3.5 || since(s) < 30),
    step(me, s) {
      if (me.does === 'waits') me.at = [x, F + 4.04 + hops(since(s) - 2) * 1.3 + hopAt(beatOf(s), x, z, 0.9).up, z]
    },
  })
  site.actor(biscuit)
}

/** The duckling's own paddle, no larger than a biscuit. On his hats it marks each of his falls. */
interface BiscuitState { from: V3 | null; mark: number; since: number }
const FAIR = [3, 2, 6, 1, 4]
const biscuit: Actor<BiscuitState> = {
  id: 'flips.biscuit', at: [BOX_LATER.x, F, BOX_LATER.z], wakes: 1e4, seen: 1e4,
  begin: () => ({ from: null, mark: 0, since: -999 }),
  step(me, s) {
    if (s.fall && !me.from) me.from = s.fall.from.at
    if (s.fall || !me.from) return
    const far = Math.hypot(s.ride.at[0] - me.from[0], s.ride.at[1] - me.from[1], s.ride.at[2] - me.from[2])
    Object.assign(me, { from: null, since: s.tick, mark: far > 22 ? 10 : FAIR[Math.floor(s.tick / 7) % FAIR.length] })
  },
  draw(me, sink, s, shot) {
    const it = s.cast['duckling-flips'] as LiftMe | undefined
    if (!it || Math.hypot(it.at[0] - shot.at[0], it.at[1] - shot.at[1], it.at[2] - shot.at[2]) > 60) return
    const up = it.does === 'waits' ? 0.35 + 0.3 * Math.sin(s.tick * 0.05) : clamp((s.tick - me.since) / 8) * clamp((me.since + 130 - s.tick) / 10)
    const f = turned(it.at, it.yaw)
    // Its face to whoever looks at it.
    const hand = at(f, [0.12, 0.3, 0.3], Math.atan2(shot.at[0] - it.at[0], shot.at[2] - it.at[2]) - it.yaw, 0.5 - up * 0.4)
    small.clear()
    paddle(small, turned([0, 0.22, 0], 0), it.does === 'waits' ? 5 : me.mark)
    stamp(sink, small, hand, 0.24 + 0.05 * up)
  },
}
const small = new Sink()
