import { mix3, mul, unit, type RGB } from '../../deadwatch/ending/mesh'
import { heightAt } from '../solid'
import { flowing } from '../ride/flow'
import { skidOf } from '../ride/skid'
import { headway } from '../ride/splat'
import { known, TWICE } from '../../roll/knows'
import { fromThunk, nearThunk, wouldLand } from '../ride/leap'
import type { Moment, State, V3, Wheel, World } from '../types'
import { CONFETTI, CRUMBS, GIVES, RUNS, type Bit, type Gives } from './floors'
import { lay, next, pm, puff, rut, throwPiece, type Fx, type Lands } from './memory'

// What he does to the world, tick by tick: the faster, the harder he brakes, the deeper he lies in a bend, the more of it. Everything has
// a cause one can see. It is thrown the way a wheel throws it: back and up, and in a bend to the outside.

const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)
const add = (a: V3, b: V3, k: number): [number, number, number] => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
const WHITE: RGB = [1, 1, 1]
/** What a rut leaves of the light: in earth, sand and torn grass, and where rubbed cheese has gone over something hard. */
const PRESSED: RGB = [0.62, 0.55, 0.52], SMEAR: RGB = [0.36, 0.31, 0.36]
/** Half the width of what it presses down. */
const HALF = 0.36
/** Metres from one point of the rut to the next. */
const STEP = 0.3

/** The ground's own colour there, if it is the land he is on. */
export function earth(w: World, [x, y, z]: V3): RGB | null {
  const { half, cell, side, tint } = w.land as { half: number; cell: number; side: number; tint?: Float32Array }
  if (!tint?.length || Math.abs((heightAt(w.land, x, z) || -99) - y) > 0.4) return null
  const i = (Math.round((z + half) / cell) * side + Math.round((x + half) / cell)) * 3
  return i >= 0 && i + 2 < tint.length ? [tint[i]!, tint[i + 1]!, tint[i + 2]!] : null
}

/** Grass flies in the colour it has there; and dry as the prairie is, it stands in dust. */
function meadow(g: Gives, own: RGB): Gives {
  const dry = clamp((own[0] - own[1]) * 5 + 0.6)
  return { ...g, dust: g.dust + 0.7 * dry, colours: [1.75, 1.45, 1.2, 0.95].map((k): RGB => [Math.min(1, own[0] * k), Math.min(1, own[1] * k), Math.min(1, own[2] * k)]) }
}

/** In a puddle (Place.pools) it is wet, whatever is under it. The world he is looked at in alone (hero/) has no places. */
const splashes = (w: World, [x, y, z]: V3): boolean => !!w.map.places?.some(({ pools: p }) => p && Math.abs(y - p.at[1]) < 0.4 && p.deep(x, z) > 0.5)
/** Where he touches the ground, and which ways lead from there. */
interface Foot { at: V3; ahead: V3; right: V3; up: V3; floor: Gives; dust: RGB; ground: RGB; /** Paper of a feast lies there too. */ party: boolean }
function footOf(w: World, r: Wheel): Foot {
  const gives = GIVES[r.wet > 0.05 || splashes(w, r.at) ? 'wet' : r.floor]
  const c = Math.cos(r.yaw), n = Math.sin(r.yaw), [ux, uy, uz] = r.up
  const ahead = unit([c, (-ux * c + uz * n) / Math.max(0.3, uy), -n]), right = unit([n, (-ux * n - uz * c) / Math.max(0.3, uy), c])
  const own = earth(w, r.at)
  const floor = own && gives.bit === 'blade' ? meadow(gives, own) : gives, tar = r.floor === 'road' || r.floor === 'rubber'
  const ground = own ?? floor.dark ?? floor.tint ?? [0.72, 0.68, 0.62]
  // Dust is the floor in the light, and never smoke: what is dark blue as tarmac is pale and grey as dust.
  // (And lighter than that floor: a cloud takes half the light, and in the sun it had been as bright as what it lay on, and not there.)
  const dust = mul(floor.tint ? (own && !tar ? mix3(floor.tint, own, 0.35) : floor.tint) : mix3(ground, WHITE, 0.34), LIGHT)
  return { at: r.at, ahead, right, up: r.up, floor, ground, dust, party: tar && FEASTS.includes(placeOf(w, r.at)) }
}
/** How much lighter dust is than its floor. */
const LIGHT = 1.2
/** Where there is always something to throw confetti for. */
const FEASTS = ['rally', 'flips']
const placeOf = ({ land: { half, cell, side, place }, map }: World, [x, , z]: V3): string => map.places?.[place?.[Math.round((z + half) / cell) * side + Math.round((x + half) / cell)] ?? -1]?.id ?? ''
/** How high the ground is beside his foot, as it slopes there. */
const level = ({ at, up }: Foot, x: number, z: number): number => at[1] - (up[0] * (x - at[0]) + up[2] * (z - at[2])) / Math.max(0.3, up[1])

