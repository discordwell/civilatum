import { add, along, atIn, dice, hex, tube, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe } from '../../../roll/props/kit'
import { STUFF, type Actor, type Site } from '../../types'
import { at } from './bake'
import type { House } from './fronts'
import { leanOf, leant, TOWN, type TownMe } from './rise'

// A chain of lights from somebody's tree, hung over the street from house to house. Its ends go up and down with the houses, and when the
// last of them stands the lights come on, one after the other. One of them has a bad contact.

const wire = hex(0x2f5a3c), socket = hex(0x24462f)
const AMBER: RGB = [2.3, 1.45, 0.55], PAINTS: readonly RGB[] = [AMBER, [2.2, 0.55, 0.3], AMBER, [0.5, 1.6, 1.3], AMBER, [2.3, 1.7, 0.5]]
/** (Over EVERYTHING MUST GO WEST it is nearly straight: it had hung before the last word.) From a point of one house, in its frame, to a point of the next; how far it hangs through, and how many lights there are on it. */
type End = readonly [house: House | 'hats' | 'pianos', y: number, z: number]
const CHAINS: readonly (readonly [from: End, to: End, sag: number, n: number])[] = [
  [['bank', 7.2, -3.8], ['saloon', 7.7, 3.9], 1.5, 8], [['saloon', 9.3, 0], ['undertaker', 9.1, 2.4], 2.1, 13], [['undertaker', 7.8, -4], ['hotel', 9.3, -3.9], 1.9, 13], [['undertaker', 7.8, -4.1], ['hats', 7.9, 0], 0.9, 6], [['hats', 8.2, 0], ['pianos', 8.2, 0], 0.12, 7], [['pianos', 7.9, 0], ['hotel', 9.3, -4], 0.9, 6],
]

export function fairyLights(site: Site, houses: Readonly<Record<House | 'hats' | 'pianos', Frame>>): void {
  const mid = houses.undertaker.o
  const actor: Actor<0> = {
    id: 'trail.lights', at: mid, wakes: 40, seen: 170,
    begin: () => 0,
    step() {},
    draw(_me, sink, s, shot) {
      const town = s.cast[TOWN] as TownMe | undefined, t = s.tick / 60
      const end = ([id, y, z]: End): V3 => id === 'hats' || id === 'pianos' ? atIn(houses[id], [4.4, y, z]) : atIn(leant(houses[id], leanOf(s, id)), [0.35, y, z])
      const last = town?.leaves.hotel, since = town?.up && last && last.b < 0.05 ? s.tick - last.struck - 12 : -1
      const near = Math.hypot(mid[0] - shot.at[0], mid[2] - shot.at[2]) < 75
      let k = 0
      for (const [from, to, sag, n] of CHAINS) {
        const [a, b] = [end(from), end(to)], long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
        // The nearer its ends, the lower it hangs; and it lies on the ground, not in it.
        const deep = sag + Math.max(0, 8 - long) * 0.2, low = Math.min(houses.bank.o[1], houses.undertaker.o[1]) + 0.12
        const P = (u: number): V3 => {
          const swing = Math.sin(t * 1.3 + k + u * 2) * 0.13 * Math.sin(u * Math.PI)
          const y = a[1] + (b[1] - a[1]) * u - deep * 4 * u * (1 - u)
          return [a[0] + (b[0] - a[0]) * u + swing, Math.max(low, y), a[2] + (b[2] - a[2]) * u + swing * 0.6]
        }
        const m = near ? 10 : 5
        tube(sink, along(Array.from({ length: m + 1 }, (_, i) => P(i / m)), () => 0.03, [0, 1, 0]), { c: wire, segs: 3 })
        for (let i = 0; i < n; i++, k++) {
          const o = P((i + 0.7) / (n + 0.4)), bad = k === 9
          const on = since > k * 1.6 && !(bad && dice(Math.floor(s.tick / 5)) > 0.45)
          bulb(sink, at({ o, x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0, 0, 0], k, Math.sin(t * 1.7 + k) * 0.12), on ? PAINTS[k % PAINTS.length]! : hex(0x8c7a62), on, near)
        }
      }
    },
  }
  site.actor(actor)
}
/** Two and a half centimetres long, as they are: 0.4 of ours. */
function bulb(s: Sink, f: Frame, c: RGB, on: boolean, near: boolean): void {
  const n = near ? 5 : 3
  if (near) lathe(s, at(f, [0, -0.13, 0]), [[0, 0.07], [0.14, 0.055]], socket, 4, 0, 'none')
  lathe(s, { ...f, o: add(f.o, [0, -0.44, 0]) }, [[0, 0.02], [0.14, 0.095], [0.31, 0.06]], c, n, on ? STUFF.glow : STUFF.gloss, 'none')
}
