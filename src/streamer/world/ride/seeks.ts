import type { Fall, State, V3, World } from '../types'
import { heightAt } from '../solid'
import { meetsFor, sightOf, type Sight } from './sight'
import { cheeseOf } from './skid'
import { clamp, wrap } from './tuning'
import { bars, lastLook, rounds, touched } from './level'

// Where the lens stands level (level.ts) it waits for him who falls where it was. As a rule one sees him from there. But he had hung by his paws and the lens below him, and then he lay on the stone over it: two seconds of the underside of a cheese, and a post before it (two art directors, 2027-01-01: "a post hangs in the air, he in
// the corner, from behind"). So it asks whether one does see him, and if not, from where round him: a few places in every look, and the best of them is a cut. Nobody flies through a stone to get there.

/** Round him from where it is, in radians; so far from him and so high over him, in metres. */
const TURNS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, Math.PI] as const, FAR = [6.6, 7.8] as const, UP = [1.9, 3.1] as const
/** So many places in one look; from so much on he does not count as seen; for so many ticks it has to be like that; by so much a place has to be better; and so long it stays there then. */
const LOOKS = 9, BAD = 0.34, WAITS = 5, BETTER = 0.22, STAYS = 42, /** From so much on he is as good as hidden, and for no longer than so many ticks. */ HIDDEN = 0.6, SOONEST = 12
/** Half of how broad his cheese is, all round; and metres from the lens in which something is right before it. */
const CHEESE = 0.95, CLOSE = 2.6, /** And nearer than this it is not to be to him, nor to his cheese, for there he goes next: he had walked up to the lens and got on his wheel two metres from it. */ HIM = 3.9, IT = 3.3
/** What a look beside him counts that does not get there, and the one at his cheese. */
const BESIDE = { counts: 0.13, cheese: 0.24 } as const
/** So many seconds on he still has to be seen, for he is flying. */
const SOON = 0.35

export interface Seeking { bad: number; next: number; best: { at: V3; bad: number } | null; since: number }
export const calm = (): Seeking => ({ bad: 0, next: 0, best: null, since: -1e6 })

/** The same for a place that offers several (Eye.or): which of them, by its number; it stays with the one it has unless another is much better, and not at once again. `was`: null, it has none yet. */
export function picks(w: World, s: State, all: readonly V3[], was: { i: number; since: number } | null): { i: number; since: number } {
  if (was && (s.tick - was.since < SOONEST || s.tick % 6)) return was
  const see = sightOf(w, s), meets = meetsFor(w, s), airy = meetsFor(w, s, true), f = s.fall, rides = s.ride.kind === 'wheel' && !f && s.tick - (s.ride.fell ?? -1e6) > FELL, him: V3 = f ? f.him.at : [s.ride.at[0], s.ride.at[1] + 2.2, s.ride.at[2]], it: V3 = f ? cheeseOf(s, f).at : [him[0], him[1] - 50, him[2]], bad = (i: number): number => badly(w, see, all[i]!, him, it) + i * 0.02 + OTHER * turnsBack(s, him, all[i]!) + (!rides ? 0 : Math.max(LINED * touched(s, meets, all[i]!), EDGED * bars(s, airy, all[i]!, [0, 0, 0])) + ROUND * rounds(s, see, all[i]!, [0, 0, 0]) + BEFORE * faces(s, all[i]!))
  const now = was && all[was.i] ? bad(was.i) : Infinity
  // Hidden there he is looked for at once.
  if (now < BAD || (now < HIDDEN && s.tick - was!.since < STAYS)) return was!
  const each = all.map((_, i) => bad(i)), least = Math.min(...each)
  return least < now - BETTER ? { i: each.indexOf(least), since: s.tick } : was!
}

/** From there he goes the other way across the picture than he does in the one before: nobody cuts to that side (two art directors, 2027-01-02: off the ox he had rolled to the left, and after the cut to the right). As bad as a third of him behind something. */
const OTHER = 0.35
function turnsBack(s: State, him: V3, p: V3): number {
  const last = lastLook(s), { yaw, v } = s.ride, [x, , z] = s.fall?.him.v ?? [Math.cos(yaw) * v, 0, -Math.sin(yaw) * v], fast = Math.hypot(x, z)
  if (!last || fast < 1) return 0
  const across = (eye: V3, of: V3): number => { const [a, b] = [eye[0] - of[0], eye[2] - of[2]]; return (x * b - z * a) / (fast * (Math.hypot(a, b) || 1)) }, was = across(last.eye.at, last.him), is = across(p, him)
  return was * is < 0 && Math.min(Math.abs(was), Math.abs(is)) > 0.2 ? 1 : 0
}

