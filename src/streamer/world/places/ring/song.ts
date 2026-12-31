import { add, box, cross, hex, mul, sub, turned, unit, type Sink } from '../../../deadwatch/ending/mesh'
import { block, ink, puff, white } from '../../../roll/props/kit'
import { TUNE } from '../../../roll/music'
import { laid } from '../../cast/paint'
import { cheer } from '../../isle/finds'
import { say } from '../../ride'
import { STUFF, type Actor, type RGB, type Shot, type Site, type V3, type Wheel } from '../../types'
import { along, LONG, whereOn } from './road'

// The singing road: 32 planks across the ring, four to a turn of the cheese. At 8 m/s they are the tune of the game, five
// notes a second; slower it sags, and backwards it plays backwards. The first metres ease the wheel round, so that the thunk
// falls on every fourth plank.

const FROM = 40
export const PLANKS = 32
const GAP = (2 * Math.PI) / 4
const NOTES = TUNE.slice(0, 4).flat()
const [LOW, TOP] = [71, 84]
/** Ticks a note goes up before it is gone. */
const RISES = 60
/** From red, low, to violet. */
const PAINTS = [0xef273a, 0xff6018, 0xffa21a, 0xffd23a, 0x9ad62e, 0x1dc471, 0x12b5b0, 0x2f8dee, 0x6a5ae0, 0xb04fd6].map(hex)
const paintOf = (m: number | null): RGB => (m === null ? [0.93, 0.87, 0.76] : PAINTS[Math.round(((m - LOW) / (TOP - LOW)) * (PAINTS.length - 1))])

interface SongMe {
  /** The tick at which each was hit last. */
  hit: number[]
  /** The plank whose middle he has passed last, or null while he is not on the road; how many in a row were clean, and the tick of the last whole tune. */
  on: number | null
  clean: number
  sung: number
  /** Notes in the air. */
  up: { i: number; tick: number }[]
}

export function song(site: Site): void {
  const at = Array.from({ length: PLANKS }, (_, i) => {
    const p = along(FROM + i * GAP)
    return { ...p, y: site.land(p.x, p.z) }
  })
  const mid = at[PLANKS / 2]
  // Nearly all of them lie still in every picture.
  const still = at.map((p, i) => laid((one) => plank(one, p, NOTES[i], TREMBLES, -1, 0)))
  const me: Actor<SongMe> = {
    id: 'song', at: [mid.x, mid.y, mid.z], wakes: 230, seen: 230, sudden: true,
    begin: () => ({ hit: at.map(() => -1e6), on: null, clean: 0, sung: -1e6, up: [] }),
    step(m, s) {
      m.up = m.up.filter((n) => s.tick - n.tick < RISES)
      const r = s.ride
      if (Math.hypot(r.at[0] - mid.x, r.at[2] - mid.z) > 45) return
      const { s: here, side } = whereOn(r.at[0], r.at[2])
      // From where the first plank begins, in planks.
      const d = here > LONG / 2 + FROM ? here - LONG : here
      const u = (d - FROM) / GAP
      if (r.kind === 'wheel' && !s.fall && !r.air && Math.abs(side) < 4) ease(r, u, at[0].yaw)
      // It sounds under the middle of the wheel, where the notch is, and not where he first touches it: or each note comes a third of a beat before the band's.
      const [was, now] = [m.on, !s.fall && !r.air && Math.abs(side) < 4.1 && u > -1 && u < PLANKS ? Math.floor(u + 0.03) : null]
      if (now === was) return
      m.on = now
      if (now === null) return
      // Set down on it, he plays the one he has come down on; else the one between here and there.
      const on = was === null || Math.abs(now - was) > 1 ? (Math.abs(u - Math.round(u)) < 0.32 ? Math.round(u) : -1) : Math.max(was, now)
      if (on < 0 || on >= PLANKS) return
      const note = NOTES[on]
      m.hit[on] = s.tick
      const v = Math.abs(r.v)
      const right = Math.abs(side) < 2.2
      if (note !== null) {
        // Outside the middle it is the plank's end, and that is out of tune.
        say(s, 'note', 1, [at[on].x, at[on].y, at[on].z], Math.min(1, v / 8), `bar:${right ? note : note + (side > 0 ? 1 : -1)}:${on}`)
        m.up.push({ i: on, tick: s.tick })
      } else say(s, 'plank', 1, [at[on].x, at[on].y, at[on].z], Math.min(1, v / 8))
      m.clean = on === 0 ? 1 : right && v > 5.5 && m.clean === on ? on + 1 : 0
      if (m.clean < PLANKS) return
      m.clean = 0
      m.sung = s.tick
      say(s, 'tune', 4, r.at, 1)
    },
    draw(m, sink, s, shot) {
      const far = Math.hypot(mid.x - shot.at[0], mid.z - shot.at[2])
      for (let i = 0; i < PLANKS; i++) {
        const [t, wave] = [s.tick - m.hit[i], s.tick - m.sung - i * 2]
        if (far <= 70 && t >= TREMBLES && (wave < 0 || wave >= WAVE)) still[i](sink)
        else plank(sink, at[i], NOTES[i], t, wave, far)
      }
      for (const n of m.up) if (s.tick - n.tick < RISES) note(sink, at[n.i], paintOf(NOTES[n.i]), (s.tick - n.tick) / 60, n.i, shot, add(s.ride.at, [0, 2, 0]))
      cheer(sink, s, shot, (s.tick - m.sung) / 100, m.sung, 5.4, 40)
    },
  }
  site.actor(me)
}

