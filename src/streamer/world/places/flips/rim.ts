import { add, dice, mix3, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { STUFF, type Site } from '../../types'
import { rimLine } from './lot'
import { F, RIM } from './plan'
import { C, patch } from './shapes'
import { ADS, advert } from './sponsors'

// The rim goes all the way round, so it has been let by the metre; and everybody who has ever driven here has been up it.

/** On its slope, `a` radians up from where it begins: x to the right of whoever looks out over it, y up the slope, z to him. */
const slope = ({ x, z, n }: ReturnType<typeof rimLine>[number], a: number, out = 0): Frame => {
  const [c, s] = [Math.cos(a), Math.sin(a)], up: V3 = [-n[0] * s, c, -n[1] * s]
  return { o: add([x + n[0] * RIM.r * s, F + RIM.r * (1 - c), z + n[1] * RIM.r * s], up, out), x: [-n[1], 0, n[0]], y: [n[0] * c, s, n[1] * c], z: up }
}
const LET: readonly (readonly [x: number, z: number, ad: keyof typeof ADS])[] = [
  [170, -206, 'glue'], [184, -206, 'crumbs'], [199, -206, 'milk'], [214, -206, 'knees'], [232, -205, 'ouch'], [246, -196, 'tape'], [253, -184, 'dave'], [254, -169, 'socks'], [254, -137, 'gravity'], [253, -121, 'soup'], [246, -108, 'yours'], [231, -99, 'glue'],
  [216, -98, 'milk'], [196, -98, 'knees'], [176, -98, 'socks'],
]
const HOT: RGB = [0.13, 0.1, 0.2]

export function setRim(site: Site): void {
  const line = rimLine(), near = (x: number, z: number) => line.reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a))
  // In three parts, so that nobody pays for what is behind him.
  for (const k of [0, 1, 2]) site.draw((s) => {
    for (const [i, [x, z, ad]] of LET.entries()) if (Math.floor(i / 5) === k) advert(s, slope(near(x, z), 0.66), 0, 0, 0.05 * (dice(i * 7) - 0.5), ADS[ad], i + 2, 0.13)
  }, { seen: 150, flat: true })
  // Up, round, and down again: the nearer to the lip the thinner.
  site.draw((s) => {
    for (let i = 0; i < 26; i++) {
      const at = line[Math.floor(dice(i * 13 + 4) * line.length)]!, wide = 2.4 + 5 * dice(i * 5), high = 0.55 + 0.42 * dice(i * 3), skew = (dice(i * 11) - 0.5) * 2.4, n = 18
      for (const side of [-0.16, 0.16]) for (let j = 0; j < n; j++) {
        if ((j * 5 + i) % 9 === 0) continue
        const p = (q: number): Frame => { const u = q / n, f = slope(at, Math.max(0.02, high * 4 * u * (1 - u)), 0.02); return { ...f, o: add(f.o, f.x, (u - 0.5) * wide + skew * u * u + side) } }
        const [a, b] = [p(j), p(j + 1)], w = 0.05 + 0.03 * Math.sin(j + i), c = mix3(HOT, C.blue, clamp(0.25 + 0.5 * Math.abs(j / n - 0.5) * 2))
        patch(s, [add(a.o, a.x, -w), add(a.o, a.x, w), add(b.o, b.x, w), add(b.o, b.x, -w)], [a.z, a.z, b.z, b.z], c, STUFF.rubber)
      }
    }
  }, { seen: 120, flat: true })
}
