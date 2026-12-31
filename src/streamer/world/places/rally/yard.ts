import { dice, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { roadside } from '../../../roll/props/road'
import { block, Distant, lathe, red, tyreBlack, white } from '../../../roll/props/kit'
import { INK, sign, write } from '../../signs'
import { STUFF, type LooseKind, type Prop, type Site } from '../../types'
import { stackOfCones } from './gate'
import { CARPARK } from './land'
import { GAP, KICKER, trackAt } from './line'

// What stands about: the car park, where every car is a cone; the paddock with its heap of tyres; the podium; and the bridge,
// which is two cones.

/** A cone with a word on its lower white stripe, `size` times as large as one. */
export function wordCone(id: string, word: string, size: number, back = 120): LooseKind {
  const half = 0.69 * size
  return {
    id: `rally.${id}`, shape: 'post', half: [0.46 * size, half, 0.46 * size], mass: Math.min(3, 0.09 * size ** 2), bounce: 0.35, noise: 'cone', back,
    draw(s) {
      roadside(s, turned([0, -half, 0], 0), size)
      for (const a of [0, Math.PI]) band(s, word, size, -half, a)
    },
  }
}
/** Written round it on a strip of tape. */
function band(s: Sink, word: string, size: number, low: number, a: number): void {
  const [y, r, lean] = [low + 0.64 * size, 0.325 * size, 0.27]
  const n = word.length, one = Math.min(0.42, 1.6 / Math.max(3, n))
  for (const [i, c] of [...word].entries()) {
    const b = a + (i - (n - 1) / 2) * one
    const [x, z] = [Math.cos(b), -Math.sin(b)]
    write(s, { o: [x * r, y, z * r], x: [z, 0, -x], y: [-x * Math.sin(lean), Math.cos(lean), -z * Math.sin(lean)], z: [x * Math.cos(lean), Math.sin(lean), z * Math.cos(lean)] },
      c, { high: Math.min(0.17, 0.2 * one / 0.42) * size, seed: i + a, wobble: 1.2, colour: INK })
  }
}

const CAR = wordCone('car', 'CAR', 1.7), VAN = wordCone('van', 'VAN', 2.4), BUS = wordCone('bus', 'BUS', 3.3)
const BRIDGE = wordCone('bridge', 'BRIDGE', 1.9)

const podium: Prop = {
  id: 'rally.podium', solid: true, floor: 'wood',
  draw(s) {
    for (const [z, high, c, n] of [[0, 1.5, white, '1'], [-2.7, 1, white, '2'], [2.7, 0.6, white, '3']] as const) {
      block(s, turned([0, high / 2, z], 0), [2, high / 2, 1.33], c, 0.07, STUFF.wood)
      write(s, { o: [2.02, high * 0.5, z], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }, n, { high: high * 0.6, seed: z + 4, colour: red })
    }
  },
}
const tent: Prop = {
  id: 'rally.tent', solid: true, floor: 'cloth', seen: 400,
  draw(s) {
    // So high that he fits under it with his hats, and on the roof of the car too: there he had rolled round and round with his head through the canvas, and W never got him out (2026-12-31).
    const [x, z, h, top] = [4.6, 3.6, 5.5, 8]
    for (const a of [-1, 1]) for (const b of [-1, 1]) block(s, turned([a * x, h / 2, b * z], 0), [0.1, h / 2, 0.1], white, 0.02, STUFF.metal)
    const p = (a: number, b: number): V3 => [a * x * 1.08, h, b * z * 1.1]
    const o: V3 = [0, top, 0]
    for (const [i, [a, b]] of ([[p(-1, 1), p(1, 1)], [p(1, 1), p(1, -1)], [p(1, -1), p(-1, -1)], [p(-1, -1), p(-1, 1)]] as [V3, V3][]).entries()) for (let k = 0; k < 4; k++) {
      const q = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, h, a[2] + (b[2] - a[2]) * u]
      const n: V3 = [[0, 0.8, 0.6], [0.6, 0.8, 0], [0, 0.8, -0.6], [-0.6, 0.8, 0]][i] as unknown as V3
      s.quad(q(k / 4), q((k + 1) / 4), o, o, n, (k + i) % 2 ? white : [0.14, 0.45, 0.87], STUFF.cloth)
      const d = (v: V3): V3 => [v[0], v[1] - 0.5, v[2]]
      s.quad(q(k / 4), q((k + 1) / 4), d(q((k + 1) / 4)), d(q(k / 4)), [n[0], 0, n[2]], (k + i) % 2 ? white : [0.14, 0.45, 0.87], STUFF.cloth)
    }
  },
}
/** What the cannon of the stunt lot aims at: soft, and ten metres wide. */
const heapOfTyres: Prop = {
  id: 'rally.tyreheap', plain: 17, floor: 'rubber', seen: 420,
  solid: (s) => lathe(s, turned([0, 0, 0], 0), [[0, 5.2], [0.75, 4.9], [1.5, 3.6], [2.1, 1.9], [2.3, 0.3]], white, 12, 0, 'top'),
  draw(s) {
    const tyre = (x: number, y: number, z: number, a: number, b: number, i: number) =>
      lathe(s, turned([x, y, z], a, b, b * 0.6),
        [[-0.3, 1.2], [-0.12, 1.32], [0.18, 1.32], [0.36, 1.12, i % 3 ? undefined : white],
          [0.36, 0.72], [-0.3, 0.72]], i % 2 ? [0.2, 0.21, 0.3] : tyreBlack, s instanceof Distant ? 11 : 32, STUFF.rubber, 'loop')
    let i = 0
    for (const [r, y, n] of [[4.2, 0.3, 11], [3.6, 0.95, 9], [2.2, 1.35, 7], [1.1, 1.85, 4], [0, 2.1, 1]]) for (let k = 0; k < n; k++, i++) {
      const a = (k / n) * 6.283 + y * 3
      tyre(Math.cos(a) * r, y, Math.sin(a) * r, i * 1.9, 0.16 * Math.sin(i * 2.3), i)
    }
  },
}