/** One solid piece from a point, thrown so. */
function bit(fx: Fx, f: Foot, kind: Bit, colours: readonly RGB[], at: V3, v: V3, big = 1): void {
  const [size, life] = { crumb: [0.08, 110], stone: [0.078, 100], blade: [0.19, 46], grain: [0.065, 45], chip: [0.085, 90], spark: [0.06, 26], drop: [0.05, 60], melt: [0.075, 60] }[kind] as [number, number]
  throwPiece(fx, { kind, life: life * (0.7 + 0.6 * next(fx)), at: [...at], v: [...v], size: size * big * (0.6 + 0.9 * next(fx)), tint: colours[Math.floor(next(fx) * colours.length)]!, floor: level(f, at[0] + v[0] * 0.3, at[2] + v[2] * 0.3) })
}
const dust = (fx: Fx, at: V3, v: V3, tint: RGB, size: number, thick: number, life = 34): void =>
  puff(fx, { life: life * (0.75 + 0.5 * next(fx)), at: [...at], v: [...v], size: size * (0.75 + 0.5 * next(fx)), grows: size * 3.4, tint, thick })

/** All round a point, along the ground: a landing. */
function ring(fx: Fx, f: Foot, hard: number): void {
  const n = Math.round((7 + 12 * hard) * Math.min(1, 0.45 + f.floor.dust))
  for (let i = 0; i < n; i++) {
    const a = ((i + next(fx) * 0.7) / n) * 6.283
    const way = add(add([0, 0, 0], f.ahead, Math.cos(a)), f.right, Math.sin(a))
    dust(fx, add(add(f.at, way, 0.45), f.up, 0.12), add(add([0, 0, 0], way, (1.6 + 3 * hard) * (0.7 + 0.6 * next(fx))), f.up, 0.35 + 0.5 * next(fx)), f.dust, 0.3 + 0.36 * hard, 0.55 + 0.4 * Math.min(1, f.floor.dust + 0.2), 40)
  }
  const { bit: kind, bits, colours } = f.floor
  const many = (kinds: Bit, k: number, from: readonly RGB[], up: number): void => {
    for (let i = 0; i < k; i++) {
      const a = next(fx) * 6.283, out = 0.8 + 2.6 * next(fx) * (0.4 + hard)
      const way = add(add([0, 0, 0], f.ahead, Math.cos(a)), f.right, Math.sin(a))
      bit(fx, f, kinds, from, add(f.at, way, 0.35), add(mul(way, out), f.up, up * (0.5 + next(fx))))
    }
  }
  many(kind, Math.round((3 + 15 * hard) * bits), colours, 2.4 + 2.2 * hard)
  if (hard > 0.3) many('crumb', Math.round(9 * hard), CRUMBS, 2 + 2 * hard)
}

/** How bright a colour is, for the eye. */
const bright = ([a, b, c]: RGB): number => 0.3 * a + 0.59 * b + 0.11 * c
/** Dust one sees there: that of the floor, a step darker where the floor is pale itself; brown it had been smoke, on grey studs. */
const against = (f: Foot): RGB => (bright(f.ground) > 0.5 ? mul(f.dust, 0.86) : mix3(f.dust, [1, 0.97, 0.9], 0.4))