/** Turns the wheel a little as he comes, so that its notch meets the planks. */
function ease(r: Wheel, u: number, yaw: number): void {
  const forward = Math.cos(r.yaw - yaw) > 0
  const left = forward ? -u : u - (PLANKS - 1)
  if (left < -0.2 || left > 5 || r.v < 2) return
  // The next plank that is a fourth one, seen from this side.
  const beat = left * GAP + (forward ? 0 : 3 * GAP)
  const off = Math.atan2(Math.sin(r.turn + beat), Math.cos(r.turn + beat))
  r.turn -= off * 0.07
}

/** So many ticks a plank trembles after him, and so long the wave that runs through them at the end lifts each. */
const TREMBLES = 34, WAVE = 26
function plank(s: Sink, p: { x: number; y: number; z: number; yaw: number }, n: number | null, t: number, wave: number, far: number): void {
  // It goes down, comes back and trembles.
  const u = Math.max(0, 1 - t / TREMBLES)
  const sinks = u ? -0.09 * Math.cos(t * 0.75) * u * u : 0
  const w = wave >= 0 && wave < WAVE ? Math.sin((wave / WAVE) * Math.PI) * 0.5 : 0
  const c = paintOf(n)
  const lit: RGB = u || w ? [Math.min(1.25, c[0] + (u * u + w) * 0.4), Math.min(1.25, c[1] + (u * u + w) * 0.4), Math.min(1.25, c[2] + (u * u + w) * 0.4)] : c
  // As on a xylophone: the deeper, the longer. A rest is a thin bare lath.
  const half = n === null ? 2.6 : 4.35 - ((n - LOW) / (TOP - LOW)) * 1.35
  const f = turned([p.x, p.y + 0.07 + sinks + w, p.z], p.yaw)
  if (far > 70) return box(s, f, [n === null ? 0.24 : 0.56, 0.08, half], lit, STUFF.wood)
  block(s, f, [n === null ? 0.22 : 0.56, n === null ? 0.05 : 0.09, half], lit, 0.05, n === null ? STUFF.wood : STUFF.gloss)
  if (n === null) return
  for (const k of [-1, 1]) puff(s, turned(add(f.o, f.z, k * (half - 0.55)), 0), [0.13, 0.13, 0.13], white, 6, 1)
}

