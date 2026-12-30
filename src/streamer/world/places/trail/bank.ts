import { box, hex, type Frame } from '../../../deadwatch/ending/mesh'
import { oak, sides } from '../../../roll/props/kit'
import { say } from '../../ride'
import { STUFF, type Actor, type Site } from '../../types'
import { at, into } from './bake'
import { DOOR } from './fronts'
import { leanOf, leant } from './rise'

// The bank's door is a black hole with a blinking cursor in it. Whoever rolls in is in 1985, and so is everything else, until he
// rolls out through that door again. Behind it is a yard that leads down to the river, so that one can take it a long way.

interface BankMe { x: number; on: boolean }
const black = hex(0x0b0710), green = hex(0x9dffb0)

export function bankDoor(site: Site, f: Frame): void {
  const actor: Actor<BankMe> = {
    id: 'trail.bank', at: f.o, wakes: 110, seen: 300,
    begin: () => ({ x: 9, on: false }),
    step(me, s) {
      const [x, y, z] = into(f, s.ride.at)
      const through = Math.abs(z) < DOOR.wide && y > -1 && y < DOOR.high && !s.fall && !leanOf(s, 'bank')
      const was = me.x
      me.x = x
      if (!through || Math.abs(x - was) > 1.5 || (was > 0) === (x > 0)) return
      // Into the yard it is 1985, and out into the street it is not.
      me.on = x < 0
      s.style = me.on ? '1985' : null
      say(s, 'disk', 4, s.ride.at, me.on ? 1 : 0, 'trail.bank')
    },
    draw(_me, sink, s, shot) {
      // He has gone through and the eye has not, yet: it looks after him.
      const [his, its] = [into(f, s.ride.at), into(f, shot.at)]
      if (his[0] * its[0] < 0 && Math.abs(his[2]) < 7 && Math.abs(its[0]) < 14) return
      const g = leant(f, leanOf(s, 'bank')), o = at(g, [-0.05, DOOR.high / 2, 0])
      box(sink, o, [0.02, DOOR.high / 2, DOOR.wide], black, STUFF.flat)
      // On, off, on.
      if (s.tick % 64 < 36) for (const x of sides) box(sink, at(g, [-0.05 + x * 0.06, 1.62, x * 0.62]), [0.02, 0.1, 0.42], green, STUFF.glow)
    },
  }
  site.actor(actor)
  // The yard: two fences down to the water.
  site.draw((s) => {
    for (const side of sides) for (let i = 0; i < 9; i++) {
      const p = at(f, [-1.2 - i * 1.2, 0, side * (5.6 + (i % 2) * 0.05)]).o
      const g = { ...f, o: [p[0], (site.land(p[0], p[2]) || 0) + 0.7, p[2]] as const }
      box(s, at(g, [0, 0, 0], 0, 0, ((i * 7) % 5 - 2) * 0.03), [0.5, 0.95, 0.07], oak, STUFF.wood)
    }
    for (const side of sides) box(s, at(f, [-0.3, 1, side * 4.8]), [0.12, 1.5, 0.75], oak, STUFF.wood)
  }, { solid: true, floor: 'wood', seen: 260 })
}
