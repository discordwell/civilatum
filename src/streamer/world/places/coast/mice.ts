import { along, atIn, hex, tube, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { fur, pink } from '../../../roll/head'
import { ink, puff, sides, tri, white } from '../../../roll/props/kit'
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

/** Where the head sits on the body, at the size of a flamingo of 1: they are two metres high. */
export const NECK: V3 = [0, 1.12, 0]
const FLAT = turned([0, 0, 0], 0)
const HELMET = hex(0xffc61c), BELLY = hex(0xd98a55)

/** Paws on the belly, feet apart, and a tail: one is to see who it is from ten metres away too. */
function body(s: Sink, plain = false): void {
  puff(s, { ...FLAT, o: [0, 0.66, 0] }, [0.4, 0.56, 0.42], fur, plain ? 6 : 9, 0, plain ? 4 : 6)
  puff(s, { ...FLAT, o: [0.13, 0.6, 0] }, [0.33, 0.42, 0.31], BELLY, plain ? 5 : 8, 0, plain ? 3 : 5)
  for (const z of sides) {
    puff(s, { ...FLAT, o: [0.22, 0.09, z * 0.25] }, [0.32, 0.12, 0.17], pink, plain ? 5 : 7, 0, plain ? 2 : 4)
    const arm = along([[0.02, 0.98, z * 0.33], [0.2, 0.72, z * 0.55], [0.46, 0.7, z * 0.27]], () => 0.1, [0, 1, 0])
    tube(s, arm, { c: fur, segs: plain ? 3 : 6, caps: false })
    puff(s, { ...FLAT, o: [0.5, 0.7, z * 0.24] }, [0.12, 0.13, 0.12], pink, plain ? 4 : 6, 0, plain ? 2 : 4)
  }
  tube(s, along([[-0.3, 0.2, 0], [-0.75, 0.2, 0.06], [-1.02, 0.5, 0.1], [-0.92, 0.86, 0.05]], (u) => 0.06 - u * 0.03, [0, 0, 1]), { c: pink, segs: plain ? 3 : 5, caps: false })
}
function head(s: Sink, plain = false): void {
  puff(s, { ...FLAT, o: [0.05, 0.36, 0] }, [0.46, 0.4, 0.42], fur, plain ? 6 : 9, 0, plain ? 4 : 5)
  puff(s, { ...FLAT, o: [0.02, 0.55, 0] }, [0.5, 0.36, 0.47], HELMET, plain ? 6 : 9, STUFF.gloss, plain ? 3 : 4)
  for (const z of sides) {
    puff(s, { ...FLAT, o: [-0.08, 0.6, z * 0.5] }, [0.1, 0.27, 0.25], fur, plain ? 5 : 7, 0, 3)
    const [x, y] = [0.42, 0.34], n: V3 = [0.86, 0.1, 0.5 * z]
    const p = (k: number, r: number, off: number): V3 => atIn(FLAT, [x - Math.sin(k) * r * 0.5 * z * z + off, y + Math.cos(k) * r, z * 0.2 + Math.sin(k) * r * 0.86 * z])
    for (const [r, off, c] of [[plain ? 0.15 : 0.12, 0.05, white], [plain ? 0.08 : 0.06, 0.075, ink]] as const) for (let k = 1; k < 6; k++) {
      const [a, b, d] = [p(0, r, off), p((k / 7) * Math.PI * 2, r, off), p(((k + 1) / 7) * Math.PI * 2, r, off)]
      tri(s, a, z > 0 ? d : b, z > 0 ? b : d, n, c, STUFF.flat)
    }
  }
  puff(s, { ...FLAT, o: [0.46, 0.2, 0] }, [0.25, 0.16, 0.19], BELLY, plain ? 5 : 7, 0, 3)
  puff(s, { ...FLAT, o: [0.7, 0.26, 0] }, [0.08, 0.07, 0.08], ink, 5, STUFF.gloss, 3)
}
export const BODIES: Prop = { id: 'coast-mouse', seen: 620, draw: (s) => body(s), far: (s) => body(s, true) }
export const FACES: Prop = { id: 'coast-mouse-head', seen: 620, draw: (s) => head(s), far: (s) => head(s, true) }
