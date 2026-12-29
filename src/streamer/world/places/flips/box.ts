import { atIn, Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { paddle } from '../../../roll/props'
import { at, block, honey, lathe, line, oak, puff } from '../../../roll/props/kit'
import { duckling } from '../../isle/duckling'
import type { LiftMe } from '../../isle/lift'
import { say } from '../../ride/moments'
import { INK, write } from '../../signs'
import type { Actor, Body, Site, State } from '../../types'
import { canvas, givesAt, type CanvasState } from './canvas'
import { BOX, F } from './plan'
import { C } from './shapes'

// BOUNCE: a cupboard with a dial. Its scale goes from 1 to 5 and then on by hand, over the wood, over the edge and round the
// corner to 30. Whoever runs into it turns it up.

export interface BoxState { dial: number; hit: number }
const HALF: V3 = [1.5, 2, 1]
const STEP = [12, 17, 22, 27, 30]

export const box: Actor<BoxState> = {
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
  draw(me, sink, s) { paint(sink, me, s.tick) },
}

/** On its front from 1 to 5, then up over the edge and round the corner: the dial's hand reaches as far as the front does. */
const angle = (n: number): number => Math.PI * (1.12 - 0.052 * n * (n < 6 ? 2.2 : 1) - (n < 6 ? 0 : 0.36))

function paint(s: Sink, me: BoxState, tick: number): void {
  const t = tick - me.hit
  const hop = hops(t)
  const lean = t < 60 ? Math.sin(t * 0.5) * Math.exp(-t / 16) * 0.16 : 0
  const f = turned([BOX.x, F + hop, BOX.z], 0, 0, lean)
  block(s, at(f, [0, 2, 0]), [1.46, 1.86, 0.94], honey, 0.08)
  for (const y of [0.16, 3.92]) block(s, at(f, [0, y, 0]), [1.56, 0.12, 1.04], oak, 0.05)
  for (const x of [-1.42, 1.42]) block(s, at(f, [x, 2, 0.94]), [0.1, 1.8, 0.05], oak, 0.02)
  const o = at(f, [0, 1.75, 0.99])
  puff(s, at(f, [0, 1.75, 0.96]), [1.02, 1.02, 0.05], C.white, 20)
  const now = t < 30 ? me.dial + Math.sin(t * 0.8) * 3 * Math.exp(-t / 9) : me.dial
  const a = angle(now)
  const tip = atIn(o, [Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.09])
  line(s, o, [0, 0, 0.09], [Math.cos(a) * 0.86, Math.sin(a) * 0.86, 0.09], 0.075, C.orange, 6)
  puff(s, { ...o, o: tip }, [0.13, 0.13, 0.08], C.orange, 8)
  lathe(s, at(o, [0, 0, 0], 0, Math.PI / 2), [[0, 0.24], [0.16, 0.2], [0.2, 0.1]], C.ink, 12)
  for (let n = 1; n <= 5; n++) mark(s, o, angle(n), 0.76, String(n), 0.24)
}
/** It hops, as everything here does. */
const hops = (t: number): number => (t < 46 ? Math.abs(Math.sin((t / 46) * Math.PI * 2)) * Math.exp(-t / 22) * 1.1 : 0)
function mark(s: Sink, o: ReturnType<typeof turned>, a: number, r: number, text: string, high: number): void {
  write(s, at(o, [Math.cos(a) * r, Math.sin(a) * r, 0.07]), text, { high, colour: INK, middle: true })
}

export function setBox(site: Site, later: boolean): void {
  site.actor(box)
  if (!later) return
  // On top of it sits somebody who wants to be a jury. A bump shakes it down onto whoever it was, or he stops beside it.
  const since = (s: State): number => s.tick - ((s.cast[box.id] as BoxState | undefined)?.hit ?? -999)
  duckling(site, 'flips', BOX.x, BOX.z, -Math.PI / 2, {
    y: 4.04, boards: (_me, s, _w, far) => far < 4.6 && (Math.abs(s.ride.v) < 3.5 || since(s) < 30),
    step(me, s) {
      if (me.does === 'waits') me.at = [BOX.x, F + 4.04 + hops(since(s) - 2) * 1.3, BOX.z]
    },
  })
  site.actor(biscuit)
}

/** The duckling's own paddle, no larger than a biscuit. On his hats it marks each of his falls. */
interface BiscuitState { from: V3 | null; mark: number; since: number }
const FAIR = [3, 2, 6, 1, 4]
const biscuit: Actor<BiscuitState> = {
  id: 'flips.biscuit', at: [BOX.x, F, BOX.z], wakes: 1e4, seen: 1e4,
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
