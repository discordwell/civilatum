import { atIn, hex, turned, within, type Frame } from '../../../deadwatch/ending/mesh'
import { block, line, sides } from '../../../roll/props/kit'
import { duck, racer } from '../../cast'
import { lives } from '../../cast/craft/alive'
import { clamp } from '../../land/noise'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Site } from '../../types'

// Under the tent stands the blue car he has won all this in. It is up on matchboxes, and somebody lies under it who has been about to have it ready since then.

interface Bay { out: number; look: number; taps: number }
const RED = hex(0xd8362c), SAND = hex(0x7a4a34), CREAM = hex(0xffe6b8)
export function bay(site: Site, x: number, z: number, yaw: number): void {
  const f: Frame = turned([x, site.land(x, z), z], yaw)
  site.draw((s) => {
    // Matchboxes, two high, at each end.
    for (const a of sides) for (const b of sides) for (let i = 0; i < 2; i++) {
      const g = within(f, turned([a * 1.75, 0.17 + i * 0.33, b * 0.95], a * 0.1 + i * 0.35 * b))
      block(s, g, [0.42, 0.155, 0.27], i ? CREAM : RED, 0.02, STUFF.card)
      for (const k of sides) block(s, within(g, turned([0, 0, k * 0.272], 0)), [0.4, 0.1, 0.006], SAND, 0.002, STUFF.paper)
    }
  }, { solid: true, floor: 'card', seen: 200 })
  site.actor<Bay>({
    id: 'rally.bay', at: atIn(f, [0, 1, 0]), wakes: 80, seen: 130,
    begin: () => ({ out: 0, look: 0, taps: 0 }),
    step(me, s) {
      const d = Math.hypot(s.ride.at[0] - x, s.ride.at[2] - z), near = d < 17
      // He rolls out to see who it is, and in again.
      me.out += ((near ? 1 : 0) - me.out) * (near ? 0.07 : 0.03)
      if (!near && d < 60 && me.out < 0.1 && s.tick % 34 === 0 && s.tick % 340 < 170) say(s, 'clink', 1, atIn(f, [0, 0.5, 0]), 0.35)
    },
    body: () => [{ shape: 'box', f: within(f, turned([0, 1.6, 0], 0)), half: [2.6, 1, 1.4], floor: 'metal', bounce: 0.2 }],
    draw(me, sink, s, shot) {
      const far = Math.hypot(shot.at[0] - x, shot.at[2] - z), t = s.tick / 60
      racer(sink, within(f, turned([0, 0.64, 0], 0)), { far: far > 42 ? 1 : 0, fl: 0, fr: 0, bl: 0, br: 0 })
      if (far > 80) return
      // On a sticking plaster with four beads for wheels, on his back, his feet to us.
      const out = me.out * me.out * (3 - 2 * me.out), g = within(f, turned([0.35, 0.2, 1.5 + out * 1.7], -Math.PI / 2))
      block(sink, within(g, turned([-0.1, -0.06, 0], 0)), [1.05, 0.035, 0.5], hex(0xf0b98c), 0.02, STUFF.cloth)
      const works = (1 - out) * Math.max(0, Math.sin(t * 11)) * (s.tick % 340 < 170 ? 1 : 0)
      const lies = within(g, turned([-0.35 + works * 0.03, 0.62, 0], 0, 0, 1.18 - 0.5 * out))
      duck(sink, lies, { style: 0, flap: 0.3 * works, nod: -0.4 * out, live: lives(s, me, 60) })
      const hand = atIn(g, [-0.5, 1.15, 0.75])
      line(sink, turned([0, 0, 0], 0), hand, [hand[0], hand[1] + 0.55, hand[2] + 0.1 * works], 0.05, hex(0x9ab0c9), 6, STUFF.metal)
    },
  })
}
