import { box, hex, Sink, stamp, WORLD } from '../../deadwatch/ending/mesh'
import { stand } from '../model'
import { at, wagon } from '../toys'
import { plainFlank, plainWay, type Part } from './draw'

const cart = new Sink()
wagon(cart, WORLD)

/** Boards, the river, and the covered wagon stuck in it. */
export const trail: Part = {
  id: 'trail',
  way: plainWay([0xffbf67, 0xf7ad5b], 0x9a4828, 0xd06c3d, 0x9a4828),
  flank: plainFlank([0xd98a4e, 0xb96f3c, 0xe8b274, 0x8fae5d, 0xa35b34]),
  set(m, c) {
    for (let i = 0; i < 5; i++) {
      const f = stand(c, 53.5 + i * 3.6, 0, -1.2)
      box(m, { ...f, o: [f.o[0], -0.75, f.o[2]] }, [2, 0.5, 4.6], hex(0x0cc9ec), 4)
    }
  },
  things: {
    // The canvas gives where he hits it, and swings back up past its place.
    canvas: { draw(m, f, t, l, s) {
      const age = (s.tick - l.hit) / 60
      const sag = age < 1.2 ? Math.cos(age * 16) * Math.exp(-age * 5) * 0.9 : 0
      stamp(m, cart, at(f, [0, -5.47 - sag * 0.45, 0]), [t.long / 6, 1.2 - sag * 0.08, 1.2])
    } },
    ox: { draw(m, f, t, l, s) {
      const chew = Math.sin(s.tick / 9) * 0.04
      const b = at(f, [0, -2.9, 0])
      box(m, b, [1.3, 0.75, 0.7], hex(0x8a5a3c))
      box(m, at(b, [1.5, 0.55, 0]), [0.5, 0.42, 0.42], hex(0x9c6a48))
      box(m, at(b, [1.9, 0.32 + chew, 0]), [0.28, 0.16, 0.3], hex(0xe8c39a))
      for (const z of [-1, 1]) box(m, at(b, [1.55, 1.1, z * 0.62], z * 0.3, 0, 0.4), [0.5, 0.08, 0.08], hex(0xfff1c9))
    } },
  },
}
