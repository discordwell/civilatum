// The light that is meant for him. From the last of the sun on he stands in one light that has a side, whatever the land behind him does: of the bright part of the sky, then of the moon, and wherever a lantern burns within six wheels of that. Somebody who lights a film does the same: it comes from where one sees
// it come from, but so far round to the lens that one sees the cheek it falls on; and his other cheek has the colour of the shade. Until 2027-01-02 there was a sheet of white paper beside the lens at dusk and silver from everywhere at night: the best sky of the game burnt behind him, a flame stood at his cheek, and he was grey (two art
// directors). By day there is none of it. It is worked out once for a picture, here; what he is made of, what he wears and whoever rides on him ask \`ownLight\`.
import type { Lamp, RGB, V3 } from '../../types'
import { airAt, HOURS } from '../../alp/hours'

/** Metres from him from which on a lantern is a light on him: six wheels. */
const REACHES = 15.6
/** So near to straight behind him it goes over to his other side: soft, or it would jump there. In radians. */
const OVER = 0.24
/** As light on white paper, as the film gets it: what each of them throws on the side that looks at it, and what there is on the other one; how high it stands, and how far round from the lens at the most, in radians. */
interface Source { hue: RGB; back: RGB; high: number; round: number }
const SKY: Source = { hue: [1.24, 0.73, 0.5], back: [0.27, 0.22, 0.36], high: 0.3, round: 0.9 }
const MOON: Source = { hue: [0.41, 0.41, 0.455], back: [0.078, 0.082, 0.118], high: 0.5, round: 1 }
const LAMP: Source = { hue: [1.28, 0.73, 0.3], back: [0.07, 0.06, 0.085], high: 0.2, round: 0.86 }

/** And what one twice as far off still gives his other cheek, where it stands on that side. */
const GLEAMS: RGB = [0.38, 0.2, 0.08]
export interface Own { /** Towards it, from him. */ to: V3; /** How much of what is held beside him by day it has taken the place of, 0 to 1. */ much: number; hue: RGB; back: RGB }
/** Where the last of the day is, and where the moon stands. Each keeps its place while the one goes and the other comes: the sky itself turns round from the one to the other in one step. */
const MOONSIDE = airAt(HOURS.night).disc
const NONE: Own = { to: [0, 1, 0], much: 0, hue: [0, 0, 0], back: [0, 0, 0] }
const soft = (a: number, b: number, v: number): number => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u) }

/** How far round from the lens towards something that stands there. */
function beside(eye: V3, him: V3, x: number, z: number, most: number): number {
  const by = Math.atan2(z, x) - Math.atan2(eye[2] - him[2], eye[0] - him[0]), s = Math.atan2(Math.sin(by), Math.cos(by)), far = Math.abs(s)
  return Math.sign(s) * Math.min(far, most) * (1 - soft(Math.PI - OVER, Math.PI, far))
}
/** How much of a lantern's light he has so far from it, in metres: hardly less at three wheels than at one, and none at six. */
export const onHim = (far: number): number => Math.max(0, 1 - (far / REACHES) ** 2) ** 1.25

export function ownLight(hour: number, eye: V3, him: V3, lamps: readonly Lamp[]): Own {
  const much = soft(0.6, 0.66, hour)
  if (!much) return NONE
  const last = airAt(Math.min(hour, HOURS.evening)).disc, moon = soft(0.72, 0.8, hour)
  const all: { of: Source; part: number; round: number; /** So many times as bright. */ more: number }[] = []
  let lit = 0
  for (const { at: [x, y, z], much: bright } of lamps) {
    const part = onHim(Math.hypot(x - him[0], y - him[1], z - him[2])) * Math.min(1, bright / 5)
    if (part <= 0) continue
    // (A flame on our side lights the cheek one sees by itself (lamps.ts). The one behind him does not, and there all of it has to come from here.)
    const [ex, ez] = [eye[0] - him[0], eye[2] - him[2]], [lx, lz] = [x - him[0], z - him[2]], ours = (ex * lx + ez * lz) / Math.max(Math.hypot(ex, ez) * Math.hypot(lx, lz), 1e-3)
    all.push({ of: LAMP, part, round: beside(eye, him, lx, lz, LAMP.round), more: 1.2 - 0.35 * ours })
    lit += part
  }
  // Two of them are not twice as much; and where they burn the sky and the moon go down, for that is what an eye gets used to.
  const lamp = Math.min(1, lit)
  for (const a of all) a.part *= lamp / Math.max(lit, 1e-6)
  const sky = (1 - 0.88 * lamp) * (1 - moon), silver = (1 - 0.88 * lamp) * moon
  all.push({ of: SKY, part: sky, round: beside(eye, him, last[0], last[2], SKY.round), more: 1 }, { of: MOON, part: silver, round: beside(eye, him, MOONSIDE[0], MOONSIDE[2], MOON.round), more: 1 })
  const sum = (of: (a: (typeof all)[number]) => number): number => all.reduce((n, a) => n + of(a) * a.part, 0)
  // (Which way it comes from the strongest decides, or nearly: between two lanterns, one on each side of him, it had come from the middle and he had no side.)
  const side = (of: (a: (typeof all)[number]) => number): number => sum((a) => of(a) * a.part ** 3) / (sum((a) => a.part ** 3) || 1)
  const b = Math.atan2(eye[2] - him[2], eye[0] - him[0]) + side((a) => a.round), high = side((a) => a.of.high)
  const mixed = (k: 'hue' | 'back'): RGB => [0, 1, 2].map((i) => sum((a) => a.of[k][i as 0] * (k === 'hue' ? a.more : 1))) as unknown as RGB
  // (He rides before its pool and one sees the two of them together: with nothing of it on him he had been pasted there. A stranger, 2027-01-02.)
  const gleam = Math.min(1, lamps.reduce((n, { at: [x, y, z], much: bright }) => {
    const [lx, lz] = [x - him[0], z - him[2]], beyond = (Math.cos(b) * lx + Math.sin(b) * lz) / Math.max(Math.hypot(lx, lz), 1e-3)
    return n + onHim(Math.hypot(lx, y - him[1], lz) / 2) * Math.min(1, bright / 5) * (1 - soft(-0.5, 0.4, beyond))
  }, 0)), back = mixed('back').map((v, i) => v + GLEAMS[i as 0] * gleam) as unknown as RGB
  return { to: [Math.cos(high) * Math.cos(b), Math.sin(high), Math.cos(high) * Math.sin(b)], much, hue: mixed('hue'), back }
}

/** The numbers of it in the block of the alp, and as the shaders ask it. */
export const OWN_FLOATS = 12
export const OWN_BLOCK = `
  vec4 alpOwn[3];    // the light that is meant for him (own.ts): towards it, and how much there is of it (0 by day); its colour; what lies on his other side`
export const OWN = `
/** What he has of it on a side that looks that way, as light on white paper. Its edge is soft, for it is a whole piece of sky, or the haze round a flame. */
vec3 ownLight(vec3 n){ return mix(alpOwn[2].rgb,alpOwn[1].rgb,smoothstep(-.08,.8,dot(n,alpOwn[0].xyz)))/film.x; }
`
export const ownInto = (d: Float32Array, o: number, { to, much, hue, back }: Own): void => d.set([...to, much, ...hue, 0, ...back, 0], o)
