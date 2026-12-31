import { heightAt } from '../solid'
import type { State, V3, Wheel, World } from '../types'
import { bodiesNear, type Near } from './bodies'
import { crossing, groundAt, touching } from './ground'
import type { Hand } from './steer'
import { clamp, DT, wrap } from './tuning'
import { waterAt } from './water'

// Whoever holds nothing but W in a corner turns round by himself to where it is open. Between the fronts of the western town he had rolled to and fro for fifteen seconds and more, and the
// rescue out of the sky (safe.ts) never came, for he did move (2026-12-31).

/** Ticks he has got nowhere, bumping into something all the time; so many metres are somewhere; so fast he turns; so many ticks more at the water's edge; and so near the land he is on it. */
const PEN = { ticks: 130, bumps: 50, away: 3, turn: 2.6, tries: 150, wet: 420, over: 0.8 }
/** How far it has to be open, or else that far; how wide, on either side of him; and how much higher or lower the ground may be from one step to the next. */
const OPEN = { far: [6.5, 3.4], wide: 0.7, step: 1.3 }
/** So fast he turns where he stands; and so far past whoever waits for him there, in radians. */
const FACES = 1.9, PAST = 0.2

/** Which way it is open, the nearest to where he looks. From the `first` sixteenth of a turn on: in a corner not straight on, where he has been trying. */
function openWay(w: World, near: readonly Near[], r: Wheel, not: number | undefined, first = 3, fars: readonly number[] = OPEN.far, hand: Hand = 0): number | null {
  const [x, y, z] = r.at
  // Round to the side the hand points to, if it points to one, however far that is.
  const goes = Array.from({ length: 9 - first }, (_, i) => first + i), sides = hand ? goes.map((k) => [k, -hand] as const) : goes.flatMap((k) => [[k, 1], [k, -1]] as const)
  for (const far of fars) for (const [k, side] of sides) {
    const a = wrap(r.yaw + (side * k * Math.PI) / 8), [c, n] = [Math.cos(a), -Math.sin(a)], on = (d: number, up: number): V3 => [x + c * d, up, z + n * d]
    if ((not !== undefined && Math.abs(wrap(a - not)) < 0.5) || crossing(w, near, on(0, y + 1.1), on(far, y + 1.1))) continue
    let foot = y, free = true
    for (let d = 1.4; d <= far && free; d += 1) {
      const g = groundAt(w, near, x + c * d, foot + 1.6, z + n * d), water = waterAt(w, x + c * d, z + n * d)
      free = !!g && Math.abs(g.y - foot) < OPEN.step && (water === null || water < g.y + 0.5) && !touching(w, near, on(d, g.y + 1.1), OPEN.wide).some((t) => t.n[1] < 0.6)
      if (g) foot = g.y
    }
    if (free) return a
  }
  return null
}

export function turnsOut(w: World, s: State, r: Wheel, near: readonly Near[], drives: boolean, blocked: boolean, hand: Hand): void {
  // On the land itself: a roof, a plank or a boat has its own ways down.
  const lies = heightAt(w.land, r.at[0], r.at[2])
  // The autopilot and a film know where they are going.
  if (!drives || s.auto || s.led || r.air > 12 || s.rail || s.held || s.carry || Math.abs(r.at[1] - lies) > PEN.over) return void (r.pen = undefined)
  // Half out of the water he has to push on to get up the bank (water.ts): there he has more patience.
  if (r.wet > 0.02 || r.cliff) return void (r.pen = { at: [r.at[0], r.at[2]], ticks: -PEN.wet, bump: s.tick })
  const p = (r.pen ??= { at: [r.at[0], r.at[2]], ticks: 0, bump: s.tick })
  if (blocked) p.bump = s.tick
  if (Math.hypot(r.at[0] - p.at[0], r.at[2] - p.at[1]) > PEN.away || (p.to === undefined && s.tick - p.bump > PEN.bumps)) return void (r.pen = undefined)
  if (++p.ticks < PEN.ticks) return
  // That was no way out either: another one.
  if (p.to === undefined || (p.ticks - PEN.ticks) % PEN.tries === PEN.tries - 1) p.to = openWay(w, near, r, p.to, 3, OPEN.far, hand) ?? undefined
  if (p.to === undefined) return
  const off = wrap(p.to - r.yaw)
  r.yaw = wrap(r.yaw + clamp(off, -PEN.turn * DT, PEN.turn * DT))
  // Neither the road behind the wall nor what lies there takes him back into it.
  r.own = s.tick
}

/** He stands, for somebody has just got off, and turns on the spot to where it goes on. Whoever only held W had ridden from there into the box in which she stood now, and stuck in it for three seconds (2026-12-31). */
export function facesOn(w: World, s: State, who: V3 | null = null): void {
  const r = s.ride
  if (r.kind !== 'wheel' || r.air || s.fall || s.held || s.auto || s.led || Math.abs(r.v) > 0.4) return
  // To whoever waits for him there, if somebody does (isle/next.ts).
  // A little past him, or he would have him behind his own back in the picture.
  const to = who ? Math.atan2(r.at[2] - who[2], who[0] - r.at[0]) + PAST : openWay(w, bodiesNear(w, s), r, undefined, 0, [10, 6.5])
  if (to !== null) r.yaw = wrap(r.yaw + clamp(wrap(to - r.yaw), -FACES * DT, FACES * DT))
}
