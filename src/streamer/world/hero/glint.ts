import { atIn, cross, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp } from '../../roll/math'
import { soft } from '../fx/memory'
import { lastSaid } from '../ride/moments'
import { STUFF, type Frame, type RGB, type Sink, type State, type V3 } from '../types'

// He is crouched as deep as he can: a star of light on the brim of his helmet, as it clicks. It is large for a moment, and small as long as he stays down there.

const LIGHT: RGB = [2.6, 2.4, 1.7]
/** Ticks in which it comes and is large; how far its long points reach, large and small. */
const BURSTS = 16, LONG = [0.86, 0.3] as const

/** The same star on the rind he has polished (bored.ts): `side` 0, right where `lid` is. `lid` is the frame his helmet sits in, `since` how many ticks he has been down all the way; below 0 he is not. */
export function glint(m: Sink, lid: Frame, since: number, eye: V3 | undefined, side = 0.42, alp = false): void {
  if (since < 0 || !eye) return
  if (alp) return shines(lid, since, eye, side)
  const u = clamp(since / BURSTS), long = (side ? 1 : 0.55) * (LONG[1] + (LONG[0] - LONG[1]) * Math.sin(Math.PI * u ** 0.6) * (1 - u * 0.2) + 0.05 * Math.sin(since * 0.5) * u)
  // On whichever side of the helmet one looks at.
  const near = Math.sign((eye[0] - lid.o[0]) * lid.z[0] + (eye[1] - lid.o[1]) * lid.z[1] + (eye[2] - lid.o[2]) * lid.z[2]) || 1
  star(m, side ? atIn(lid, [side, 0.34, side * near]) : lid.o, eye, long, 0.35 * u, LIGHT)
}

/** On the alp no light has points (two art directors, 2027-01-01): there it is a soft shine, that comes and stays as small. */
function shines(lid: Frame, since: number, eye: V3, side: number): void {
  const u = clamp(since / BURSTS), near = Math.sign((eye[0] - lid.o[0]) * lid.z[0] + (eye[1] - lid.o[1]) * lid.z[1] + (eye[2] - lid.o[2]) * lid.z[2]) || 1, at = side ? atIn(lid, [side, 0.34, side * near]) : lid.o, d = unit(sub(eye, at)), burst = Math.sin(Math.PI * u ** 0.6)
  soft({ at: [at[0] + d[0] * 0.12, at[1] + d[1] * 0.12, at[2] + d[2] * 0.12], size: 0.24 + 0.2 * burst, tint: [3.4, 2.9, 1.9], thick: 0.5 + 0.35 * burst, odd: 0, kind: 'shine' })
}

/** A star of light that looks at the eye, a hand before `at`; `long`: how far its upright points reach, in metres; `fat`: how thick it is between them, a share of that. */
export function star(m: Sink, at: V3, eye: V3, long: number, turn: number, light: RGB, fat = 0.13): void {
  const z = unit(sub(eye, at)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), o: V3 = [at[0] + z[0] * 0.2, at[1] + z[1] * 0.2, at[2] + z[2] * 0.2]
  const point = (i: number): V3 => {
    const a = (i * Math.PI) / 4 + turn, r = i % 2 ? long * fat : i % 4 ? long * 0.62 : long
    const [p, q] = [mul(x, Math.sin(a) * r), mul(y, Math.cos(a) * r)]
    return [o[0] + p[0] + q[0], o[1] + p[1] + q[1], o[2] + p[2] + q[2]]
  }
  for (let i = 0; i < 8; i++) m.quad(o, point(i + 1), point(i), o, z, light, STUFF.glow)
}

/** Ticks he has been down all the way; -1 while he is not. */
export const cocked = (s: State): number => (s.ride.kind === 'wheel' && s.ride.crouch >= 1 && !s.ride.air ? s.tick - (lastSaid(s, 'cocked')?.tick ?? s.tick) : -1)