/** So many metres beside him, as one sees it, a note goes by that is nearer to the eye than he is. */
const CLEAR = 2.6
/** Never between him and the eye: the page of Big Cheese begins here, and there one wants to see his face. */
function besides(o: V3, him: V3, shot: Shot): V3 {
  const to = sub(him, shot.at), far = Math.hypot(...to), way = mul(to, 1 / far), d = sub(o, shot.at)
  const along = d[0] * way[0] + d[1] * way[1] + d[2] * way[2]
  if (along > far + 1 || along < 0.5) return o
  const right = unit(cross(way, [0, 1, 0])), aside = d[0] * right[0] + d[1] * right[1] + d[2] * right[2]
  // As much nearer as it is, so much larger it looks, and so much less far aside it need be.
  const least = CLEAR * Math.max(0.35, along / far) * Math.min(1, far + 1 - along)
  return Math.abs(aside) >= least ? o : add(o, right, (aside < 0 ? -least : least) - aside)
}

/** An eighth note as tall as he is goes up into the air. */
export function note(s: Sink, p: { x: number; y: number; z: number; yaw?: number }, c: RGB, t: number, i: number, shot: Shot, him?: V3): void {
  const u = (t * 60) / RISES
  // From the ends of the planks, left and right by turns: in the middle he rolls. On the rainbow it goes up behind him, where it is told to.
  const end = (i % 2 ? 1 : -1) * (3.1 + 0.5 * Math.sin(i * 2.4)), [dx, dz] = p.yaw === undefined ? [Math.sin(i * 2.4) * 0.8, Math.cos(i * 2.4) * 0.8] : [Math.sin(p.yaw) * end, Math.cos(p.yaw) * end]
  const up: V3 = [p.x + dx, p.y + 1 + 4.2 * u ** 0.7 + 0.25 * Math.sin(t * 7), p.z + dz], o = him ? besides(up, him, shot) : up
  const z = unit(sub(shot.at, o))
  const x0 = unit(cross(shot.up, z)), y0 = cross(z, x0)
  const a = 0.18 * Math.sin(t * 6 + i)
  const x = add(mul(x0, Math.cos(a)), y0, Math.sin(a)), y = add(mul(y0, Math.cos(a)), x0, -Math.sin(a))
  const k = Math.min(1, t * 9) * Math.min(1, (1 - u) * 5) * 0.8
  for (const [fat, tint, back] of [[0.1, ink, -0.03], [0, c, 0]] as const) {
    const at = (u1: number, v: number): V3 => add(add(add(o, x, u1 * k), y, v * k), z, back)
    s.room(48)
    for (let j = 0; j < 12; j++) {
      const q = (b: number): V3 => [Math.cos((b / 12) * 6.283), Math.sin((b / 12) * 6.283), 0]
      const [g, h] = [q(j), q(j + 1)]
      const e = (v: V3): V3 => at(-0.28 + v[0] * (0.38 + fat) + v[1] * 0.08, -0.5 + v[1] * (0.27 + fat))
      for (const c1 of [at(-0.28, -0.5), e(g), e(h)]) s.corner(c1[0], c1[1], c1[2], z[0], z[1], z[2], tint, STUFF.flat)
    }
    const bar = (a1: number, b1: number, a2: number, b2: number, a3: number, b3: number, a4: number, b4: number): void =>
      s.quad(at(a1, b1), at(a2, b2), at(a3, b3), at(a4, b4), z, tint, STUFF.flat)
    bar(-fat, -0.5, 0.12 + fat, -0.5, 0.12 + fat, 0.72 + fat, -fat, 0.72 + fat)
    bar(-fat, 0.72 + fat, 0.62 + fat, 0.36 + fat, 0.62 + fat, 0.1 - fat, -fat, 0.42 - fat)
  }
}