/** So far (m) a puff gets in 0.3 s for each metre a second it sets out with: the air holds it back (memory.ts). */
const RUNS_OUT = 0.174
/** He is down: all his weight goes into the ground, and out from under him runs a ring, low and quick, to two and a half times his radius in 0.3 s. The harder the wider and the thicker. */
function thump(fx: Fx, f: Foot, hard: number, v0: number): void {
  // Some of his own speed goes with it, or he is out of it before one has seen it.
  const along = mul(f.ahead, v0 * 0.8)
  const tint = against(f), wide = 1.2 + 1.4 * hard, n = f.floor.bit === 'drop' ? 0 : Math.round(9 + 19 * hard)
  for (const [k, low] of [[1, 0.13], [0.62, 0.2]] as const) for (let i = 0; i < n * k; i++) {
    const a = ((i + next(fx) * 0.6) / (n * k)) * 6.283, way = add(mul(f.ahead, Math.cos(a)), f.right, Math.sin(a))
    const v = ((wide * k * (0.9 + 0.2 * next(fx)) - 0.45) / RUNS_OUT)
    dust(fx, add(add(f.at, way, 0.45), f.up, low), add(add(mul(way, v), along, 1), f.up, 0.25 + 0.45 * next(fx)), tint, 0.15 + 0.28 * hard, 0.8 + 1.3 * hard, 28 + 10 * hard)
  }
  // The cheese itself: a few good crumbs hop out to the sides, and hop once more.
  const many = hard < 0.25 ? 2 : Math.round(4 + 6 * hard)
  for (let i = 0; i < many; i++) {
    const a = ((i + next(fx) * 0.8) / many) * 6.283, way = add(mul(f.ahead, Math.cos(a)), f.right, Math.sin(a)), out = 1.2 + 1.7 * next(fx)
    bit(fx, f, 'crumb', CRUMBS, add(add(f.at, way, 0.5), f.up, 0.12), add(add(mul(way, out), along, 0.75), f.up, 2.6 + 2.4 * hard * (0.5 + 0.7 * next(fx))), 1)
  }
}

/** Torn out of a lawn; and what a cheese that lies on its side leaves of the light where it has gone over something soft. */
const SODS: readonly RGB[] = [[0.25, 0.16, 0.1], [0.19, 0.12, 0.08], [0.31, 0.21, 0.13]], TORN: RGB = [0.46, 0.38, 0.32], SCUFF: RGB = [0.6, 0.56, 0.58]
/** Over on its side it goes on (ride/skid.ts), and what it goes over shows it: a dark streak, dust to both sides, sods or stones; and where its edge strikes, a little dust. */
function drags(fx: Fx, w: World, s: State, ticks: number): void {
  const c = skidOf(s), r = s.ride
  if (!c || r.kind !== 'wheel') return
  const f = { ...footOf(w, r), at: c.foot }, { bit: kind, colours, bits } = f.floor, v = Math.hypot(c.v[0], c.v[2])
  if (kind === 'drop') return
  const soft = kind === 'blade' || kind === 'grain' || f.floor.track > 0
  if (c.scrapes > 0.08) {
    const way: V3 = v > 0.3 ? [c.v[0] / v, 0, c.v[2] / v] : f.ahead, side: V3 = [-way[2], 0, way[0]], last = fx.ruts.at(-1)
    const far = last ? Math.hypot(last.at[0] - c.foot[0], last.at[2] - c.foot[2]) : Infinity
    if (far > STEP * 0.7) rut(fx, { tick: s.tick, at: add(c.foot, f.up, 0.014), side: mul(side, 0.52 + 0.1 * c.scrapes), deep: far > 1.4 ? 0 : clamp(0.2 + c.scrapes), tint: soft ? TORN : SCUFF, stays: f.floor.stays + 1, cut: far > 1.4 })
    // Somewhere on the way it has come since the last picture: all in one point they would be a ball.
    const back = (): V3 => add(c.foot, c.v, (-ticks / 60) * next(fx))
    fx.owes.dust = Math.min(fx.owes.dust + ticks * 1.6 * c.scrapes, 9)
    for (; fx.owes.dust >= 1; fx.owes.dust--) {
      const a = pm(fx)
      dust(fx, add(add(back(), side, a * 0.95), f.up, 0.08), add(add(mul(way, v * (0.3 + 0.5 * next(fx))), side, a * 3), f.up, 0.4 + 0.9 * next(fx)), against(f), 0.13 + 0.09 * next(fx), 0.8 * Math.max(0.5, Math.min(1, f.floor.dust + 0.3)), 26)
    }
    fx.owes.bits = Math.min(fx.owes.bits + ticks * (0.9 + bits) * c.scrapes, 9)
    for (; fx.owes.bits >= 1; fx.owes.bits--) {
      const a = pm(fx), sod = soft && next(fx) < 0.55, crumb = !sod && next(fx) < 0.4
      bit(fx, f, sod ? 'stone' : crumb ? 'crumb' : kind, sod ? SODS : crumb ? CRUMBS : colours, add(add(add(back(), way, 0.6), side, a * 0.6), f.up, 0.1),
        add(add(mul(way, v * (0.35 + 0.5 * next(fx))), side, a * 2.6), f.up, 1.4 + 2.6 * next(fx)), sod ? 1.1 : 0.85)
    }
  }
  if (c.clacks === 1) thump(fx, f, 0.4, v)
  else if (c.clacks > 0) for (let i = 0; i < 5; i++) {
    const a = c.yaw + pm(fx) * 0.7, way: V3 = [Math.sin(a), 0, Math.cos(a)]
    dust(fx, add(add(c.foot, way, 0.95), f.up, 0.08), add(mul(way, 1.6 + next(fx)), f.up, 0.3), against(f), 0.15, 0.6 * c.clacks, 20)
  }
}

