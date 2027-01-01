import { heightAt } from '../solid'
import { holds } from '../solid/cuts'
import type { Cut, State, V3, Wheel, World } from '../types'
import { bodyTouch, struck } from './bodies'
import type { Near } from './bodies'
import { roll } from './dice'
import { beginFall } from './fall'
import { touching } from './ground'
import { say } from './moments'
import { goes } from './room'
import { gentle } from './flow'
import { meets } from './onward'
import { handOf } from './steer'
import { DT, KIND, WALL, WHEEL, clamp } from './tuning'

// What the wheel cannot roll up: it is pushed out of it, level. Five balls make up its shape, a front, a back, a low middle, a
// high one, and him on top of it.

/** Each ball: along the way it faces, up, and its radius, as for a cheese of radius 1. He on top of it is always as tall as he is: so high over it is
 * his, and so large; and so when he crouches. */
const BALLS = [[0.44, 0.94, 0.55], [-0.44, 0.94, 0.55], [0, 0.64, 0.42], [0, 1.57, 0.42]] as const
const HEAD = [0.75, 0.42] as const, DUCKED = [0.25, 0.3] as const

export interface Bump {
  /** Level, away from what it touched. */
  n: readonly [number, number]
  /** How far it has been moved. */
  by: number
  /** Which end of it: 1 the front, -1 the back, 0 its middle or he himself. */
  end: number
  at: V3
  who?: Near
  /** Between two of them: there is no way out to a side. */
  squeezed: boolean
}

/** Moves it out of whatever it is in, and says what that was; the deepest thing if there are more. */
function outOf(w: World, s: State, near: readonly Near[], r: Wheel): Bump | null {
  const [fx, fz] = [Math.cos(r.yaw), -Math.sin(r.yaw)]
  const R = r.radius
  const balls = BALLS.map(([d, up, ball]) => [d * R, up * R, ball * R] as const)
  const [up, size] = r.crouch < 0.5 ? HEAD : DUCKED
  balls.push([0, 2 * R + up, size])
  let found: Bump | null = null
  // Something that is suddenly there moves it aside, and does not throw it.
  const most = 0.1 + Math.hypot(r.v, r.side) * DT
  let room = most
  for (let pass = 0; pass < 3; pass++) {
    let worst: Bump | null = null
    for (const [d, up, ball] of balls) {
      const [x, y, z] = [r.at[0] + fx * d, r.at[1] + up, r.at[2] + fz * d]
      for (const c of touching(w, near, [x, y, z], ball)) {
        // The ground it rolls on, and kerbs, are no wall; nor is anything it stands above or below.
        const { wall } = c
        const low = r.at[1] + WHEEL.climb * clamp(R, 0.4, 1.4) + 0.02
        if ((wall ? wall.high : c.at[1]) < low || (!wall && !c.who && c.n[1] > 0)) continue
        // He has jumped, and is up in a beam with his head, or under one that is too low by a finger: its sides do not hold him in there.
        if (wall?.back && wall.low > r.at[1] + 1.2 * R) continue
        const dy = wall ? y - clamp(y, wall.low, wall.high) : y - c.at[1]
        const flat = wall ? wall.far : Math.hypot(x - c.at[0], z - c.at[2])
        const by = Math.sqrt(Math.max(0, ball * ball - dy * dy)) - flat
        if (by <= (worst?.by ?? 1e-4) || flat < 1e-4) continue
        const n = wall ? wall.n : [(x - c.at[0]) / flat, (z - c.at[2]) / flat] as const
        worst = { n, by, end: Math.sign(d), at: c.at, who: c.who, squeezed: false }
      }
    }
    if (!worst) break
    const other = found?.n ?? (r.shove && s.tick - r.shove.tick < 4 ? r.shove.n : null)
    if (other && worst.n[0] * other[0] + worst.n[1] * other[1] < -0.1) {
      // As far from the one as from the other.
      found ??= worst
      found.squeezed = true
      const half = Math.min(worst.by, most) / 2
      goes(w, r, [r.at[0] + worst.n[0] * half, r.at[1], r.at[2] + worst.n[1] * half])
      break
    }
    const by = Math.min(worst.by, room)
    room -= by
    goes(w, r, [r.at[0] + worst.n[0] * by, r.at[1], r.at[2] + worst.n[1] * by])
    if (!found || worst.by > found.by) found = worst
  }
  if (found && !found.squeezed) r.shove = { n: found.n, tick: s.tick }
  return found
}

/** Whoever moves flies aside, twice as hard as he is hit, and is not in the way: it is he who has the toy brick, or the anvil (Carry). */
function ploughed(w: World, s: State, r: Wheel, near: readonly Near[]): readonly Near[] {
  return near.filter((n) => {
    if (!n.body.v && !n.actor.traffic) return true
    if (Math.abs(r.v) > 1 && bodyTouch([n], [r.at[0], r.at[1] + r.radius, r.at[2]], r.radius * 0.95).length) {
      // Somebody who was waiting at a red light (hats/works/): with that it is over.
      if (n.actor.traffic) s.halt = 0
      struck(w, s, n, Math.abs(r.v) * 2)
    }
    return false
  })
}

