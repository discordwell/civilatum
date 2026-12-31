import { add, ball, clamp, cross, hex, lerp, smooth, turned, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { line, puff } from '../../../../roll/props/kit'
import { flamingo } from '../../../cast'
import { beats, nearer, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { waterAt } from '../../../ride/water'
import { STUFF, type Actor, type Site, type World } from '../../../types'

// Forty thousand flamingos have watched him jump, and one of them has understood it. Nobody has told it that one needs a balloon for that. The next time it has one, and looks at him as somebody who has always been able to.

interface Dives extends Beat { /** He is on his way down from the board: since when. */ up: number; /** Where it comes down, and which way it looks; how high it stands there on its feet. */ at: V3; yaw: number; wet: boolean }
const ID = 'coast.dive.last', FROM = { x: -66, z: -286.5 } as const
/** In ticks after he has touched the water: it comes; it is in; and the one with the balloon is down. */
const T = { comes: 40, in: 76, lands: 118, stays: 60 * 40 } as const
/** The one with the balloon is seen from so many ticks on. */
const COMES = 32
/** Which way it looks, against his own; and so far to his right it comes down. */
const LOOKS = Math.PI * 0.8, ASIDE = 5.9, HIGH = 17, TALL = 2.85
const SKY = hex(0x36b3dc), STRING = hex(0xfff8e8), DROP = hex(0xe9fbff)

export function dives(site: Site): void {
  const me: Actor<Dives> = {
    id: ID, at: [-30, 4, -272], wakes: 110, seen: 170, sudden: true,
    begin: () => ({ ...quiet(), up: 0, at: [0, 0, 0], yaw: 0, wet: true }),
    step(m, s, w) {
      const r = s.ride, [x, y, z] = r.at, t = s.tick - m.tick
      if (r.kind !== 'wheel' || s.held) return void (m.up = 0)
      // Off the end of the board, and not only off the hill beside it.
      if (!m.up) { if (r.air && !s.fall && Math.hypot(x - FROM.x, z - FROM.z) < 4 && y > 8 && Math.cos(r.yaw) > 0.5) m.up = s.tick }
      else if (s.tick - m.up > 45 && (s.fall?.hit || r.wet > 0.3 || (!r.air && !s.fall))) {
        m.up = 0
        if (!beats(m, s)) return
      } else if (s.fall && s.tick - m.up > 400) m.up = 0
      if (m.n < 1 || t > 200) return
      if (t === (which(m, 2) === 0 ? T.comes : COMES)) {
        // Before him and well to his right, where the picture is open: he has come up by now, and looks where he is going. Nearer to his way it would be before him in a second, and gone (draw/way.ts).
        const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], at: [number, number] = [x + c * 6 - n * ASIDE, z + n * 6 + c * ASIDE], floor = floorAt(w, ...at)
        Object.assign(m, { at: [at[0], floor.y, at[1]], yaw: r.yaw + LOOKS, wet: floor.wet })
      }
      if (which(m, 2) === 0) {
        if (t === T.comes) say(s, 'whee', 1, add(m.at, [0, HIGH, 0]), 0.6)
        if (t === T.in) say(s, 'plonk', 3, m.at, 1), say(s, 'wave', 1, m.at, 1)
      } else if (t === T.lands) say(s, 'plastic', 2, m.at, 0.5)
    },
    draw(m, sink, s, shot) {
      const t = s.tick - m.tick
      if (m.n < 1 || t < 0 || t > T.stays) return
      const his = m.yaw - LOOKS, less = (ASIDE * (1 - nearer(shot))) / 2, place = add(m.at, [Math.sin(his), 0, Math.cos(his)], -less)
      const goes = smooth((t - T.stays + 60) / 60), bob = m.wet ? 0.07 * Math.sin(s.tick / 23) : 0
      if (which(m, 2) === 0) {
        if (t < T.comes) return
        // As stiff as it is in the sand, and turned over once.
        const u = clamp((t - T.comes) / (T.in - T.comes)), after = Math.max(0, t - T.in), feet = lerp(HIGH, 1.62, u * u) + bob - 3 * goes + 0.35 * Math.exp(-after / 9) * Math.sin(after * 0.5), lean = after ? 0.22 + 0.5 * Math.exp(-after / 16) * Math.sin(after * 0.34) : Math.PI * 0.35 * (1 - u)
        flamingo(sink, upside(add(place, [0, feet, 0]), m.yaw, lean), { seed: 5 })
        if (after && after < 44) splash(sink, place, after, m.wet)
        return
      }
      if (t < COMES) return
      const u = smooth(clamp((t - COMES) / (T.lands - COMES))), after = Math.max(0, t - T.lands), o = add(place, [0, lerp(12, m.wet ? -0.75 : -0.1, u) + bob - 3 * goes, (1 - u) * -3])
      // It looks round at him once it stands there.
      flamingo(sink, turned(o, m.yaw, 0.12 * Math.sin(t * 0.06) * (1 - u) + 0.1 * Math.exp(-after / 14) * Math.sin(after * 0.4)), { turn: 0.9 * smooth((after - 18) / 10), seed: 2, left: 0.6 * smooth((after - 14) / 8) })
      const k = 1 - smooth((after - 70) / 80), hand = add(o, [0, TALL * 0.93, 0]), top = add(hand, [0.5 * Math.sin(t * 0.05), 3.3 + (1 - k) * 14, 0.4 * Math.cos(t * 0.04)])
      if (k <= 0) return
      if (k === 1) line(sink, turned([0, 0, 0], 0), hand, top, 0.025, STRING, 4)
      ball(sink, turned(add(top, [0, 1, 0], 0.95), t * 0.01), [0.86, 1, 0.86], SKY, STUFF.gloss, 18)
    },
  }
  site.actor(me)
}
/** The ground there, or the water if that is higher. */
export function floorAt(w: World, x: number, z: number): { y: number; wet: boolean } {
  const y = w.solid.under(x, 3, z)?.y ?? -9, sea = waterAt(w, x, z) ?? -99
  return sea > y ? { y: sea, wet: true } : { y, wet: false }
}
function upside(o: V3, yaw: number, lean: number): Frame {
  const f = turned(o, yaw, 0, lean)
  return { o: f.o, x: f.x, y: [-f.y[0], -f.y[1], -f.y[2]], z: cross(f.x, [-f.y[0], -f.y[1], -f.y[2]]) }
}
/** What flies up where somebody has gone in head first. */
export function splash(s: Sink, o: V3, t: number, wet: boolean): void {
  const c = wet ? DROP : hex(0xf0d9a4)
  for (let i = 0; i < 20; i++) {
    const a = i * 2.4, v = 1.3 + ((i * 0.618) % 1) * 1.9, u = t / 60, y = (4.2 + 3.4 * ((i * 0.377) % 1)) * u - 7.2 * u * u, r = (0.2 - 0.1 * ((i * 0.77) % 1)) * (1 - t / 50)
    if (y > -0.1 && r > 0) puff(s, turned(add(o, [Math.cos(a) * v * u * 1.5, y, Math.sin(a) * v * u * 1.5]), a), [r, r * 1.25, r], c, 6, wet ? STUFF.gloss : STUFF.matt)
  }
}
