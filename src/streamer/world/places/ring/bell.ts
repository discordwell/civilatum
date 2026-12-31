import { add, atIn, box, hex, mix3, smooth, turned, within, type Frame, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, gold, ink, lathe, line, metal, oak, puff, red, sides, teal, wheat, white } from '../../../roll/props/kit'
import { wears } from '../../hero/worn'
import { beats, quiet, which, type Beat } from '../../isle/beat'
import { cheer, confetti, rays } from '../../isle/finds'
import { mouths } from '../../isle/mouth'
import { crownOf } from '../../isle/tower'
import { whatFor } from '../../isle/whatfor'
import { say } from '../../ride'
import { regard } from '../../ride/regard'
import { STUFF, type Actor, type Body, type RGB, type Site, type State, type V3 } from '../../types'
import { along } from './road'

// The tower with the bell. A sprung board, and a tin can on a rail: jump on the board and up it goes, a tap 4 m, a held jump 9,
// one on the thunk all 14. DING. It teaches the thunk to whoever goes right at the first crossing.

const TALL = 14, G = 19
interface BellMe { on: boolean; y: number; v: number; press: number; rung: number; best: number; /** How often he has rung it; and the second time running it comes off: when, and when it goes home again. */ beat?: Beat; off?: number; home?: number }
/** Ticks it flies to him, ticks he has it on, and ticks it flies home. */
const FALLS = 30, WORN = 92, HOME = 44

export function bell(site: Site): void {
  // Its board lies on the inner half of the road: whoever keeps right rolls over it, and wonders. The tower stands beside it.
  const { x, z, yaw } = along(1012, 8)
  const on = along(1012, 3.6)
  const f = turned([x, site.land(on.x, on.z), z], yaw + Math.PI / 2)
  const pad = at(f, [4.4, 0.02, 0])
  // It stands there for good: the eye has to know of it, and goes round it.
  site.draw((s) => box(s, { ...f, o: atIn(f, [0, TALL / 2, 0]) }, [0.55, TALL / 2, 0.55], metal), { solid: 'only', floor: 'metal' })
  mouths(site, 'bell.mouths', [{ at: pad.o, deep: 13 }])
  const me: Actor<BellMe> = {
    id: 'bell', at: f.o, wakes: 130, seen: 260,
    begin: () => ({ on: false, y: 0, v: 0, press: 0, rung: 0, best: 0 }),
    step(m, s) {
      m.press *= 0.86
      loose(m, s)
      const [dx, dz] = [s.ride.at[0] - pad.o[0], s.ride.at[2] - pad.o[2]]
      const over = !s.fall && !s.ride.air && Math.abs(dx * pad.x[0] + dz * pad.x[2]) < 1.7 && Math.abs(dx * pad.z[0] + dz * pad.z[2]) < 1.7
      // Only rolled over, the can gives a hop: there is something to find out here.
      if (over && !m.on && m.y <= 0) {
        m.press = 0.4
        m.v = Math.sqrt(2 * G * 0.8)
        say(s, 'board', 1, pad.o, 0.2, 'bell')
      }
      m.on = over
      if (m.y <= 0 && m.v <= 0) return
      m.v -= G / 60
      m.y += m.v / 60
      if (m.y >= TALL - 1.1 && m.v > 0) {
        m.y = TALL - 1.1
        m.v *= -0.25
        m.rung = s.tick
        say(s, 'ding', 5, atIn(f, [0, TALL, 0]), 1, 'bell')
        if (beats((m.beat ??= quiet()), s) && which(m.beat, 2) === 1 && !s.fall) [m.off, m.home] = [s.tick, 0]
      }
      if (m.y > 0) return
      m.y = 0
      say(s, 'can', 1, f.o, Math.min(1, -m.v / 16), 'bell')
      m.v = m.v < -5 ? -m.v * 0.3 : 0
    },
    body: () => [
      { shape: 'box', f: { ...pad, o: atIn(pad, [0, 0.1, 0]) }, half: [1.7, 0.14, 1.7], floor: 'wood' },
    ] as Body[],
    hit(m, i, hard, s) {
      if (i !== 0 || hard < 2.2 || (s.ride.kind === 'wheel' && s.ride.at[1] < f.o[1] + 0.1)) return
      m.press = 1
      m.on = true
      const high = Math.min(TALL + 1, 4 + Math.max(-2.5, (hard - 4.2) * 2.2) + s.hats.length * 0.3)
      m.v = Math.max(m.v, Math.sqrt(2 * G * Math.max(0.6, high)))
      m.best = Math.max(m.best, high)
      say(s, 'board', 2, pad.o, Math.min(1, hard / 9), 'bell')
    },
    draw(m, sink, s, shot) {
      tower(sink, f, pad, m, s.tick)
      const t = (s.tick - m.rung) / 100
      const o = atIn(f, [0, TALL, 0])
      flies(sink, m, s, o)
      if (!m.rung || t >= 1 || m.off) return
      rays(sink, o, shot, t, s.tick / 60, 6)
      confetti(sink, o, t, m.rung, 50)
      cheer(sink, s, shot, t, m.rung)
      whatFor(sink, s, shot, 'all the way up', t)
    },
  }
  site.actor(me)
  const from = along(985, 3.6)
  site.spot('bell', from.x, from.z, from.yaw)
}

