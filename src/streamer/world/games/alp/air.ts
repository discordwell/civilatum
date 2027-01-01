import { cross, dice, sub, unit } from '../../../deadwatch/ending/mesh'
import { flake } from '../../isle/pocket/smoke'
import { lastSaid } from '../../ride/moments'
import { heightAt } from '../../solid'
import type { RGB, Shot, Sink, State, V3, World } from '../../types'
import { bellMe, bellsOf, GREAT, middleOf, RUNS, type Bell } from '../../alp/bells'
import { rang } from '../../alp/now'
import { ALP } from '../../alp/stuff'

// What a bell does to the air: its brass flashes in the sun, so that one sees from the other end of the alp where there is one; and when it has rung, petals and seeds fly up where the ring runs through the grass, and birds go up. All of it is worked out from the tick and
// belongs to nobody, so it is drawn by the game, anew in every picture.

const seedOf = (id: string): number => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
const add3 = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const ease = (u: number): number => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v) }

/** How bright it flashes now, 0 to 1. Every few seconds, each at a pace of its own; the one he hears in the wind right then, too. */
export function flashOf(s: State, b: Bell): number {
  const seed = seedOf(b.id), every = 3.1 + (seed % 7) * 0.28, t = (s.tick / 60 + seed * 0.37) % every, me = bellMe(s, b.id)
  const by = Math.sin(Math.PI * Math.min(1, t / 0.62)) ** 2 * (t < 0.62 ? 1 : 0), twice = t > 0.72 && t < 1.05 ? 0.35 * Math.sin((Math.PI * (t - 0.72)) / 0.33) ** 2 : 0
  // As it swings the sun runs over it.
  const swings = me ? Math.min(1, Math.abs(me.v) * 0.5) * Math.max(0, Math.cos(me.swing * 9 + 0.6)) ** 6 : 0
  return Math.max(by, twice, swings)
}
/** Metres from which on it no longer gets smaller in the picture. */
const NEAR = 34
function flash(sink: Sink, at: V3, shot: Shot, much: number, turn: number, light: number): void {
  const to = sub(shot.at, at), far = Math.hypot(...to), z = unit(to), x = unit(cross([0, 1, 0], z)), y = cross(z, x), r = (0.55 + Math.max(0, far - NEAR) * 0.019) * much, o = add3(at, z, 1.2 + far * 0.012)
  const hot: RGB = [3.4 * light, 2.9 * light, 1.9 * light], point = (i: number, k: number): V3 => {
    const a = (i * Math.PI) / 8 + turn, long = (i % 2 ? 0.075 : i % 4 ? 0.2 : i % 8 ? 0.62 : 1) * r * k
    return add3(add3(o, x, Math.sin(a) * long), y, Math.cos(a) * long)
  }
  for (let i = 0; i < 16; i++) sink.quad(o, point(i + 1, 1), point(i, 1), o, z, hot, ALP.glow)
}

/** Petals, seeds, bits of hay. */
const FLIES: readonly RGB[] = [[0.8, 0.78, 0.74], [0.78, 0.6, 0.66], [0.78, 0.7, 0.36], [0.62, 0.68, 0.3], [0.8, 0.79, 0.76]]
const MANY = 90, REACHES = 52
/** Nearer to whoever looks than he is: there nothing flies, for one looks at him and the bell just then. */
type Before = (p: V3) => boolean
/** Where the ring is by now something flies up, and the wind takes it a little way. */
function blown(w: World, at: V3, age: number, seed: number, night: number, before: Before): void {
  for (let i = 0; i < MANY; i++) {
    const q = (n: number): number => dice(seed * 13 + i * 7 + n), a = q(1) * Math.PI * 2, r = 2.5 + (q(2) ** 0.7) * REACHES, t = age - r / RUNS
    if (t < 0 || t > 1.9) continue
    const x = at[0] + Math.cos(a) * r + t * 1.5, z = at[2] + Math.sin(a) * r - t * 0.6, y = heightAt(w.land, x, z), up = (2.3 + q(3) * 2.4) * (1 - r / 90)
    if (!(y > at[1] - 26)) continue
    const h = 0.5 + up * t - 1.25 * t * t, spin = q(4) * 6 + t * (1.5 + q(5) * 2.5), l = 0.09 + q(6) * 0.12, c = FLIES[i % FLIES.length]!, k = 1 - 0.55 * night
    if (h > 0.1 && !before([x, y + h, z])) flake([x, y + h, z], [Math.cos(spin * 2) * l, 0.4 * l * Math.sin(spin * 3), Math.sin(spin * 2) * l], l * 0.62, spin, [c[0] * k, c[1] * k, c[2] * k], ease((1.9 - t) * 1.6))
  }
}

