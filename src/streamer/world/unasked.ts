import { atIn, box, clamp, hex, turned, within, type Frame, type RGB, type Sink } from '../deadwatch/ending/mesh'
import { say } from './ride/moments'
import type { State, Unasked, V3, World } from './types'

// Claude has put himself into the game, and nobody asked for it (sim/systems/agents/own.ts, content/allowed.ts `guy`): he
// stands beside the way a little after the start, in a white hard hat and a tie, looks at whoever comes, and waves. Run into, he
// flies, lands on his feet farther on, and waves. There are more of him each time. He is no part of any map and no wall: what
// one rides goes through him.

/** One of the pixels he is made of on the desk (ui/windows/terminal/scenes/pixelClaude.ts), in metres: hat and all he is 2 m, no higher than what one rides, and one sees the title over him. */
const PX = 0.042
const [BODY, LIGHT, SHADE, EYE, CREAM, WHITE, GREY, TIE, KNOT] = [
  0xd77d5c, 0xeda183, 0xa9553b, 0x1d1210, 0xfff1d6, 0xf6fafa, 0xb5c4c8, 0xc93148, 0xe0455a,
].map(hex) as RGB[]

function figure(sink: Sink, f: Frame, px: number, t: number, waves: boolean): void {
  /** A block from corner to corner, in his pixels: x to his left, y up from his feet, z out of his face. */
  const block = (g: Frame, [x0, y0, z0]: V3, [x1, y1, z1]: V3, c: RGB): void => {
    const o = atIn(g, [((x0 + x1) / 2) * px, ((y0 + y1) / 2) * px, ((z0 + z1) / 2) * px])
    box(sink, { ...g, o }, [((x1 - x0) / 2) * px, ((y1 - y0) / 2) * px, ((z1 - z0) / 2) * px], c)
  }
  for (const [i, x] of [-17, -9, 3, 11].entries()) block(f, [x, 0, i % 2 ? -5 : 0], [x + 6, 9, i % 2 ? 1 : 6], SHADE)
  block(f, [-21, 8, -8], [21, 32, 8], BODY)
  block(f, [-21, 32, -8], [21, 35, 8], LIGHT)
  block(f, [-21.2, 8, -8.2], [21.2, 12, 8.2], SHADE)
  const shut = (t + 40) % 210 < 8
  for (const x of [-11, 7]) {
    block(f, [x, shut ? 24 : 21, 8], [x + 5, shut ? 25 : 29, 8.6], EYE)
    if (!shut) block(f, [x + 2.5, 26, 8.6], [x + 5, 29, 9], CREAM)
  }
  block(f, [-4, waves ? 14 : 16, 8], [4, 17.5, 8.6], EYE)
  if (waves) block(f, [-3, 16, 8.6], [3, 17.5, 9], CREAM)
  block(f, [-3, 10, 8.2], [3, 13, 9.6], KNOT)
  block(f, [-2.5, 2, 8.2], [2.5, 10, 9.2], TIE)
  // The hat of whoever is in charge.
  block(f, [-22, 35, -10], [22, 37.5, 13], WHITE)
  block(f, [-22, 35, -10], [22, 36, 13.1], GREY)
  block(f, [-16, 37.5, -8], [16, 42, 8], WHITE)
  block(f, [-12, 42, -6], [12, 45, 6], WHITE)
  block(f, [-3, 37.5, -8.6], [3, 47, 8.6], CREAM)
  // One hand down, the other up and going to and fro.
  block(f, [-29, 13, -4], [-21, 19, 4], BODY)
  block(f, [-33, 11, -4.5], [-26, 19, 4.5], LIGHT)
  const arm = within(f, turned([21 * px, 20 * px, 0], 0, 0, waves ? 0.8 + Math.sin(t * 0.2) * 0.45 : -0.45))
  block(arm, [0, -3, -4], [12, 3, 4], BODY)
  block(arm, [10, -4, -4.5], [18, 4, 4.5], LIGHT)
}

// ---------- where he stands ----------

const FLIES = 62
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Ground he can stand on, about as high as `near` is, or a step or two down: Flip Lot begins on a ramp. */
function ground(w: World, x: number, z: number, near: number): V3 | null {
  const g = w.solid.under(x, near + 2.2, z)
  return g && g.y > near - 9 && g.y < near + 1.3 && g.n[1] > 0.93 ? [x, g.y, z] : null
}

interface Place {
  /** The first of them, so far ahead of the start and to the right; and each next from the one before. */
  first: readonly [ahead: number, right: number]
  next: readonly [ahead: number, right: number]
  /** So many times as large. */
  size?: number
}
/**
 * Where a game begins, by its map, with its title in the picture: clear of the letters, of who starts beside him and of your face in
 * the corner. He stood before the E of all three GAMEs and CHEESEs (2026-12-29).
 */