// ---- the second time it comes off

/** It comes down over his head, and stays there until it has rung itself out. */
function loose(m: BellMe, s: State): void {
  if (!m.off) return
  const t = s.tick - m.off
  if (!m.home) {
    if (t === FALLS && !s.fall) say(s, 'clang', 4, s.ride.at, 0.8)
    if (t < FALLS + WORN && !s.fall && !s.held) return
    m.home = s.tick
    say(s, 'popOut', 2, s.ride.at, 1)
    if (s.ride.kind === 'wheel' && !s.fall) regard(s.ride)
  } else if (s.tick - m.home >= HOME) {
    m.off = m.home = 0
    say(s, 'can', 2, s.ride.at, 0.7)
  }
}
const onHim = (m: BellMe | undefined, s: State): number => (m?.off && !m.home && s.tick - m.off >= FALLS ? s.tick - m.off - FALLS : -1)
/** Through the air, to him and back. */
function flies(sink: Sink, m: BellMe, s: State, home: V3): void {
  if (!m.off || onHim(m, s) >= 0) return
  const u = m.home ? 1 - (s.tick - m.home) / HOME : (s.tick - m.off) / FALLS, to = add(crownOf(s).o, [0, 1, 0], 0.25), p = mix3(home, to, u), high = m.home ? 5 : 2.5
  ringer(sink, turned(add(p, [0, 1, 0], high * 4 * u * (1 - u)), u * 4, 0, m.home ? 0 : 6.283 * smooth(u)), 1 + 0.32 * u)
}
wears('ring.bell', {
  pose(p, s) {
    const m = s.cast.bell as BellMe | undefined, u = onHim(m, s), after = m?.home ? s.tick - m.home : -1
    if (u >= 0) Object.assign(p, { hands: [[0.3, 0.42, -0.72], [0.3, 0.42, 0.72]], cock: 0.12 * Math.sin(u * 0.5), nod: 0.04 })
    else if (after >= 0) Object.assign(p, { dizzy: 1 - after / HOME, cock: 0.3 * Math.sin(after * 0.2) })
  },
  draw(sink, s, { head }) {
    const u = onHim(s.cast.bell as BellMe | undefined, s)
    if (u < 0) return
    const rings = Math.exp(-u / 32) * 0.11, k = Math.hypot(...head.y)
    ringer(sink, at({ ...head, o: atIn(head, [0.05, 0.98, 0]) }, [0, 0, 0], 0, rings * Math.sin(u * 1.9), rings * Math.sin(u * 2.3 + 1)), 1.46 * k / 0.81, k)
  },
})