/** A letter as tall as a house comes down flat, its middle at `at`, or something runs into a folder: from under it dust is pressed out to all sides. */
function thud(fx: Fx, f: Foot, at: V3): void {
  for (let i = 0; i < 20; i++) {
    const a = ((i + next(fx) * 0.8) / 20) * 6.283, way: V3 = [Math.cos(a), 0, Math.sin(a)]
    dust(fx, add([at[0], at[1] - 0.35, at[2]], way, 1.9 + 0.5 * next(fx)), [way[0] * (2.2 + 3 * next(fx)), 0.5 + 1.1 * next(fx), way[2] * (2.2 + 3 * next(fx))], f.dust, 0.55 + 0.35 * next(fx), 0.95, 52)
  }
}

/** It bursts: crumbs of cheese everywhere, on the tick it happens. */
function burst(fx: Fx, f: Foot, at: V3, v: V3, n: number, wild: number): void {
  for (let i = 0; i < n; i++) bit(fx, f, 'crumb', CRUMBS, add(at, [pm(fx), pm(fx) * 0.6, pm(fx)], 0.45), [v[0] * 0.5 + pm(fx) * wild, v[1] * 0.3 + (0.6 + next(fx)) * wild, v[2] * 0.5 + pm(fx) * wild], 1.25)
}

/** The shape of him: in the ground's own colour, darker in it and lighter round it; through cardboard it is dark down there. */
function lands(fx: Fx, w: World, f: Foot, s: State, m: Moment): void {
  const h = s.fall?.hit
  if (!h) return
  const own = earth(w, h.at), p = clamp(m.power)
  const hole = m.kind === 'through'
  fx.prints.push({ tick: m.tick, at: h.at, n: h.n, yaw: headway(s.fall!), hats: hole ? [...s.hats] : [], deep: hole ? [0.05, 0.035, 0.05] : mul(own ?? [0.7, 0.6, 0.45], 0.5), rim: hole ? [0.94, 0.79, 0.58] : mul(own ?? [0.7, 0.6, 0.45], 0.8), torn: hole ? 1 : 0 })
  ring(fx, { ...f, at: h.at }, 0.55 + 0.45 * p)
  const { bit: kind, colours } = f.floor
  for (let i = 0; i < 10 + 16 * p; i++) {
    const a = next(fx) * 6.283, out = 1.4 + 2.6 * next(fx)
    bit(fx, f, hole ? 'chip' : kind, colours, add(h.at, [Math.cos(a), 0.3, Math.sin(a)], 0.8), [Math.cos(a) * out, 2.6 + 3 * p * next(fx), Math.sin(a) * out], 1.3)
  }
}

