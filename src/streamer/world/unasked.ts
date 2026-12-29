import { atIn, box, clamp, hex, turned, within, type Frame, type RGB, type Sink } from '../deadwatch/ending/mesh'
import { say } from './ride/moments'
import type { State, Unasked, V3, World } from './types'

// Claude has put himself into the game, and nobody asked for it (sim/systems/agents/own.ts, content/allowed.ts `guy`): he
// stands beside the way a little after the start, in a white hard hat and a tie, looks at whoever comes, and waves. Run into, he
// flies, lands on his feet farther on, and waves. There are more of him each time. He is no part of any map and no wall: what
// one rides goes through him.

/** One of the pixels he is made of on the desk (ui/windows/terminal/scenes/pixelClaude.ts), in metres. */
const PX = 0.062
const [BODY, LIGHT, SHADE, EYE, CREAM, WHITE, GREY, TIE, KNOT] = [
  0xd77d5c, 0xeda183, 0xa9553b, 0x1d1210, 0xfff1d6, 0xf6fafa, 0xb5c4c8, 0xc93148, 0xe0455a,
].map(hex) as RGB[]

/** A block from corner to corner, in his pixels: x to his left, y up from his feet, z out of his face. */
function block(sink: Sink, f: Frame, [x0, y0, z0]: V3, [x1, y1, z1]: V3, c: RGB): void {
  const o = atIn(f, [((x0 + x1) / 2) * PX, ((y0 + y1) / 2) * PX, ((z0 + z1) / 2) * PX])
  box(sink, { ...f, o }, [((x1 - x0) / 2) * PX, ((y1 - y0) / 2) * PX, ((z1 - z0) / 2) * PX], c)
}

function figure(sink: Sink, f: Frame, t: number, waves: boolean): void {
  for (const [i, x] of [-17, -9, 3, 11].entries()) block(sink, f, [x, 0, i % 2 ? -5 : 0], [x + 6, 9, i % 2 ? 1 : 6], SHADE)
  block(sink, f, [-21, 8, -8], [21, 32, 8], BODY)
  block(sink, f, [-21, 32, -8], [21, 35, 8], LIGHT)
  block(sink, f, [-21.2, 8, -8.2], [21.2, 12, 8.2], SHADE)
  const shut = (t + 40) % 210 < 8
  for (const x of [-11, 7]) {
    block(sink, f, [x, shut ? 24 : 21, 8], [x + 5, shut ? 25 : 29, 8.6], EYE)
    if (!shut) block(sink, f, [x + 2.5, 26, 8.6], [x + 5, 29, 9], CREAM)
  }
  block(sink, f, [-4, waves ? 14 : 16, 8], [4, 17.5, 8.6], EYE)
  if (waves) block(sink, f, [-3, 16, 8.6], [3, 17.5, 9], CREAM)
  block(sink, f, [-3, 10, 8.2], [3, 13, 9.6], KNOT)
  block(sink, f, [-2.5, 2, 8.2], [2.5, 10, 9.2], TIE)
  // The hat of whoever is in charge.
  block(sink, f, [-22, 35, -10], [22, 37.5, 13], WHITE)
  block(sink, f, [-22, 35, -10], [22, 36, 13.1], GREY)
  block(sink, f, [-16, 37.5, -8], [16, 42, 8], WHITE)
  block(sink, f, [-12, 42, -6], [12, 45, 6], WHITE)
  block(sink, f, [-3, 37.5, -8.6], [3, 47, 8.6], CREAM)
  // One hand down, the other up and going to and fro.
  block(sink, f, [-29, 13, -4], [-21, 19, 4], BODY)
  block(sink, f, [-33, 11, -4.5], [-26, 19, 4.5], LIGHT)
  const arm = within(f, turned([21 * PX, 20 * PX, 0], 0, 0, waves ? 0.8 + Math.sin(t * 0.2) * 0.45 : -0.45))
  block(sink, arm, [0, -3, -4], [12, 3, 4], BODY)
  block(sink, arm, [10, -4, -4.5], [18, 4, 4.5], LIGHT)
}

// ---------- where he stands ----------

const FLIES = 62
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** Ground he can stand on, about as high as `near` is, or a step or two down: Flip Lot begins on a ramp. */
function ground(w: World, x: number, z: number, near: number): V3 | null {
  const g = w.solid.under(x, near + 2.2, z)
  return g && g.y > near - 9 && g.y < near + 1.3 && g.n[1] > 0.93 ? [x, g.y, z] : null
}

/** Beside the way he has before him, one behind the other. */
function lineUp(w: World, s: State, n: number): Unasked[] {
  const { at, yaw } = s.ride
  const [ax, az] = [Math.cos(yaw), -Math.sin(yaw)]
  // On his right: there one sees them past what he rides. From a height, as he begins in Flip Lot, only what is farther off is in the picture.
  const down = at[1] - (w.solid.under(at[0] + ax * 30 - az * 9, at[1] + 2, at[2] + az * 30 + ax * 9)?.y ?? at[1])
  // The family backs out of the drive: they are on the lawn, beside the boot that is being packed.
  const [froms, sides] = s.map.startsWith('lastExit') ? [[2], [7]] : down > 3 ? [[34, 28, 40], [7, 10, -7]] : [[14, 18, 11, 23, 28, 34], [5.2, 4, 6.5, 8, 11, -5.2, -4, -8, -12]]
  for (const from of froms!)
    for (const side of sides!) {
      const all = Array.from({ length: n }, (_, i) => {
        const along = from + i * 3.1
        return ground(w, at[0] + ax * along - az * side, at[2] + az * along + ax * side, at[1])
      })
      if (all.every((p) => p !== null)) return all.map((p) => ({ at: p!, from: p!, since: -FLIES }))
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
    const mid = turned([x, y + hop + 22 * PX, z], looks, -spin)
    figure(sink, within(mid, turned([0, -22 * PX, 0], 0)), t, u === 1 && flat(c.at, s.ride.at) < 34)
  }
}
