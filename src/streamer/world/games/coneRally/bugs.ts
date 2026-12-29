import { hex, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { puff } from '../../cast/paint'
import { roll } from '../../ride/dice'
import { say } from '../../ride/moments'
import { STUFF, type State, type V3, type World } from '../../types'
import { along, pointAt } from './course'
import { pinned, trackFor } from './cups'
import { lineOf } from './driver'
import { seenFrom } from './eye'
import type { Rally } from './state'

// What is broken in Cone Rally beyond the car (ride/carbugs.ts): the gates count as they like, a tree throws whoever touches it
// 30 m up, clouds fall on to the road and stay there. And which of all the bugs one can see just now.

const CLOUD = { every: 180, ahead: 58, falls: 70, most: 14, wide: 2.7 }
const TREE = { long: 4.2, wide: 2.8, up: 31 }

export function stepBugs(r: Rally, s: State, w: World): void {
  const has = (id: string) => s.bugs.includes(id), c = s.ride
  if (!r.go || r.done || c.kind !== 'car') return
  const t = trackFor(w)
  if (has('treeTrampoline') && !s.held && !s.fall) {
    if (!r.trees) r.trees = bring(s, w)
    const moved = new Map(s.loose.map((l) => [l.i, l.at])), [cos, sin] = [Math.cos(c.yaw), Math.sin(c.yaw)]
    for (const [i, l] of w.loose.entries()) {
      if (l.kind.id !== 'rally.tree' || r.threw?.includes(i)) continue
      const at = moved.get(i) ?? l.at, x = at[0] - c.at[0], z = at[2] - c.at[2]
      if (c.vy > 3 || Math.abs(x * cos - z * sin) > TREE.long || Math.abs(x * sin + z * cos) > TREE.wide || Math.abs(at[1] - c.at[1]) > 4) continue
      c.vy = TREE.up
      c.air = 1
      r.sprung = s.tick
      say(s, 'trampoline', 4, c.at, 1, 'tree')
      // It comes along, and each does it once. It used to stay, he was set down before it again, and one tree threw a stranger into the sea three times (2026-12-29).
      r.threw = [...(r.threw ?? []), i]
      const it = s.loose.find((o) => o.i === i), side = x * sin + z * cos > 0 ? 11 : -11
      if (it) Object.assign(it, { v: [side * sin, 21, side * cos], w: [2.6, 1.4, -3.1], quiet: 0 })
    }
  }
  if (has('cloudsFall')) {
    if ((s.tick - r.go) % CLOUD.every === 30) {
      const at = pointAt(t, r.s + CLOUD.ahead, (roll(s) * 2 - 1) * (along(t, t.half, r.s + CLOUD.ahead) - 1.5))
      r.clouds.push({ at: [at[0], (w.solid.under(at[0], at[1] + 5, at[2])?.y ?? at[1]) + 0.1, at[2]], tick: s.tick })
      if (r.clouds.length > CLOUD.most) r.clouds.shift()
    }
    for (const q of r.clouds) {
      if (s.tick === q.tick + CLOUD.falls) say(s, 'cloud', 2, q.at, 1, 'crump')
      if (s.tick < q.tick + CLOUD.falls || Math.hypot(q.at[0] - c.at[0], q.at[2] - c.at[2]) > CLOUD.wide || Math.abs(q.at[1] - c.at[1]) > 2) continue
      // Soft: it lets nobody through fast, and gives a little hop.
      c.v *= 0.955
      if (!c.air && c.v > 7) c.vy = Math.max(c.vy, 2.6)
    }
  }
  const { bug } = c
  if (bug.hole || c.lost.length) r.saw[bug.hole ? 'fallThrough' : 'wheelsOff'] = s.tick
}

/** The trees come to the edge of the road, and every third stands where the best line is, or nobody would ever touch one. */
function bring(s: State, w: World): boolean {
  const t = trackFor(w), all = w.loose.flatMap((l, i) => (l.kind.id === 'rally.tree' ? [i] : []))
  all.forEach((i, k) => {
    const at = 58 + ((t.long - 90) * k) / all.length
    if (at > t.clear[0] - 6 && at < t.clear[1] + 8) return
    const p = pointAt(t, at, k % 3 ? (k % 2 ? 1 : -1) * (along(t, t.half, at) - 1.6) : along(t, lineOf(t, pinned(t)), at)), y = w.solid.under(p[0], p[1] + 3, p[2])?.y ?? p[1]
    s.loose.push({ i, at: [p[0], y + w.loose[i].kind.half[1], p[2]], q: [0, 0, 0, 1], v: [0, 0, 0], w: [0, 0, 0], quiet: 99 })
  })
  return true
}

/** The bugs in the picture now. */
export function showing(r: Rally, s: State): readonly string[] {
  const c = s.ride, has = (id: string) => s.bugs.includes(id)
  if (!r.go || r.paused || c.kind !== 'car') return []
  const drives = Math.abs(c.v) > 3
  const seen: Record<string, boolean> = {
    fallThrough: !!c.bug.hole, wheelsOff: c.lost.length > 0, hornStuck: true, hugeCar: true, timerHours: !r.done, cameraStuck: drives && r.time > 60,
    steerInverted: drives && Math.abs(s.input.lean) > 0.3, reverseOnly: c.v < -2, iceRoad: drives && c.floor === 'road' && Math.abs(c.side) > 2,
    gatesShuffled: r.gate > 0, treeTrampoline: r.sprung > 0 && s.tick < r.sprung + 200,
    cloudsFall: r.clouds.some((q) => Math.hypot(q.at[0] - c.at[0], q.at[2] - c.at[2]) < 70),
  }
  return s.bugs.filter((id) => has(id) && seen[id])
}

const white = hex(0xffffff), pale = hex(0xe3eefc)
export function drawClouds(sink: Sink, r: Rally, s: State) {
  const eye = seenFrom(r)
  for (const [i, q] of r.clouds.entries()) {
    // He is through it and the eye comes after him: it goes thin before that. From inside, the picture was one flat purple (a stranger, 2026-12-29).
    const room = eye ? clamp((Math.hypot(q.at[0] - eye[0], q.at[2] - eye[2]) - 3.2) / 2.6) : 1
    if (!room) continue
    const t = s.tick - q.tick, down = clamp(t / CLOUD.falls), land = t - CLOUD.falls
    const y = q.at[1] + 46 * (1 - down * down)
    const flat = land > 0 ? 1 - 0.45 * Math.exp(-land / 16) * Math.cos(land * 0.28) : 1.1
    for (const [k, [x, h, z, size]] of ([[0, 0.9, 0, 1.75], [1.7, 0.6, 0.3, 1.2], [-1.7, 0.6, -0.2, 1.3], [0.6, 0.55, 1.2, 1.1], [-0.5, 0.5, -1.3, 1.15]] as const).entries()) {
      const a = i * 1.9, at: V3 = [q.at[0] + x * Math.cos(a) + z * Math.sin(a), y + h * flat * room, q.at[2] - x * Math.sin(a) + z * Math.cos(a)], wide = size * (2 - flat) * room
      puff(sink, turned(at, a), [wide, size * 0.78 * flat * room, wide], k % 2 ? pale : white, 14, STUFF.matt)
    }
  }
}
