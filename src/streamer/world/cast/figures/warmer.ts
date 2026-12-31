import type { Frame, Sink, V3 } from '../../../deadwatch/ending/mesh'
import { figure, show } from '../craft/figure'

// What Grandma has knitted all the way, out of the green wool: something for his tail. It lies along +x, and bends with whatever is in it, from joint to joint.

/** Its joints, and metres from one to the next, as his tail is drawn (hero/rig.ts): every second ring of the cord. */
const JOINTS = ['a', 'b', 'c', 'd', 'e', 'f'] as const, STEP = 0.234, LONG = STEP * (JOINTS.length - 1)
type Joint = typeof JOINTS[number]
const holds = ([x]: V3): readonly [Joint, Joint, number] => { const t = Math.max(0, Math.min(JOINTS.length - 1.001, x / STEP)), i = Math.floor(t); return [JOINTS[i]!, JOINTS[i + 1]!, t - i] }
const TUBE = 20
/** Wide enough for a tail nobody has measured: a turned-up edge, and then narrower and narrower. */
const radius = (u: number): number => (u < 0.12 ? 0.165 + 0.018 * Math.sin((u / 0.12) * Math.PI) : 0.15 - 0.045 * u)
export const WARMER = figure({
  id: 'warmer', cell: 0.05, reach: 0.9, bones: Object.fromEntries(JOINTS.map((k, i) => [k, [i * STEP, 0, 0]])) as unknown as Record<Joint, V3>, paints: { wool: 0x0a9b9a, cream: 0xfff3dc, red: 0xe8344a },
  skins: [
    // Three stripes, for she had some left.
    { stuff: 'knit', paint: ['wool', 'cream'], bone: 'a', hold: holds, gauge: 0.052, up: [1, 0, 0], patch: ([x]) => Math.min(...[0.42, 0.68, 0.94].map((m) => Math.abs(x - m * LONG) - 0.055)),
      lathe: { at: [0, 0, 0], axis: [1, 0, 0], sides: 18, rows: [[0.01, 0.08], ...Array.from({ length: TUBE + 1 }, (_, i) => [(i / TUBE) * LONG, radius(i / TUBE)] as const), [LONG + 0.03, 0.05]] } },
    { stuff: 'yarn', paint: 'red', bone: 'f', cell: 0.7, rough: (p) => 0.016 * Math.sin(p[0] * 62) * Math.sin(p[1] * 57) * Math.sin(p[2] * 60), lumps: [{ at: [LONG + 0.13, 0, 0], r: 0.17 }] },
  ],
})
/** `joints`: six frames, x the way it goes on. */
export const warmer = (s: Sink, joints: readonly Frame[]): void => show(s, WARMER, Object.fromEntries(JOINTS.map((k, i) => [k, joints[i]!])) as Record<Joint, Frame>)
export const WARMER_LONG = LONG, WARMER_JOINTS = JOINTS.length
