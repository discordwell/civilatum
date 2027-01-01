import { add, atIn, cross, dot, mix3, mul, tube, turned, unit, within, WORLD, type Ring } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, TAU } from '../../roll/math'
import { local } from '../../roll/head'
import { through } from '../hats/millinery'
import { ALP } from '../alp/stuff'
import { FLICKS, SLIPS } from '../ride/hats'
import type { Frame, Hat, Sink, State, V3 } from '../types'

// His hats on his back. Somebody rides along and has his helmet to himself: then they hang at his nape by their string, the brim against his back and the crown away from him, and swing there as he leans. When whoever it was has got
// off, with one flick they go up over his head, turn over once and are back on it, while he laughs (ride/hats.ts says when).

/** How far they are from his head to his back, 0 to 1. */
export function hangs(s: State): number {
  const it = s.slung
  if (!it) return 0
  const t = s.tick - it.tick
  return it.back ? ease(clamp(t / SLIPS)) : 1 - clamp(t / FLICKS)
}

/** Where the brim is tied: behind his shoulders, under the edge of his helmet, in metres of the frame his hats are drawn in, from the middle of his chest. Lower down it lay in the middle of his back, and he had a second behind. */
const NAPE: V3 = [-0.33, 0.37, 0]
/** So far the wind of his own speed lifts them, in radians for each metre a second; and how they swing with their own sway, back and to the side. */
const LIFTS = 0.02, SWINGS = 0.7, ASIDE = 0.9
/** What is hollow lies with its brim against his back; anything else droops from its string. Or it says so itself. */
const turnedBy = (hat: Hat): number => hat.hangs ?? (hat.hollow ? 1.62 : 2.05)
/** And how high they fly when he flicks them up, and how far behind him, in metres. */
const OVER = 1.25, BEHIND = 0.42

/** Half as wide as a hat is at its rim, or where its string is tied round it. */
export const rimOf = (hat: Hat): number => Math.min(0.34, hat.hollow?.[0]?.[1] ?? hat.crown?.at(-1)?.[1] ?? 0.28)

/** Where the lowest of his hats hangs, its foot in the origin. `body` is his chest, as large as `head`. */
export function onBack(s: State, body: Frame, hat: Hat): Frame {
  const [ahead, right] = s.sway[0] ?? [0, 0], v = Math.abs(s.ride.v)
  const swings = local(body, NAPE, 0, clamp(right * ASIDE, -0.7, 0.7)), by = turnedBy(hat), f = local(swings, WORLD.o, 0, 0, by - Math.min(0.4, v * LIFTS) - clamp(Math.abs(ahead) * SWINGS, 0, 0.5))
  return { ...f, o: atIn(f, [-rimOf(hat) * Math.max(0, Math.sin(by)), 0, 0]) }
}

/** On its way from one to the other: `u` as `hangs` says. Each way it goes by the middle of the hat, or it would swing round on its foot like a door. */
export function between(s: State, head: Frame, body: Frame, hat: Hat, u: number): Frame {
  const back = onBack(s, body, hat), up = !s.slung?.back, half: V3 = [0, hat.tall / 2, 0]
  const arc = Math.sin(Math.PI * u), o = add(add(mix3(atIn(head, half), atIn(back, half), u), WORLD.y, arc * (up ? OVER : 0.1)), body.x, -arc * BEHIND)
  // Upright first, and turned from the way he looks to the way he goes: by the shorter way round.
  const y = unit(mix3(unit(head.y), unit(body.y), u)), flat = (v: V3): V3 => unit(add(v, y, -dot(v, y))), a = flat(head.x), b = flat(body.x), side = cross(a, y)
  const turn = Math.atan2(dot(b, side), dot(a, b)) * u, size = Math.hypot(...head.x), x = add(mul(a, Math.cos(turn)), side, Math.sin(turn)), f: Frame = { o, x: mul(x, size), y: mul(y, size), z: mul(cross(x, y), size) }
  // Flicked up it turns over once on its way, forwards.
  const it = within(f, turned(WORLD.o, 0, 0, mix(up ? -TAU : 0, turnedBy(hat), u)))
  return { ...it, o: atIn(it, [0, -hat.tall / 2, 0]) }
}

/** His body is a ball of such half axes (roll/mouse.ts, `torso`); the cord lies so many metres outside of it, on his fur and not in it. It is of leather, as the strap of his helmet: a red one had been a drop of blood under his chin (a stranger, 2027-01-01). */
const BODY: V3 = [0.322, 0.338, 0.312], FUR = 0.095, CORD: V3 = [0.17, 0.085, 0.06]
/** The string: from both sides of the brim over his shoulders, and together on his white chest. */
export function string(m: Sink, body: Frame, hat: Frame, r: number): void {
  const k = Math.hypot(...body.x), on = (x: number, y: number, z: number): V3 => { const l = 1 / Math.hypot(x, y, z); return atIn(body, [x * l * (BODY[0] + FUR), y * l * (BODY[1] + FUR), z * l * (BODY[2] + FUR)]) }
  for (const d of [1, -1]) {
    const way = through(atIn(hat, [r * 0.55, 0.02, d * r * 0.84]), on(-0.5, 0.8, d * 0.5), on(0.1, 0.8, d * 0.72), on(0.72, 0.52, d * 0.5), on(0.98, 0.12, d * 0.03)), at = Array.from({ length: 13 }, (_, i) => way(i / 12))
    tube(m, at.map((o, i): Ring => { const ahead = unit(add(at[Math.min(12, i + 1)]!, at[Math.max(0, i - 1)]!, -1)), x = unit(cross(ahead, unit(body.y))); return { o, x, z: unit(cross(ahead, x)), rx: 0.024 * k, rz: 0.024 * k } }), { c: CORD, stuff: ALP.rope, segs: 6 })
  }
}