export function buildYard(site: Site, race: boolean): void {
  const put = (p: Prop, s: number, side: number, turn: number) => {
    const t = trackAt(s, side)
    site.put(p, t.at[0], t.at[2], { yaw: t.yaw + turn })
  }
  put(podium, -8, -14.5, -Math.PI / 2)
  // In the infield behind the bend, where the cannon can find it.
  site.put(heapOfTyres, LAND[0], LAND[1])
  site.spot('land', LAND[0], LAND[1], 1.6)
  site.put(tent, 176, 153, { yaw: 0.4 })
  site.draw((s) => {
    const y = site.land(185, 146)
    stackOfCones(s, turned([185, y, 146], 0.4), 1.3, 4.6)
    stackOfCones(s, turned([187, y, 148.4], 1.4), 1.3, 3.4)
    stackOfCones(s, turned([183.6, y, 149], 2), 1.3, 2.7)
  }, { solid: true, floor: 'rubber', seen: 260 })

  // The bays, and a cone in each.
  const { x, z, y } = CARPARK
  site.draw((s) => {
    for (const side of [-1, 1]) for (let i = 0; i <= 7; i++) flat(s, x + side * 11.5, z - 17.5 + i * 5, 4, 0.12, y + 0.06)
  }, { seen: 260 })
  if (!race) {
    for (const side of [-1, 1]) for (let i = 0; i < 7; i++) {
      // The slide comes down here, and the way in goes through there.
      if ((side < 0 && i === 3) || (side > 0 && (i === 5 || i === 6))) continue
      const kind = side > 0 && i === 1 ? BUS : i === 4 || (side > 0 && i === 3) ? VAN : CAR
      site.loose(kind, x + side * 11.6, z - 15 + i * 5, { yaw: side > 0 ? Math.PI : 0 })
    }
    // Whose each is, and what they have lost there.
    site.draw((s) => {
      const OIL: RGB = [0.13, 0.13, 0.2], PAINT: RGB = [0.86, 0.84, 0.78]
      for (const [side, i, text] of [[-1, 0, 'duck'], [-1, 1, 'duck'], [-1, 2, 'duck'], [-1, 4, 'van'], [-1, 5, 'guest'], [-1, 6, 'mouse'], [1, 0, 'duck'], [1, 2, 'cone'], [1, 3, 'van'], [1, 4, 'nobody']] as const)
        write(s, { o: [x + side * 6.4, y + 0.075, z - 15 + i * 5], x: [0, 0, side], y: [side, 0, 0], z: [0, 1, 0] }, text, { high: 0.95, colour: PAINT, seed: i + side, wobble: 0.7, fat: 0.5 })
      write(s, { o: [x, y + 0.075, z + 9], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }, 'FULL', { high: 2.6, colour: PAINT, seed: 3, wobble: 0.6, fat: 0.6 })
      for (let i = 0; i < 26; i++) {
        const [a, b] = [x - 14 + dice(i) * 28, z - 17 + dice(i + 40) * 34], r = 0.25 + dice(i + 80) * 0.8, n = 11
        s.room(n * 3)
        for (let k = 0; k < n; k++) for (const [t, m] of [[0, 0], [k + 1, 1], [k, 1]] as const) {
          const q = (t / n) * 6.2832, far = m * r * (0.8 + 0.25 * dice(i * 7 + (t % n)))
          s.corner(a + Math.cos(q) * far, y + 0.03, b + Math.sin(q) * far * 0.8, 0, 1, 0, OIL, i % 3 ? STUFF.matt : STUFF.gloss)
        }
      }
      // Somebody has turned round here, and round.
      for (const [r, a0, a1] of [[5.2, 0.3, 5.1], [6.3, 0.4, 5.3]] as const) for (let k = 0; k < 26; k++) {
        const at = (u: number, w: number): V3 => { const q = a0 + (a1 - a0) * u, m = r * (1 - 0.13 * u) + w; return [x + Math.cos(q) * m, y + 0.034, z - 4 + Math.sin(q) * m] }
        s.quad(at(k / 26, -0.11), at((k + 1) / 26, -0.11), at((k + 1) / 26, 0.11), at(k / 26, 0.11), [0, 1, 0], [0.17, 0.18, 0.26], STUFF.matt)
      }
    }, { seen: 130, flat: true })
    sign(site, 'BUS', 'yellow', x + 5.5, z - 18.5, { yaw: -Math.PI / 2, under: 'no' })
  }
  // The bridge.
  for (const s of [GAP.from - 1.2, GAP.to + 1.3]) for (const side of [-1, 1]) {
    const t = trackAt(s, side * (s < GAP.to ? KICKER.half + 1.45 : 6.9))
    const deck = trackAt(s).at[1]
    site.loose(BRIDGE, t.at[0], t.at[2], { y: deck + 0.69 * 1.9 + 0.05, abs: true, yaw: t.yaw + Math.PI })
  }
}
export const LAND = [178, 166] as const
function flat(s: Sink, x: number, z: number, rx: number, rz: number, y: number): void {
  s.quad([x - rx, y, z - rz], [x + rx, y, z - rz], [x + rx, y, z + rz], [x - rx, y, z + rz], [0, 1, 0], white, STUFF.matt)
}