function heard(fx: Fx, w: World, f: Foot, s: State, m: Moment): void {
  const p = clamp(m.power)
  const own = m.what === undefined
  if (m.kind === 'land' && own) (thump(fx, f, p, s.ride.v), ring(fx, f, p * 0.35))
  else if (m.kind === 'land') ring(fx, { ...f, at: [m.at[0], m.at[1] - (m.what === 'him' ? 0.45 : 0.9), m.at[2]] }, p * 0.5)
  else if (m.kind === 'letter' || m.kind === 'splat') thud(fx, f, m.at)
  // The arrow has struck beside him: what it hit flies up.
  else if (m.kind === 'misses') ring(fx, { ...f, at: m.at }, 0.8)
  // Somebody heavy has jumped onto his head (isle/lift.ts): all the way down through him into the ground.
  else if (m.kind === 'lift-on' && p > 0.8) thump(fx, f, 0.35, s.ride.v)
  else if (m.kind === 'jump') ring(fx, f, 0.12 + 0.2 * p)
  else if (m.kind === 'twirl') for (let i = 0; i < 9; i++) {
    // What it flings off as it whirls goes round with it.
    const a = (i / 9) * 6.283, way = add(mul(f.ahead, Math.cos(a)), f.right, Math.sin(a))
    bit(fx, f, 'crumb', CRUMBS, add(add(m.at, way, 0.7), f.up, 0.7 + 0.6 * next(fx)), add(add(mul(f.ahead, s.ride.v), way, 1.2), add(mul(f.right, Math.cos(a)), f.ahead, -Math.sin(a)), 3.4), 0.9)
  } else if (m.kind === 'twirled') {
    ring(fx, f, 0.8)
    burst(fx, f, f.at, mul(f.ahead, 3), 12, 2.6)
  }
  else if (m.kind === 'thunk' && m.weight > 3) {
    ring(fx, f, 0.75)
    burst(fx, f, f.at, [0, 0, 0], 8, 2.6)
  } else if (m.kind === 'fall') burst(fx, f, [m.at[0], m.at[1] + 0.3, m.at[2]], mul(s.fall?.thing.v ?? [0, 0, 0], 1), 26, 3.4)
  else if (m.kind === 'imprint' || m.kind === 'through') lands(fx, w, f, s, m)
  else if (m.kind === 'pancake') {
    ring(fx, { ...f, at: m.at }, 0.5 + 0.5 * p)
    burst(fx, f, m.at, [0, 0, 0], 10, 3)
  } else if (m.kind === 'hang') burst(fx, f, m.at, [0, 0, 0], 16, 2.2)
  else if (m.kind === 'slip') burst(fx, f, m.at, [0, -1, 0], 5, 1.1)
  else if (m.kind === 'coin') ring(fx, { ...f, at: [m.at[0], f.at[1], m.at[2]] }, 0.2)
  else if (m.kind === 'bump') burst(fx, f, m.at, [0, 0, 0], Math.round(4 + 10 * p), 1.4 + 2.2 * p)
  else if (m.kind === 'save' || m.kind === 'swoop' || m.kind === 'pump' || m.kind === 'up') {
    // Something throws him on: it goes off behind him.
    const n = m.kind === 'up' ? 4 : 5 + 5 * p
    for (let i = 0; i < n; i++) dust(fx, add(add(f.at, f.ahead, -0.5), f.up, 0.15), add(add(mul(f.ahead, -1.5 - 3.5 * next(fx)), f.right, pm(fx) * 1.6), f.up, 0.4 + next(fx)), f.dust, 0.42, 0.55 + 0.35 * Math.min(1, f.floor.dust + 0.25), 36)
    if (m.kind === 'save') burst(fx, f, f.at, mul(f.ahead, 3), Math.round(6 + 14 * p), 2.4)
  }
}

/** What he leaves lying behind him and nothing that flies: on the alp that is its own (alp/). */
export function stays(fx: Fx, w: World, s: State, ticks: number): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const f = footOf(w, r), v = Math.abs(r.v), skid = r.skid ?? 0
  fx.seen = s.tick
  mark(fx, w, s, r, ticks)
  swims(fx, s, r)
  melts(fx, s, r, f, -Math.sign(r.lean) * clamp(skid * 1.6 + clamp(Math.abs(r.lean) / 0.6) * clamp((v - 4.5) / 8.5, 0, 1.2)), ticks)
  // In its light a rut is no darker than the earth beside it that lies in the shade of a blade.
  if (!s.fall && !s.held && !s.rail && !r.air && r.wet <= 0.6) tread(fx, s, r, { ...f, floor: { ...f.floor, track: f.floor.track * 0.35 } }, skid * 0.5)
}