const PLACES: Readonly<Record<string, Place>> = {
  // 1985 has 240 dots in a row, and he should be more than five of them.
  trailwest: { first: [0.5, 11], next: [3.4, 6], size: 1.6 },
  carGame: { first: [5, 5.5], next: [0.3, 2.5] },
  coneRally: { first: [9, 9.5], next: [2, 1.4] },
  // One sees them from the top of the ramp.
  flipLot: { first: [26, 12], next: [2.6, 1.6], size: 1.4 },
  // The family backs out of the drive: they are on the lawn, beside the boot that is being packed.
  lastExit: { first: [3.2, 5.2], next: [3, -0.4] },
  mouseGame: { first: [5, 5.5], next: [0.3, 2.5] },
  island: { first: [3, 4.2], next: [0.2, 2.5] },
}
const placeOf = (s: State): Place | undefined => PLACES[/^[a-zA-Z]+/.exec(s.map)?.[0] ?? '']
/** On the island he may begin anywhere he has been; the title is here. */
const TITLE_AT: V3 = [0, 4, 268]

/** Beside the way he has before him, one behind the other. */
function lineUp(w: World, s: State, n: number): Unasked[] {
  const { at, yaw } = s.ride
  const [ax, az] = [Math.cos(yaw), -Math.sin(yaw)]
  const row = (from: readonly [number, number], next: readonly [number, number]): Unasked[] | null => {
    const all = Array.from({ length: n }, (_, i) => {
      const [along, side] = [from[0] + i * next[0], from[1] + i * next[1]]
      return ground(w, at[0] + ax * along - az * side, at[2] + az * along + ax * side, at[1])
    })
    return all.every((p) => p !== null) ? all.map((p) => ({ at: p!, from: p!, since: -FLIES })) : null
  }
  const place = s.map !== 'island' || flat(at, TITLE_AT) < 3 ? placeOf(s) : undefined
  const there = place && row(place.first, place.next)
  if (there) return there
  // On his right: there one sees them past what he rides.
  for (const along of [14, 18, 11, 23, 28, 34])
    for (const side of [5.2, 4, 6.5, 8, 11, -5.2, -4, -8, -12]) {
      const here = row([along, side], [3.1, 0])
      if (here) return here
    }
  return []
}

/** One tick of them. */
export function stepUnasked(w: World, s: State): void {
  const u = s.unasked!
  u.stand ??= lineUp(w, s, u.n)
  const { ride } = s
  const v = Math.abs(ride.v)
  if (v < 1.5 || s.fall) return
  for (const c of u.stand) {
    if (s.tick - c.since < FLIES + 20 || flat(c.at, ride.at) > (ride.kind === 'car' ? 2.5 : 1.7) || Math.abs(c.at[1] - ride.at[1]) > 3) continue
    const far = 5 + Math.min(12, v * 0.55)
    // Straight on, and a little to the side he stood on.
    const [ax, az] = [Math.cos(ride.yaw), -Math.sin(ride.yaw)]
    const side = Math.sign((c.at[0] - ride.at[0]) * -az + (c.at[2] - ride.at[2]) * ax) || 1
    const to = ground(w, c.at[0] + ax * far - az * side * 2.4, c.at[2] + az * far + ax * side * 2.4, c.at[1]) ?? c.at
    Object.assign(c, { from: c.at, at: to, since: s.tick })
    say(s, 'squeak', 3, c.from, 1, 'claude')
  }
}

export function drawUnasked(sink: Sink, s: State): void {
  const px = PX * (placeOf(s)?.size ?? 1)
  for (const [i, c] of (s.unasked?.stand ?? []).entries()) {
    if (flat(c.at, s.ride.at) > 90) continue
    const t = s.tick + i * 23
    const u = clamp((s.tick - c.since) / FLIES)
    const [x, z] = [c.from[0] + (c.at[0] - c.from[0]) * u, c.from[2] + (c.at[2] - c.from[2]) * u]
    const y = c.from[1] + (c.at[1] - c.from[1]) * u + 4 * u * (1 - u) * 3.6
    const looks = Math.atan2(s.ride.at[0] - x, s.ride.at[2] - z)
    const hop = u === 1 ? Math.abs(Math.sin(t * 0.08)) * 0.05 : 0
    // Over his middle, twice round.
    const spin = u < 1 ? u * Math.PI * 4 : 0
    const mid = turned([x, y + hop + 22 * px, z], looks, -spin)
    figure(sink, within(mid, turned([0, -22 * px, 0], 0)), px, t, u === 1 && flat(c.at, s.ride.at) < 34)
  }
}