const BIRDS = 9
/** They sit somewhere near until it rings, and go up all at once: small and dark, away from whoever has rung it, round in a wide bow, and are gone. */
function birds(sink: Sink, at: V3, age: number, seed: number, away: number, before: Before): void {
  if (age > 7) return
  for (let i = 0; i < BIRDS; i++) {
    const q = (n: number): number => dice(seed * 5 + i * 11 + n), t = age - 0.12 - q(1) * 0.45
    if (t < 0) continue
    const fast = 7 + q(2) * 3, bow = (q(3) - 0.35) * 0.32, a = away + (q(4) - 0.5) * 1.5 + bow * t, d = 5 + fast * t, up = 1.5 + q(5) * 3 + Math.min(3, t) * 3.4 + Math.max(0, t - 3) * 0.9
    const o: V3 = [at[0] + Math.cos(a) * d, at[1] + up, at[2] - Math.sin(a) * d], yaw = a + Math.atan2(bow * d, fast)
    if (before(o)) continue
    const go: V3 = [Math.cos(yaw), 0.18, -Math.sin(yaw)], side: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
    const beat = Math.sin(t * (15 + q(6) * 5) + i), glides = t > 2.5 ? 0.5 + 0.5 * Math.sin(t * 1.3 + i) : 0, lift = beat * 0.62 * (1 - 0.7 * glides) + 0.12, size = (0.5 + q(7) * 0.14) * ease((7 - t) * 0.8), dark: RGB = [0.1, 0.1, 0.13], pale: RGB = [0.3, 0.27, 0.26]
    const nose = add3(o, go, 0.62 * size), tail = add3(o, go, -0.78 * size), n: V3 = [0, 1, 0], low: V3 = [0, -1, 0]
    for (const k of [-1, 1]) {
      const root = add3(o, go, 0.2 * size), back = add3(o, go, -0.3 * size), bends = add3(add3(add3(o, side, k * 0.62 * size), [0, 1, 0], lift * 0.62 * size), go, 0.16 * size), tip = add3(add3(add3(o, side, k * 1.38 * size), [0, 1, 0], lift * 1.05 * size), go, -0.36 * size)
      sink.quad(root, bends, back, root, n, dark, ALP.feather); sink.quad(back, bends, root, back, low, pale, ALP.feather)
      sink.quad(bends, tip, back, bends, n, dark, ALP.feather); sink.quad(back, tip, bends, back, low, pale, ALP.feather)
      const flank = add3(o, side, k * 0.11 * size)
      sink.quad(nose, flank, tail, nose, n, dark, ALP.feather); sink.quad(tail, flank, nose, tail, low, pale, ALP.feather)
    }
  }
}

export function draw(sink: Sink, s: State, w: World, shot: Shot): void {
  const night = s.night ?? 0, far = Math.hypot(...sub(shot.at, s.ride.at)) + 2, before: Before = (p) => Math.hypot(...sub(shot.at, p)) < far
  for (const { bell: b } of bellsOf(w)) {
    const me = bellMe(s, b.id)
    if (!me) continue
    const o = middleOf(s, b), size = b.size ?? 2.2, had = rang(s, b.id)
    // One that is still to be had one sees from everywhere; the others hardly.
    const much = flashOf(s, b) * (had ? 0.32 : 1) * (b.id === GREAT ? 1.5 : 1)
    // It answers: one sees which one that was from the other side of the clouds.
    const said = lastSaid(s, 'bell-answers', b.id), t = said ? (s.tick - said.tick) / 60 : 9
    if (t < 1.5) flash(sink, [o[0], o[1] + 1.5, o[2]], shot, 1.9 * Math.min(1, t * 9) * ease((1.5 - t) / 1.2), 0.3 * t, 0.9)
    else if (much > 0.03) flash(sink, [o[0], o[1] - size * 0.22, o[2]], shot, much, 0.12 + seedOf(b.id) * 0.01, 1 - 0.72 * night)
    const age = (s.tick - me.rang) / 60
    if (me.rang && age < 9) {
      blown(w, [o[0], o[1], o[2]], age, me.rang + seedOf(b.id), night, before)
      if (night < 0.8) birds(sink, o, age, me.rang, s.seed + me.rang * 0.7, before)
    }
  }
}
