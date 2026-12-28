import { along as rings, atIn, ball, box, hex, tube, turned, type Frame, type Sink } from '../deadwatch/ending/mesh'
import { along } from './fall'
import { clamp, ease, TAU } from './math'
import { spotAt } from './model'
import { at, peg } from './toys'
import type { Catcher, Fall, State } from './types'

// The silly thing that throws him back up in a slip: it pops up below the way where he comes down, takes the blow, gives,
// and is gone again. Boxes for now.

const draw: Partial<Record<Catcher, (m: Sink, f: Frame, punch: number) => void>> = {
  ox(m, f) {
    box(m, at(f, [0, -1.6, 0]), [1.5, 0.85, 0.8], hex(0x8a5a3c))
    box(m, at(f, [1.6, -0.75, 0], 0, 0, 0.2), [0.55, 0.5, 0.5], hex(0x9c6a48))
    for (const z of [-1, 1]) box(m, at(f, [1.7, -0.1, z * 0.7], z * 0.3, 0, 0.5), [0.6, 0.09, 0.09], hex(0xfff1c9))
  },
  tyres(m, f, punch) {
    for (let i = 0; i < 4; i++) {
      peg(m, at(f, [(i % 2) * 0.1, -0.5 - i * 0.55 + punch * 0.1 * i, 0]), 1.15, 0.45, 0x20243a, 16)
      peg(m, at(f, [(i % 2) * 0.1, -0.05 - i * 0.55 + punch * 0.1 * i, 0]), 0.6, 0.02, 0x435776)
    }
  },
  spring(m, f, punch) {
    const coil = []
    for (let i = 0; i <= 44; i++) {
      const a = i * TAU / 11
      coil.push(atIn(f, [Math.cos(a) * 0.62, -0.48 - i * (0.06 - 0.02 * punch), Math.sin(a) * 0.62]))
    }
    tube(m, rings(coil, () => 0.098, [0, 1, 0]), { c: hex(0x7f8fac), segs: 7 })
    peg(m, at(f, [0, -0.59, 0]), 1.289, 0.31, 0xffba1a, 24)
    peg(m, at(f, [0, -0.34, 0]), 1.34, 0.31, 0xef3449, 24)
    ball(m, f, [1.34, 0.32 - 0.21 * punch, 1.34], hex(0xff3546), 1, 20, 0, 0.5)
  },
  mattress(m, f, punch) {
    box(m, at(f, [0, -0.35 - punch * 0.2, 0], 0.2), [2, 0.34 - punch * 0.14, 1.2], hex(0xe9e2d0))
    for (const x of [-1.2, -0.4, 0.4, 1.2]) box(m, at(f, [x * 1.02, -0.34 - punch * 0.2, 0], 0.2), [0.12, 0.36 - punch * 0.14, 1.22], hex(0x3772cf))
  },
  umbrella(m, f, punch) {
    ball(m, at(f, [0, -1.2 - punch * 0.3, 0]), [1.9, 1.2, 1.9], hex(0x3a4fb4), 0, 12, 0, 0.5)
    box(m, at(f, [0, -2.6, 0]), [0.07, 1.6, 0.07], hex(0x4a3140))
  },
  grandma(m, f, punch) {
    box(m, at(f, [0, -1.9, 0]), [0.62, 0.9, 0.5], hex(0x8f6cc7))
    box(m, at(f, [0, -0.62, 0]), [0.36, 0.38, 0.36], hex(0xffd2ab))
    box(m, at(f, [0, -0.2, 0]), [0.42, 0.16, 0.42], hex(0xe6e6ee))
    for (const x of [-1, 1]) box(m, at(f, [x * 0.75, -0.6 + punch * 0.5, 0.1], 0, 0, x * -0.35), [0.13, 0.75, 0.13], hex(0x8f6cc7))
  },
}

export function catcher(m: Sink, s: State, f: Fall) {
  const make = draw[f.by]
  if (!make) return
  const p = along(f.mouse, f.hit)
  const pop = ease((f.time - f.hang * 0.5) / 0.3) - ease((f.time - f.hit - 0.35) / 0.3)
  if (pop <= 0) return
  const punch = clamp(1 - Math.abs(f.time - f.hit) / 0.12)
  make(m, turned(spotAt([p.turn, p.out, p.up - 3.4 * (1 - pop) - punch * 0.3]), p.turn - 0.2), punch)
}