/** As long as he rides: something that runs on behind his head; and a place before him, for there his left is not the picture's left. */
const LINED = 0.7, /** And an edge in the box round his head and his hats. */ EDGED = 0.42, /** And what comes before him into the circle round his head: worse than any of that behind it. */ ROUND = 1.2, BEFORE = 0.45, /** For so many ticks after a fall he is still what one looks at, from wherever that was. */ FELL = 240
/** How much he rides at a point, from 0 where it is beside him to 1. */
const faces = ({ ride: { at, yaw } }: State, p: V3): number => { const x = p[0] - at[0], z = p[2] - at[2]; return clamp(((Math.cos(yaw) * x - Math.sin(yaw) * z) / (Math.hypot(x, z) || 1) - 0.3) / 0.6) }
/** He runs for his cheese and looks at it: from beyond 72 degrees round from there one sees his back. So much that counts. */
const BACK = { from: 1.25, to: 2.2, counts: 0.22, near: 0.9 } as const
/** How badly one sees him from there, 0 to 1 and more: what stands before him, his own cheese, what is right before the lens; and from under him one sees his soles. */
function badly(w: World, see: Sight, at: V3, him: V3, it: V3): number {
  const x = at[0] - him[0], z = at[2] - him[2], l = Math.hypot(x, z) || 1, [sx, sz] = [(z / l) * 0.55, (-x / l) * 0.55]
  let n = 0
  for (const [side, up] of [[0, 0.5], [1, 0.35], [-1, 0.35], [0, 1]] as const) if (see([him[0] + sx * side, him[1] + up, him[2] + sz * side], at) < 1) n += 0.3
  // What stands right beside him takes more of the picture than he does, and of his cheese, which is half of the joke, one sees nothing: a post of the hay rack (2027-01-02).
  // (Also what is airy, and no wall for the lens where he rides.)
  const open = (p: V3): boolean => see(p, at) === 1 && !w.solid.ray(at, p)
  for (const k of [-4.2, -2.6, 2.6, 4.2]) if (!open([him[0] + sx * k, him[1] + 0.4, him[2] + sz * k])) n += BESIDE.counts
  if (Math.abs(it[1] - him[1]) < 3 && !open([it[0], it[1] + 0.7, it[2]])) n += BESIDE.cheese
  // His cheese, as a ball, on the way from the lens to his face.
  const d: V3 = [him[0] - at[0], him[1] + 0.3 - at[1], him[2] - at[2]], far = Math.hypot(...d) || 1, c: V3 = [it[0] - at[0], it[1] - at[1], it[2] - at[2]], along = (c[0] * d[0] + c[1] * d[1] + c[2] * d[2]) / far
  if (along > 0 && along < far - 0.35) n += 0.8 * clamp((CHEESE + 0.25 - Math.hypot(c[0] - (d[0] / far) * along, c[1] - (d[1] / far) * along, c[2] - (d[2] / far) * along)) / 0.5)
  if (Math.abs(it[1] - him[1]) < 3 && Math.hypot(it[0] - him[0], it[2] - him[2]) > BACK.near) n += BACK.counts * clamp((Math.abs(wrap(Math.atan2(z, x) - Math.atan2(it[2] - him[2], it[0] - him[0]))) - BACK.from) / (BACK.to - BACK.from))
  let close = CLOSE
  for (const t of w.solid.touch(at, CLOSE)) { const q: V3 = [t.at[0] - at[0], t.at[1] - at[1], t.at[2] - at[2]], r = Math.hypot(...q); if (r < close && -q[1] < 0.8 * r && (q[0] * d[0] + q[1] * d[1] + q[2] * d[2]) > 0.3 * r * far) close = r }
  return n + 0.6 * clamp((HIM - far) / 1.5) + 0.45 * clamp((IT - Math.hypot(...c)) / 1.2) + 0.55 * (1 - close / CLOSE) + 0.3 * clamp((him[1] - 0.2 - at[1]) / 1.2)
}

/** Another place for the lens, if one does not see him from where it is; `held`. Asked once in each look. */
export function seeks(w: World, s: State, f: Fall, c: Seeking, held: V3, ticks: number): V3 | null {
  const see = sightOf(w, s), him = f.him.at, /** In his arms it stands before nobody: it had cut to elsewhere while he heaved it up. */ it: V3 = s.tick >= f.heave ? [him[0], him[1] - 50, him[2]] : cheeseOf(s, f).at, flies = f.still > s.tick, v = f.him.v, soon: V3 = flies ? [him[0] + v[0] * SOON, him[1], him[2] + v[2] * SOON] : him
  const bad = (at: V3): number => Math.max(badly(w, see, at, him, it), flies && Math.hypot(v[0], v[2]) > 2 ? 0.85 * badly(w, see, at, soon, it) : 0), now = bad(held)
  c.bad = now > BAD ? c.bad + ticks : 0
  if (c.bad < WAITS || s.tick - c.since < STAYS) return void Object.assign(c, { next: 0, best: null }), null
  const a = Math.atan2(held[2] - him[2], held[0] - him[0]), all = TURNS.length * FAR.length * UP.length
  for (let n = 0; n < LOOKS && c.next < all; n++, c.next++) {
    const turn = TURNS[c.next % TURNS.length]!, k = Math.floor(c.next / TURNS.length), far = FAR[k % 2]!, up = UP[k >> 1]!, x = him[0] + Math.cos(a + turn) * far, z = him[2] + Math.sin(a + turn) * far, land = heightAt(w.land, x, z)
    const floor = Math.max(w.solid.under(x, him[1] + up + 1, z)?.y ?? -Infinity, land === land && land < him[1] + up + 1 ? land : -Infinity), at: V3 = [x, Math.max(him[1] + up, floor + 1.1 + w.map.level!.grass(w, x, z)), z]
    if (at[1] > him[1] + 4.4 || (land === land && at[1] < land + 0.5) || w.solid.touch(at, 0.6).length) continue
    const k_ = bad(at) + Math.abs(turn) * 0.05 + (up - UP[0]) * 0.05
    if (!c.best || k_ < c.best.bad) c.best = { at, bad: k_ }
    // As good as it gets.
    if (k_ < 0.12) { c.next = all; break }
  }
  if (c.next < all) return null
  const { best } = c
  Object.assign(c, { next: 0, best: null })
  if (!best || best.bad > now - BETTER) return null
  Object.assign(c, { bad: 0, since: s.tick })
  return best.at
}
