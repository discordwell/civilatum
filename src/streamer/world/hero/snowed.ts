import { add, ball, dice, tube, turned, unit, type Frame, type Ring, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { ALP } from '../alp/stuff'
import { smoke } from '../isle/pocket/smoke'

// Snow that sticks to his cheese (Wheel.snow; the rule is alp/places/rocks/roll.ts): it lies round the rind in layers, as when children roll a snowman, and from the side one still sees the cheese in the middle of it.

const WHITE: V3 = [0.82, 0.85, 0.89], LAYER: V3 = [0.66, 0.73, 0.82]
/** `hub` turns with the wheel, its z is the axle; `rind`: how large the cheese in it is; `thick`: metres of snow on it. */
export function snowed(m: Sink, hub: Frame, rind: number, thick: number): void {
  const wide = 0.5 + 0.2 * Math.min(1, thick * 1.6), R = rind + thick, rings: Ring[] = []
  const at = (z: number, r: number, c = WHITE): void => void rings.push({ o: add(hub.o, hub.z, z), x: hub.x, z: hub.y, rx: r, rz: r, c })
  const layers = Math.max(1, Math.round(thick / 0.3))
  // Up one side, layer on layer, over the top and down the other.
  const side = (k: 1 | -1, outward: boolean): void => {
    const steps = Array.from({ length: layers + 1 }, (_, i) => i / layers)
    for (const u of outward ? steps : steps.reverse()) {
      const r = rind * 0.93 + (R * 0.97 - rind * 0.93) * u, z = k * (0.5 + (wide - 0.5) * Math.min(1, u * 1.5))
      if (outward) { at(z, r, LAYER); if (u < 1) at(z + k * 0.05, r + 0.05) } else { if (u < 1) at(z + k * 0.05, r + 0.05, LAYER); at(z, r) }
    }
  }
  side(-1, true)
  at(-wide * 0.82, R * 1.005)
  at(0, R * 1.012)
  at(wide * 0.82, R * 1.005)
  side(1, false)
  tube(m, rings, { c: WHITE, stuff: ALP.snow, segs: 64, caps: false, wave: (a, i) => 0.034 * Math.sin(a * 3 + i * 0.5) + 0.026 * Math.sin(a * 7 - i * 1.3) + 0.014 * Math.sin(a * 11 + i * 2.3) })
}
/** What is left of it when it has met a stone: pieces that keep the round they had, lumps, and a cloud. */
export function bursts(sink: Sink, at: V3, thick: number, t: number, seed: number): void {
  if (t < 0 || t > 2.55) return
  for (let i = 0; i < 22; i++) {
    const a = i * 0.2856 + dice(seed + i) * 0.3, up = 2.5 + 4.5 * dice(seed + i * 3), out = 1.6 + 3.8 * dice(seed + i * 5), R = 1 + thick, y = at[1] + Math.sin(a) * R * 0.8 + up * t - 7.2 * t * t, floor = at[1] - R + 0.1
    if (t > 1.9 && i % 3) continue
    const o: V3 = [at[0] + Math.cos(a * 2.3) * out * Math.min(t, 1.1) + Math.cos(a) * R * 0.5, Math.max(floor, y), at[2] + Math.sin(a * 2.3) * out * Math.min(t, 1.1)], k = (0.16 + 0.3 * dice(seed + i * 7)) * Math.min(1, 0.55 + thick) * (t > 1.9 ? (2.6 - t) / 0.7 : 1), n = Math.min(t, 0.9)
    ball(sink, turned(o, a + n * 5 * dice(i), n * 6 * dice(i + 4), n * 4), [k * 1.35, k * 0.7, k], WHITE, ALP.snow, 9)
  }
  // A breath of powder that one sees through, low and gone in a second: sixteen thick clouds had been a ball of pink cotton over a fifth of the picture (an art director, 2027-01-01).
  if (t < 0.9) for (let i = 0; i < 22; i++) { const d = unit([Math.cos(i * 2.4), 0.1 + 0.5 * dice(i), Math.sin(i * 2.4)]), fast = 1.2 + 2.6 * dice(seed + i * 9); smoke(add(add(at, d, 0.8 + fast * Math.sqrt(t)), [0, 1, 0], -1.1 * t * t), (0.2 + 0.62 * t) * (0.55 + 0.6 * thick) * (0.7 + 0.6 * dice(i + 4)), [0.93, 0.96, 1], 0.26 * (1 - t / 0.9) ** 1.2, i + seed) }
}