export function gives(fx: Fx, w: World, s: State, ticks: number): void {
  const r = s.ride
  if (r.kind !== 'wheel') return
  const f = footOf(w, r)
  for (const m of s.moments) if (m.tick > fx.seen) heard(fx, w, f, s, m)
  fx.seen = s.tick
  mark(fx, w, s, r, ticks)
  swims(fx, s, r)
  const v = Math.abs(r.v), way = Math.sign(r.v) || 1, skid = r.skid ?? 0
  const fast = clamp((v - 4.5) / 8.5, 0, 1.2), lies = clamp(Math.abs(r.lean) / 0.6)
  const outside = -Math.sign(r.lean) * clamp(skid * 1.6 + lies * fast)
  melts(fx, s, r, f, outside, ticks)
  drags(fx, w, s, ticks)
  if (s.fall || s.held || s.rail || r.air || r.wet > 0.6) return
  const moved = add(r.at, fx.was, -1)
  const back = (): V3 => add(add(r.at, moved, -next(fx)), f.ahead, -0.42 * way)
  const owe = (what: keyof Fx['owes'], much: number, one: () => void): void => {
    fx.owes[what] = Math.min(fx.owes[what] + much * ticks, 8)
    for (; fx.owes[what] >= 1; fx.owes[what]--) one()
  }
  const { floor } = f
  // Dust in a line behind him; where it slips, clouds of it, away from the bend.
  owe('dust', floor.dust * (0.7 * clamp((v - 4) / 7) + 1.1 * skid * clamp(v / 6)), () => {
    const side = pm(fx) * 0.5 + outside * (1.2 + 2.6 * skid)
    // Not right at its foot: it would look as if one saw through the cheese.
    dust(fx, add(add(add(back(), f.ahead, -0.7 * way), f.up, 0.1), f.right, pm(fx) * 0.25 + outside * 0.25), add(add(mul(f.ahead, r.v * (0.12 + 0.16 * next(fx))), f.right, side), f.up, 0.5 + 0.9 * next(fx)), f.dust, 0.26 + 0.28 * fast + 0.22 * skid, 0.8 + 0.2 * fast + 0.15 * skid, 42 + 14 * fast)
  })
  // From a walk on two or three good ones a second, out from under him to both sides, where one sees them.
  if (v > 4) owe('puffs', ((2.7 + 1.6 * fast) / 60) * clamp(floor.dust * 3), () => {
    const side = next(fx) < 0.5 - 0.4 * outside ? -1 : 1, at = add(add(add(r.at, f.ahead, (-0.35 - 0.3 * next(fx)) * way), f.up, 0.1), f.right, side * 0.5)
    // Each is a few lumps (one alone is a round spot), and goes along with him for a moment: the eye is before him, and what stays behind at once is behind his wheel.
    const runs = r.v * (0.62 + 0.25 * next(fx)), out = side * (1.6 + 0.9 * next(fx))
    for (const k of [1, 0.85, 0.7]) dust(fx, add(add(at, f.ahead, pm(fx) * 0.22), f.right, side * 0.24 * next(fx)), add(add(mul(f.ahead, runs * (0.8 + 0.4 * next(fx))), f.right, out * (0.6 + 0.6 * next(fx))), f.up, 0.45 + 0.75 * next(fx)), f.dust, (0.21 + 0.05 * fast) * k, 0.9, 50)
  })
  owe('bits', floor.bits * (0.42 * fast + 0.12 * clamp(v - 5.5) + 1 * skid * clamp(v / 6) + 0.12 * lies * fast), () => {
    const up = 1 + 2.6 * next(fx) * (0.5 + 0.6 * fast + 0.5 * skid)
    const paper = f.party && next(fx) < 0.45
    bit(fx, f, paper ? 'chip' : floor.bit, paper ? CONFETTI : floor.colours, add(back(), f.right, pm(fx) * 0.35 + outside * 0.3), add(add(mul(f.ahead, r.v * (0.15 + 0.35 * next(fx)) - way * 1.2), f.right, pm(fx) * 0.9 + outside * (1.4 + 2.6 * next(fx))), f.up, up))
  })
  // The low edge scrapes: it is the cheese itself that comes off, the more the nearer he is to going over.
  if (r.danger > 0) owe('crumbs', (0.2 + 0.9 * r.danger) * clamp(v / 4), () => {
    const low = Math.sign(r.lean)
    bit(fx, f, 'crumb', CRUMBS, add(add(back(), f.right, low * 0.45), f.up, 0.08), add(add(mul(f.ahead, r.v * 0.3 * next(fx)), f.right, low * (0.6 + 2 * next(fx))), f.up, 1.2 + 2.2 * next(fx)))
  })
  if (r.wet > 0.05 || f.floor === GIVES.wet) owe('spray', (0.25 + 0.9 * fast + skid) * clamp((v - 1.5) / 4), () => {
    const side = next(fx) < 0.5 ? -1 : 1
    puff(fx, { life: 24 + 14 * next(fx), at: add(add(back(), f.right, side * 0.4), f.up, 0.12), v: add(add(mul(f.ahead, r.v * 0.3), f.right, side * (1 + 1.8 * next(fx))), f.up, 1.6 + 1.8 * fast), size: 0.16, grows: 0.75, tint: [0.96, 0.99, 1], thick: 0.4 })
  })
  tread(fx, s, r, f, skid)
}