const bands = [teal, wheat, gold, hex(0xff8a1e), red]
function tower(s: Sink, f: Frame, pad: Frame, m: BellMe, tick: number): void {
  // A tall board that gets hotter towards the top, with a rail for the can.
  for (let i = 0; i < 5; i++) {
    const h = (TALL - 1.4) / 10
    block(s, at(f, [0, 0.9 + h + i * h * 2, 0]), [0.12, h, 0.78 - i * 0.05], bands[i], 0.05)
    for (const k of sides) block(s, at(f, [0, 0.9 + h + i * h * 2, k * (0.86 - i * 0.05)]), [0.18, h, 0.1], white, 0.03)
    // A stroke for each metre, longer where a jump ends.
    for (let j = 0; j < 3; j++) box(s, at(f, [0.13, 0.9 + h * (0.35 + j * 0.65) + i * h * 2, 0.45]), [0.02, 0.035, j === 1 ? 0.24 : 0.13], ink)
  }
  line(s, f, [0.24, 0.6, 0], [0.24, TALL - 0.9, 0], 0.05, metal, 6)
  block(s, at(f, [0, 0.42, 0]), [0.9, 0.42, 1.3], oak, 0.1)
  // Lamps up both sides: they light as the can goes by.
  for (let i = 0; i < 9; i++) for (const k of sides) {
    const y = 1.6 + i * 1.36
    const lit = m.y + 1 > y
    puff(s, at(f, [0.2, y, k * (0.86 - i * 0.028)]), [0.12, 0.12, 0.12], lit ? hex(0xfff2a0) : hex(0xb98a5a), 6, lit ? STUFF.glow : 1)
  }
  // The can.
  const can = at(f, [0.42, 1.0 + m.y, 0], 0, 0, m.v * 0.01)
  lathe(s, can, [[-0.32, 0.27, metal], [-0.26, 0.29, red], [0.2, 0.29, metal], [0.27, 0.27]], red, 12, 1)
  box(s, at(can, [0.28, -0.03, 0]), [0.02, 0.13, 0.16], white)
  // The bell swings when it was hit.
  const t = (tick - m.rung) / 60
  const swing = m.rung && t < 4 ? 0.5 * Math.sin(t * 11) * Math.exp(-t * 1.1) : 0
  const hung = at(f, [0.2, TALL + 0.75, 0], 0, 0, swing)
  line(s, f, [0, TALL - 0.6, 0.0], [0.05, TALL + 1, 0], 0.09, oak, 6)
  line(s, f, [-0.05, TALL + 0.95, 0], [0.35, TALL + 0.95, 0], 0.08, oak, 6)
  if (!m.off) ringer(s, hung)
  // The board one lands on, on two springs, with a target on it.
  const press = m.press * 0.2
  const lid = within(pad, turned([0, 0.22 - press, 0], 0))
  for (const u of [-1, 1]) for (const v of [-1, 1]) lathe(s, at(pad, [u * 1.2, -0.05, v * 1.2]), [[0, 0.17], [0.22 - press, 0.17]], metal, 7, 1)
  block(s, lid, [1.7, 0.07, 1.7], red, 0.05)
  for (const [r, c, y] of [[1.35, white, 0.075], [0.95, red, 0.085], [0.5, white, 0.095]] as const) lathe(s, at(lid, [0, y, 0]), [[0, r], [0.006, r]], c, 20, 0, 'top')
  line(s, f, [0.9, 0.2, 0], atInv(f, pad), 0.07, metal, 6)
}
const BRASS = hex(0xd98f12)
const SHAPE: readonly (readonly [y: number, r: number, c?: RGB])[] = [[-1, 0.88], [-0.95, 0.9], [-0.89, 0.86], [-0.86, 0.8, BRASS], [-0.81, 0.77], [-0.68, 0.67], [-0.52, 0.6], [-0.36, 0.56], [-0.32, 0.55, BRASS], [-0.27, 0.54], [-0.14, 0.49], [-0.04, 0.4], [0.03, 0.25], [0.05, 0.12, BRASS], [0.1, 0.1], [0.14, 0.16], [0.2, 0.15], [0.25, 0.05]]
/** The bell, hanging from its frame's origin; `k`: so much larger. */
const ringer = (s: Sink, f: Frame, k = 1, own = 1): void => {
  const q = k / own
  // A lip, a waist, a shoulder and a knob: seen from near by a plain cone was a lampshade.
  lathe(s, f, SHAPE.map(([y, r, c]): [number, number, RGB] => [y * q, r * q, c ?? gold]), gold, own === 1 && k === 1 ? 16 : 30, STUFF.gloss)
  if (own === 1) puff(s, at(f, [0, -1.02 * q, 0]), [0.17 * q, 0.2 * q, 0.17 * q], ink, 8)
}
const atInv = (f: Frame, g: Frame): V3 => {
  const d = [g.o[0] - f.o[0], g.o[1] - f.o[1], g.o[2] - f.o[2]]
  const k = (a: V3): number => a[0] * d[0] + a[1] * d[1] + a[2] * d[2]
  return [k(f.x) - 1.6, k(f.y) + 0.2, k(f.z)]
}
