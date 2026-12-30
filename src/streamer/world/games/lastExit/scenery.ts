// What moves beside the road and is not in the way: Mr. Hobbs, the kid on the way to the loo, and the wires the storm sucks in.
import { atIn, hex, Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease } from '../../../roll/math'
import { at, block, ink, sides, tau, white } from '../../../roll/props/kit'
import { dog, kid } from '../../cast'
import { loo } from '../../places/exit/station'
import { sideWire } from '../../places/exit/wires'
import { frameOf } from '../../ride/cars'
import { write } from '../../signs'
import { hobbs } from '../../things'
import type { Car, State } from '../../types'
import { LOO, poleAt, POLES } from './desert'
import { awake } from './folk'
import { roundOf } from './goods'
import { hobbsAt } from './gossip'
import { runt } from './home'
import type { Trip } from './state'
import { GANTRY_AT, HOBBS } from './street'
import { awayOf, bushAt, kidAt, WAIT } from './trip'
import { at as wayAt, beside, FROM } from './way'

export function scenery(s: Sink, r: Trip, st: State) {
  const c = st.ride as Car, { tick } = st
  if (r.way < FROM.bridge && r.phase !== 'pack') {
    mows(s, tick)
    boards(s, r.level)
  }
  if (Math.abs(r.way - LOO.way) < 130) {
    const t = r.phase === 'wait' ? (tick - r.since) / 60 : 99
    const open = roundOf(r.level).goes === 'storm' ? 0 : r.phase === 'wait' ? ease((t - 2.4) / 0.4) * (1 - ease((t - WAIT.in) / 0.14)) + ease((t - WAIT.comes) / 0.12) : r.stopped ? 1 : 0
    const f = turned(beside(LOO.way, LOO.off, 0), wayAt(LOO.way).yaw + tau / 4)
    loo(s, f, open * 1.9)
    write(s, at(f, [1.52, 2.35, 1.5], tau / 4), 'out of\norder\n(works)', { high: 0.21, colour: ink, fat: 0.62, middle: true, seed: 6 })
    // It is behind there, and too big for it.
    const away = awayOf(r, tick)
    if (away > 0) runt(s, turned(beside(LOO.way - 4.6, LOO.off - 0.3, -7 + 8.4 * away + Math.sin(tick / 9) * 0.05), wayAt(LOO.way).yaw - 0.25), 0.062, { shut: t > WAIT.in ? 1 : 0, time: tick / 60 })
    if (r.phase === 'wait' && !r.stopped && t > WAIT.out && t < WAIT.back && !(t > WAIT.in && t < WAIT.comes)) {
      const out = atIn(frameOf(c), [-0.7, 0, 2.2]), p = kidAt(t, out), q = kidAt(t + 0.05, out)
      const f = turned(p, Math.atan2(p[2] - q[2], q[0] - p[0]), 0, 0)
      const { goes } = roundOf(r.level)
      if (goes === 'dog') dog(s, f, { talk: 0.7, lean: Math.sin(t * 24) * 0.12, wave: 0.4 + 0.4 * Math.sin(t * 24), point: 0.4 - 0.4 * Math.sin(t * 24), live: awake(tick, 'dog') })
      else if (goes === 'kid') kid(s, f, { run: 1, step: t * 3.1, talk: 0.5, spin: t * 2, live: awake(tick, 'kid') })
    }
  }
  if (r.phase === 'wait' && r.stopped) {
    const t = (tick - r.since) / 60, side: V3 = [Math.sin(c.yaw), 0, Math.cos(c.yaw)]
    if (t > 0.9) kid(s, turned(bushAt(c.at, side, t), c.yaw + (t < 1.9 ? -1 : 1) * tau / 4), { run: 1, step: t * 3.1, spin: t * 2, live: awake(tick, 'kid') })
  }
  if (r.way > FROM.bridge - 60 && r.way < FROM.nothing + 80) wires(s, r, c.at, tick)
}

/** Under the title a board says which round it is; they are nailed over each other, and HOME is on the back. */
const nailed = new Map<number, Sink>()
function boards(s: Sink, level: number) {
  if (!level) return
  let m = nailed.get(level)
  if (!m) {
    nailed.set(level, m = new Sink())
    const all = Array.from({ length: Math.min(level, 5) }, (_, i) => roundOf(level - Math.min(level, 5) + i + 1).board).filter((t) => t !== null)
    all.forEach((text, i) => {
      const f = turned([-0.95 - i * 0.12, 11.6 - Math.sin(i * 4) * 0.35, Math.sin(i * 2.3) * 1.1], -Math.PI / 2, 0, Math.sin(i * 3.1 + 1) * 0.07)
      block(m!, f, [4.6, 0.95, 0.09], i % 2 ? white : hex(0xffdf4a), 0.05)
      write(m!, at(f, [0, 0, -0.11], Math.PI), text, { high: 1.05, wide: 8.4, lines: 1, seed: level + i })
    })
  }
  stamp(s, m, turned(beside(GANTRY_AT, 0), wayAt(GANTRY_AT).yaw))
}

/** Behind his mower, up and down. */
function mows(s: Sink, tick: number) {
  const { at: p, back } = hobbsAt(tick)
  hobbs.pose(s, turned(p, wayAt(HOBBS).yaw + (back ? Math.PI : 0)), { time: tick / 60 })
}

/** From pole to pole. */
function wires(s: Sink, r: Trip, me: V3, tick: number) {
  const front = r.storm.x
  for (let i = 0; i < POLES.length; i++) {
    const a = poleAt(POLES[i]!), b = POLES[i + 1] === undefined ? null : poleAt(POLES[i + 1]!)
    if (Math.hypot(a[0] - me[0], a[2] - me[2]) > 240 || a[0] < front - 30) continue
    if (!b || POLES[i + 1]! - POLES[i]! > 60) continue
    const top = (p: V3): V3 => [p[0], p[1] + 9.5, p[2]]
    if (b[0] < front) continue
    // Taut, it hums.
    const sag = 1.1 - 0.7 * clamp(1 - (a[0] - front) / 60) + Math.sin(tick * 0.7 + i) * 0.03
    for (const k of sides) sideWire(s, top(a), top(b), k, sag)
  }
}