/** Ticks from one point of his way through the water to the next, and points it keeps. */
const SWUM = { every: 11, most: 16 }
/** The way he swims, for the foam behind him (draw/foam.ts). The newest point goes along with him. */
function swims(fx: Fx, s: State, r: Wheel): void {
  const on = !s.fall && !s.held && r.wet > 0.3, { wake } = fx
  const much = on ? clamp(Math.abs(r.v) / 4, 0, 1) * (s.carry?.swims ? 1.15 : 0.75) : 0
  if (!much && !wake.at(-1)?.much) return
  const at: V3 = r.at, before = wake.at(-2)
  if (before && s.tick - before.tick < SWUM.every && wake.length > 1) wake[wake.length - 1] = { tick: s.tick, at, much }
  else wake.push({ tick: s.tick, at, much })
  if (wake.length > SWUM.most) wake.shift()
}

/** From so many m/s on the cheese gets warm, and this much faster it runs; so many m/s sooner when one good move has come after another. */
const WARM = { from: 10, over: 2.5, flow: 1.6 }
/** Leaning it stands on one edge of itself: how far to the right of `at` that is, as it is drawn. */
export const edgeAt = (r: Wheel): number => (clamp(r.lean * 5, -1, 1) * 0.45 * Math.cos(r.lean) - Math.sin(r.lean)) * r.radius
/** Fast enough, and it leaves some of itself behind: a smear not quite as wide as its tread, with holes in it, and drops that fly to the outside of a bend. It never gets any smaller. */
function melts(fx: Fx, s: State, r: Wheel, f: Foot, outside: number, ticks: number): void {
  const down = !s.fall && !s.held && !s.rail && !r.air && r.wet < 0.05, v = Math.abs(r.v)
  const hot = r.air && !s.fall ? fx.warm : down ? clamp((v - WARM.from + WARM.flow * flowing(r)) / WARM.over) : 0
  fx.warm += (hot - fx.warm) * (1 - (hot > fx.warm ? 0.95 : 0.982) ** ticks)
  if (!down || fx.warm < 0.1) return
  const much = 0.35 + 0.75 * fx.warm
  const last = fx.melt.at(-1), far = last ? Math.hypot(last.at[0] - r.at[0], last.at[2] - r.at[2]) : Infinity
  if (far >= STEP) {
    const cut = far > 1.6 || !last
    // It begins and ends in a point.
    lay(fx, { tick: s.tick, at: add(add(r.at, f.right, edgeAt(r)), f.up, 0.016), right: f.right, up: f.up, half: HALF * 1.12 * (1 - 0.4 * clamp(Math.abs(r.lean) * 2)), much: cut ? 0 : much, along: cut ? (last?.along ?? 0) + 3 : last.along + far, cut, torn: f.floor.bit === 'blade' ? 1 : 0 })
  }
  fx.owes.drops = Math.min(fx.owes.drops + ticks * fx.warm * (0.1 + 0.5 * Math.abs(outside)), 4)
  for (; fx.owes.drops >= 1; fx.owes.drops--) {
    const up = 1.4 + 2.4 * next(fx)
    bit(fx, f, 'melt', RUNS, add(add(add(r.at, f.ahead, -0.6), f.up, 0.2), f.right, pm(fx) * 0.3), add(add(mul(f.ahead, r.v * (0.35 + 0.3 * next(fx))), f.right, pm(fx) * 0.8 + outside * (1.5 + 3 * next(fx))), f.up, up))
  }
}