/** What stands in the way: along it, back from it, or right over it. True when something does. `with_`: how what he stands on drives, or drove when he left it. */
export function against(w: World, s: State, r: Wheel, near: readonly Near[], with_: readonly [number, number] | null | undefined = null): boolean {
  const through = !!s.carry?.through
  const hit = outOf(w, s, through || s.carry?.firm ? ploughed(w, s, r, near) : near, r)
  if (!hit) return false
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  const [ahead, right] = [c * hit.n[0] - n * hit.n[1], n * hit.n[0] + c * hit.n[1]]
  // How fast they come together: somebody who drives on before him is no wall.
  const its = hit.who?.body.v
  // And what is on the same wagon as he does not come at him at all.
  const [mx, mz] = with_ ?? [0, 0]
  const into = -(ahead * r.v + right * r.side) + ((its?.[0] ?? 0) - mx) * hit.n[0] + ((its?.[2] ?? 0) - mz) * hit.n[1]
  if (into <= 0) return true
  if (hit.squeezed) {
    if (w.map.edge && s.input.drive > 0) meets(s, r, hit.who?.actor.stops)
    r.v *= 0.99
    r.nudge *= 0.5
    r.side = 0
    return true
  }
  if (hit.who) struck(w, s, hit.who, through ? into * 2 : into)
  if (s.fall || s.rail || s.held) return true
  if (into > 1) say(s, 'bump', into > 5 ? 2 : 1, hit.at, clamp(into / 8))
  // Pushed back by somebody who drives at him he still goes the way he pedals, and round it: a toy car had shoved him before it along the road for a quarter of a minute (2026-12-31).
  const way = its && s.input.drive * r.v < 0 ? Math.sign(s.input.drive) : Math.sign(r.v || 1)
  const facing = -ahead * way
  // Where he gets on by himself (onward.ts) a wall does not turn him: he does, and never back.
  const minds = !!w.map.edge && !s.auto && !s.led && s.input.drive > 0
  if (minds && facing > 0.35) meets(s, r, hit.who?.actor.stops)
  // In the water he leans on it and pushes.
  if (r.wet > 0.4) {
    r.v *= facing > 0.5 ? 0.6 : 0.97
    r.nudge += facing > 0.5 ? 0 : (Math.sign(right || 1) * 2 - r.nudge) * 0.3
    return facing > 0.4
  }
  // In a corner he stays with the way he has begun to turn; and straight into a wall he turns to the side the hand points to.
  const hand = handOf(s.input.lean)
  const turn = facing > 0.97 && hand ? hand : Math.abs(r.nudge) > 0.6 ? Math.sign(r.nudge) : Math.sign(right || 1) * Math.sign(r.v || 1)
  if (facing > 0.85 && into > 1.6) {
    if (into > (WALL.bonk + KIND.bonk * gentle(s)) * Math.sqrt(s.feel?.weight ?? 1) && !s.odd?.sure && !hit.who?.body.gives && !through) {
      beginFall(w, s, 'bonk')
      return true
    }
    // Head on: back a little, and it shakes him. Off somebody who drives on before him only by the difference.
    const on = ((its?.[0] ?? 0) - mx) * c - ((its?.[2] ?? 0) - mz) * n
    const drives = on * Math.sign(r.v) > 0 ? on : 0
    r.v = drives - (r.v - drives) * WALL.back
    r.leanV += (roll(s) < 0.5 ? -1 : 1) * clamp(into / 6) * 0.9
    r.help = 12
    r.nudge = minds ? 0 : turn * 2.5
    return true
  }
  // At an angle: round it goes, and on along the wall.
  if (hit.end * way >= 0 && !r.gets) {
    const want = turn * Math.min(WALL.along, (Math.asin(clamp(facing)) + 0.1) * 9)
    r.nudge += (want - r.nudge) * 0.35
  }
  r.v -= Math.sign(r.v) * Math.min(Math.abs(r.v), into * facing * 0.35)
  r.side += right * into * 0.2
  if (into > 1.5) r.leanV += Math.sign(right) * clamp(into / 8) * 0.8
  return true
}

/** So far over his foot the land may be: he is lifted onto a slope across a little late. */
const LATE = WHEEL.climb + 0.1

/**
 * Under the land there is nothing, and from below it pushes him on. So one gets there through a hole in it and in no other way: where a board
 * over him and a bank before him close in on each other, he stays where he `was` a tick ago.
 */
export function keepOver(w: World, r: Wheel, was: V3, cuts?: readonly Cut[]): void {
  // Or where the land has been cut out (isle/cursor).
  if (cuts?.some((c) => c.gone && !c.thing && (holds(c, r.at) || holds(c, was)))) return
  if (!(heightAt(w.land, r.at[0], r.at[2]) > r.at[1] + LATE)) return
  const land = heightAt(w.land, was[0], was[2])
  if (!(land <= was[1] + LATE)) return
  r.at = [was[0], Math.max(r.at[1], land - LATE), was[2]]
  r.v *= 0.8
  r.side = 0
  r.vy = Math.max(0, r.vy)
}
