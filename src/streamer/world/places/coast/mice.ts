import { FLOATS, hex, Sink, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { ink, puff, sides } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { fleshed } from '../../cast/craft/flesh'
import { half, NECK, twin } from '../../cast/figures/twin'
import { machine } from '../../isle/machine'
import { STUFF, type Prop, type Site, type State } from '../../types'

// The secret. In the arcade machine of this place is this very beach, only the other way round: he is the flamingo, and all that
// stood about are small brown mice in yellow helmets, who turn their heads. Until he goes in again, or is 100 m away.

/** Beside the end of the road, where nothing else stands. It looks at whoever comes down it. */
export const MACHINE = { x: 14.5, z: -227, yaw: -2.2 } as const
export function secret(site: Site): void {
  machine(site, 'flamingo', MACHINE.x, MACHINE.z, MACHINE.yaw)
  site.spot('machine', MACHINE.x + Math.cos(MACHINE.yaw) * 10, MACHINE.z - Math.sin(MACHINE.yaw) * 10, MACHINE.yaw + Math.PI)
}

/** Each tick: has the picture in the glass just gone round him, or is he too far away for it? */
export function turnsRound(s: State): boolean {
  const { gear } = s
  // Whoever of the two steps first: it was said by the tick before.
  if (s.moments.some((m) => m.tick === s.tick - 1 && m.kind === 'machine' && m.what === 'flamingo')) s.gear = { ...gear, flamingo: !gear?.flamingo }
  else if (gear?.flamingo && (Math.abs(s.ride.at[0]) > 200 || s.ride.at[2] > -85)) s.gear = { ...gear, flamingo: false }
  return !!s.gear?.flamingo
}

export { NECK }
/** So near to him they are drawn one by one, and look back: metres; and no more of them than that, the nearest. */
const NEAR = 24, MOST = 60
interface Twins { at: Float32Array; heads: Float32Array; n: number }
const near = new WeakMap<object, Twins>()
/** Takes those near him out of the copies, 12 numbers each for body and head, and keeps them for `twins`; returns how many are left. */
export function nearby(me: object, trunks: Float32Array, heads: Float32Array, n: number, him: V3): number {
  let mine = near.get(me)
  if (!mine) near.set(me, (mine = { at: new Float32Array(MOST * 12), heads: new Float32Array(MOST * 12), n: 0 }))
  mine.n = 0
  const away = (i: number): number => Math.hypot(trunks[i * 12]! - him[0], trunks[i * 12 + 1]! - him[1], trunks[i * 12 + 2]! - him[2])
  const all = Array.from({ length: n }, (_, i) => away(i)).filter((d) => d <= NEAR).sort((a, b) => a - b), last = all[Math.min(all.length, MOST) - 1] ?? 0
  for (let i = 0; i < n && mine.n < MOST; i++) {
    if (away(i) > last) continue
    const k = i * 12
    mine.at.set(trunks.subarray(k, k + 12), mine.n * 12)
    mine.heads.set(heads.subarray(k, k + 12), mine.n++ * 12)
    n--
    trunks.copyWithin(k, n * 12, n * 12 + 12)
    heads.copyWithin(k, n * 12, n * 12 + 12)
    i--
  }
  return n
}
const frameAt = (d: Float32Array, i: number): Frame => { const v = (k: number): V3 => [d[i * 12 + k]!, d[i * 12 + k + 1]!, d[i * 12 + k + 2]!]; return { o: v(0), x: v(3), y: v(6), z: v(9) } }
export function twins(s: Sink, me: object, st: State): void {
  const mine = near.get(me)
  if (!mine) return
  // Which one it is one knows by where it stands: their order changes.
  for (let i = 0; i < mine.n; i++) twin(s, frameAt(mine.at, i), frameAt(mine.heads, i), lives(st, me, Math.round(Math.abs(mine.at[i * 12]! * 7 + mine.at[i * 12 + 2]! * 13)) % 997))
}

const FLAT = turned([0, 0, 0], 0)
const HELMET = hex(0xffc21a), BELLY = hex(0xffe6af), fur = hex(0xac643a), pink = hex(0xff8374)

/** From very far away: a few balls. */
function body(s: Sink): void {
  puff(s, { ...FLAT, o: [0, 0.66, 0] }, [0.4, 0.56, 0.42], fur, 6, 0, 4)
  puff(s, { ...FLAT, o: [0.13, 0.6, 0] }, [0.33, 0.42, 0.31], BELLY, 5, 0, 3)
  for (const z of sides) puff(s, { ...FLAT, o: [0.22, 0.09, z * 0.25] }, [0.32, 0.12, 0.17], pink, 5, 0, 2)
}
function head(s: Sink): void {
  puff(s, { ...FLAT, o: [0.05, 0.36, 0] }, [0.46, 0.4, 0.42], fur, 6, 0, 4)
  puff(s, { ...FLAT, o: [0.02, 0.55, 0] }, [0.5, 0.36, 0.47], HELMET, 6, STUFF.gloss, 3)
  for (const z of sides) {
    puff(s, { ...FLAT, o: [-0.08, 0.6, z * 0.5] }, [0.1, 0.27, 0.25], fur, 5, 0, 3)
    puff(s, { ...FLAT, o: [0.5, 0.34, z * 0.2] }, [0.1, 0.14, 0.12], ink, 4, STUFF.gloss, 2)
  }
  puff(s, { ...FLAT, o: [0.42, 0.24, 0] }, [0.25, 0.24, 0.26], BELLY, 6, 0, 4)
  puff(s, { ...FLAT, o: [0.68, 0.27, 0] }, [0.07, 0.06, 0.06], ink, 4, STUFF.gloss, 2)
}
/** Whoever stands further away than those is made of the coarsest net. */
const coarse = (bone: 'body' | 'head') => (s: Sink): void => {
  const one = new Sink()
  half(one, bone)
  const plain = fleshed(one, 0)
  s.room(plain.n / FLOATS)
  s.data.set(plain.data.subarray(0, plain.n), s.n)
  s.n += plain.n
}
export const BODIES: Prop = { id: 'coast-mouse', seen: 620, draw: coarse('body'), far: body }
export const FACES: Prop = { id: 'coast-mouse-head', seen: 620, draw: coarse('head'), far: head }