/** What stays behind him on the ground: a rut in what is soft, a dark smear where he has slipped over what is hard. */
function tread(fx: Fx, s: State, r: Wheel, f: Foot, skid: number): void {
  const soft = f.floor.track > 0 || ['blade', 'grain'].includes(f.floor.bit)
  const deep = soft ? Math.min(1, f.floor.track * (0.8 + 0.5 * clamp(Math.abs(r.v) / 9)) + clamp(skid - 0.15) * 0.6) : clamp((skid - 0.22) * 0.9)
  const last = fx.ruts.at(-1)
  if (deep <= 0.02 && !(last && !last.cut && s.tick - last.tick < 3)) return
  const far = last ? Math.hypot(last.at[0] - r.at[0], last.at[2] - r.at[2]) : Infinity
  if (far < STEP) return
  const half = HALF * (1 - 0.55 * clamp(Math.abs(r.lean) / 0.9))
  rut(fx, { tick: s.tick, at: add(add(r.at, f.right, edgeAt(r)), f.up, 0.012), side: mul(f.right, half), deep, tint: !soft ? SMEAR : PRESSED, stays: f.floor.stays, cut: far > 1.6 })
}

/** Metres ahead of him in which there may be a hole, from one look to the next, and how much lower the ground is in one. */
const HOLE = { far: 11, step: 1.1, deep: 1.1 }
/** Before a hole in his way, and for somebody who has not learned it yet: where he would come down (landing.ts). */
function over(w: World, s: State, r: Wheel): Lands | null {
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)], on = (d: number): number => w.solid.under(r.at[0] + c * d, r.at[1] + 1.4 + d * 0.3, r.at[2] + n * d)?.y ?? -Infinity
  let edge = 0, last = r.at[1]
  for (let d = HOLE.step; d < HOLE.far && !edge; d += HOLE.step) {
    const y = on(d)
    if (y < last - HOLE.deep) edge = d
    last = Math.max(y, last - HOLE.deep)
  }
  if (!edge) return null
  const { way, down } = wouldLand(w, s, r), at = way.at(-1)
  if (!at) return null
  const far = Math.hypot(at[0] - r.at[0], at[2] - r.at[2]), side = 1.25
  return { way, ahead: [c * 0.5, 0, n * 0.5], side: [-n * side, 0, c * side], over: down && far > edge && at[1] > r.at[1] - 3, full: r.crouch }
}

/**
 * Crouched, he can see where the gap comes round next: there the ground is lit, and he who lets go of Space when he is on it
 * flies. It is laid out from how fast he is now, and stays where it is as he comes to it.
 */
const SOFT = 0.55
function mark(fx: Fx, w: World, s: State, r: Wheel, ticks: number): void {
  const on = !s.fall && !s.held && !s.rail && !r.air && !r.whole && !r.wet && r.v > 1.5 && !s.odd?.noJump && (r.wait || (s.input.jump && r.crouch > 0.12))
  fx.marked = on ? Math.min(12, fx.marked + ticks) : 0
  if (!on) return void (fx.now = null)
  const t = fromThunk(r), round = (2 * Math.PI * r.radius) / r.v
  // Just past it he is still on it.
  const { early, late } = nearThunk(r)
  const to = t > late ? t - round : t
  const [c, n] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const [from, till] = [(-to - early) * r.v, (-to + late) * r.v]
  const line: V3[] = []
  for (let i = 0; i <= 8; i++) {
    const d = from - SOFT + ((till - from + 2 * SOFT) * i) / 8
    const [x, z] = [r.at[0] + c * d, r.at[2] + n * d]
    line.push([x, (w.solid.under(x, r.at[1] + 1.2, z)?.y ?? r.at[1]) + 0.02, z])
  }
  fx.now = { lands: known.jump < TWICE ? over(w, s, r) : null, line, side: [-n * 0.85, 0, c * 0.85], best: (early * r.v + SOFT) / (till - from + 2 * SOFT), much: fx.marked / 12, hot: -to < early ? 1 : clamp(1 - (-to - early) / 0.5) * 0.5 }
}
