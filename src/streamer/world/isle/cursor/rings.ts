import { clamp, dice } from '../../../deadwatch/ending/mesh'
import { loosen } from '../../ride/loose'
import { say } from '../../ride/moments'
import type { State, V3, Wheel, World } from '../../types'
import { type Cursor } from './state'

// A click on the ground: a wave runs out from where it struck, as from a stone in a pond, and the ground itself heaves (draw/cuts.ts draws it by these numbers).
// Whoever is in the air when it passes is well; whoever rolls away before it is carried; the rest hops, he and every cone.

/** How fast it runs, how far, how wide its wave is, and how high at first. */
export const RING = { fast: 15, far: 34, wide: 5.4, high: 0.75 }
export const ringAt = (age: number): { r: number; high: number } => {
  const r = 1.5 + age * RING.fast
  return { r, high: RING.high * Math.max(0, 1 - (r / RING.far) ** 2) * Math.min(1, age / 0.08) }
}
/** What it does to him: up, over to the side, and on. */
const DOES = { up: 4.6, over: 2.1, on: 5, against: 0.72 }
const MOST = 26

export function click(me: Cursor, s: State, at: V3): void {
  ;(s.rings ??= []).push({ at, tick: s.tick })
  me.press = s.tick
  say(s, 'clicked', 3, at)
}

export function stepRings(me: Cursor, s: State, w: World): void {
  if (!s.rings) return
  s.rings = s.rings.filter((r) => ringAt((s.tick - r.tick) / 60).r < RING.far)
  if (!s.rings.length) {
    delete s.rings
    me.rang = []
    return
  }
  for (const ring of s.rings) {
    const age = (s.tick - ring.tick) / 60
    const [was, now] = [ringAt(age - 1 / 60), ringAt(age)]
    hop(s, w, ring.at, was.r, now.r, now.high / RING.high)
    throwsHim(me, s, ring, now)
  }
}

function throwsHim(me: Cursor, s: State, ring: { at: V3; tick: number }, { r, high }: { r: number; high: number }): void {
  const it = s.ride
  if (it.kind !== 'wheel' || s.fall || s.held || s.rail || me.rang.includes(ring.tick)) return
  const [x, z] = [it.at[0] - ring.at[0], it.at[2] - ring.at[2]], d = Math.hypot(x, z)
  if (d - r > 1.3 || Math.abs(it.at[1] - ring.at[1]) > 7) return
  me.rang.push(ring.tick)
  if (r - d > 3) return
  const k = high / RING.high
  // Over it he goes, and it is a joy.
  if (it.air > 4) return say(s, 'cleared', 2, it.at, k)
  heaves(s, it, x, z, k)
}
/** A wave goes by under him that comes along (x, z). isle/finale has its own, along the frame of a window. */
export function heaves(s: State, it: Wheel, x: number, z: number, k: number): void {
  const [c, n] = [Math.cos(it.yaw), Math.sin(it.yaw)], l = Math.hypot(x, z) || 1
  const [on, aside] = [(x * c - z * n) / l, (x * n + z * c) / l]
  Object.assign(it, { vy: DOES.up * (0.5 + 0.5 * k), air: 5, at: [it.at[0], it.at[1] + 0.06, it.at[2]] as V3 })
  // Away with it: it takes him along. Into it: it stops him, and tips him over.
  it.v = on > 0.5 && it.v > 1 ? Math.min(16, it.v + DOES.on * on * k) : it.v * (1 - (1 - DOES.against) * k)
  const lurch = Math.abs(aside) > 0.25 ? aside : (Math.sign(it.lean) || (dice(s.tick) < 0.5 ? -1 : 1)) * 0.75
  it.leanV += lurch * DOES.over * (0.4 + 0.6 * k)
  say(s, 'heaved', 2, it.at, k)
}

/** Everything loose hops as it goes by. */
function hop(s: State, w: World, at: V3, from: number, to: number, k: number): void {
  if (k < 0.1) return
  const lying = new Map(s.loose.map((l) => [l.i, l]))
  let n = 0
  for (let i = 0; i < w.loose.length && n < MOST; i++) {
    const l = lying.get(i), p = l?.at ?? w.loose[i]!.at
    const [x, z] = [p[0] - at[0], p[2] - at[2]], d = Math.hypot(x, z)
    if (d < from || d >= to || Math.abs(p[1] - at[1]) > 6 || l?.held) continue
    n++
    const [a, b, c] = [1, 2, 3].map((q) => dice(i * 7 + q * 31 + s.tick) - 0.5) as [number, number, number]
    loosen(w, s, i, { at: [p[0], p[1] + 0.04, p[2]], v: [(x / (d || 1)) * 1.6 * k, (3.1 + a) * clamp(k + 0.2), (z / (d || 1)) * 1.6 * k], w: [b * 3, a * 2, c * 3] })
  }
}
