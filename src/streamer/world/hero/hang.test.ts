import { expect, it } from 'vitest'
import { len, Sink, sub } from '../../deadwatch/ending/mesh'
import { lens } from '../land/lens'
import { HANG } from '../ride/hang'
import { cheeseOf, framesOf } from './bones'
import { example, world } from './demo'
import { relative } from './frame'
import { hero } from './index'

it('on the alp he hangs from his cheese by a paw that is on it, until the last finger goes, and the other arm is not on the same side of him', () => {
  // Both paws had been pushed away from the rim, out of his own head, and pointed past it side by side: the picture the game offers as a clip (two art directors, 2027-01-01).
  for (const side of [1, -1]) for (let ticks = 16; ticks < HANG.holds + HANG.finger * (HANG.fingers - 0.7); ticks += 3) {
    const s = { ...example('Trot', 1, 0, 0), map: 'alp', held: 'hang' }, since = s.tick - ticks, edge = [0, 20, 0] as const
    s.hang = { tick: since - HANG.over, phase: 'hangs', since, edge, out: [0, side], deep: 12, in: 1.1, yaw: 0, v: 5, seen: [3.3, 19.7, 1.9 * side], from: { him: [0, 22, 0], thing: [0, 21, 0], q: [0, 0, 0, 1] } }
    const sink = new Sink(), shot = lens({ at: s.hang.seen, aim: [0, 19, 1.5 * side], up: [0, 1, 0], wide: 0.8 }, 1600, 900)
    hero(sink, s, world, shot)
    const f = framesOf(sink)!, cheese = cheeseOf(sink)!, rim = (paw: number): number => { const [x, y, z] = relative(cheese, f[paw]!.o); return Math.hypot(Math.hypot(x, y) - 1, Math.max(0, Math.abs(z) - 0.47)) }
    const holds = Math.min(rim(5), rim(6))
    expect(holds, `${ticks} ticks after he has caught himself`).toBeLessThan(0.1)
    // As far apart as one sees them: seen from the eye, either paw on its own side of his chest.
    const [a, b] = [5, 6].map((paw) => shot.see(f[paw]!.o)!.x - shot.see(f[4]!.o)!.x)
    expect(a! * b!, `both arms on one side of him, after ${ticks} ticks`).toBeLessThan(0)
    expect(len(sub(f[5]!.o, f[6]!.o)) / len(f[4]!.x)).toBeGreaterThan(1)
  }
})
