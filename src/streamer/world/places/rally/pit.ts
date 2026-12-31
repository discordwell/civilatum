import { atIn, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, rise } from '../../land/noise'
import { mouths } from '../../isle/mouth'
import { delight } from '../../ride/body'
import { towerHigh } from '../../ride/hats'
import { say } from '../../ride/moments'
import { newWheel } from '../../ride/state'
import type { Actor, Eye, Lens, Site, State } from '../../types'
import { CREW, drawCrew } from './crew'
import { garage } from './garage'
import { boxAt, inBox, waves } from './lane'
import { setLeftover } from './last/leftover'
import { footAt, T, type Pit } from './plan'
import { FINISH } from './gate'
import { trackAt, trackNear } from './line'
import { racersOf } from './racers'

// THE PIT STOP. Six rubber ducks who take racing very seriously. Whoever rolls into their box is stopped, hung up on a hook, given a new wheel (it is the same
// wheel, with the same piece missing), polished and watered, and thrown out again. They need 1.8 seconds, and are not content with it.

export const PIT = 'rally.pit'
export const pitOf = (s: State): Pit | undefined => s.cast[PIT] as Pit | undefined
/** They leave whoever has just been here alone for so many ticks. */
const AGAIN = 60 * 14
/** They have a hook for him and whoever sits on him, as long as all that is not higher than so many metres: then their ruler is in its way. (It had been for him alone, and since passengers come along by themselves
 * hardly anybody would have seen them again, 2026-12-31.) */
const TALLEST = 5
/** How fast he is out of it; and for so many ticks he rolls that much faster on what they have given him (ride/wheel.ts), and it melts. */
const OUT = 13, HOT = 60 * 30
/** Seconds until he stands in the box, 0 while he does, and null when he is not on his way there: for whoever wants to be seen behind it. */
export function showtime(s: State): number | null {
  const me = pitOf(s), r = s.ride
  if (!me || r.kind !== 'wheel' || s.fall) return null
  if (me.does === 'stop') return 0
  if (s.held || s.tick - me.left < AGAIN) return null
  // From the folder on: over the zebra it is 65 m.
  const [dx, dz] = [r.at[0] - DOOR.x, r.at[2] - DOOR.z], ahead = dx * DOOR.c + dz * DOOR.n, aside = dz * DOOR.c - dx * DOOR.n
  if (me.to != null && me.to > 0) return me.to / 7
  if (Math.abs(aside) < 9 && ahead > -16 && ahead < 26 && r.v * Math.cos(r.yaw - DOOR.yaw) > 2) return (67 - ahead) / 7.4
  return null
}
/** The folder's door, and the way in through it. */
const YAW = Math.atan2(82, -161) - Math.PI, DOOR = { x: 161, z: 82, yaw: YAW, c: Math.cos(YAW), n: -Math.sin(YAW) } as const

export function buildPit(site: Site): void {
  const box = boxAt(site)
  garage(site, box)
  const pit: Actor<Pit> = {
    id: PIT, at: atIn(box, [0, 2, 0]), wakes: 130, seen: 150, sudden: true,
    begin: () => ({ does: 'waits', since: 0, n: 0, left: -1e6, from: [0, 0, 0], yaw: 0, turn: 0, ready: 0, to: null, hurt: -1e6, who: 0 }),
    step(me, s, w) {
      const r = s.ride, t = s.tick - me.since
      if (me.does === 'waits') {
        const left = waves(w, s, box), rests = s.tick - me.left < AGAIN || racersOf(s)?.race.is === 'on' || (s.load?.tall ?? 0) > TALLEST
        me.to = left
        const comes = left !== null && left > 0 && left < 26 && !rests
        me.ready += ((comes ? 1 : 0) - me.ready) * 0.09
        if (!comes || r.kind !== 'wheel') return
        const { ahead, right } = inBox(box, r.at)
        if (ahead < -1.7 || ahead > 0.8 || Math.abs(right) > 2.4 || r.v < 0.5) return
        Object.assign(me, { does: 'stop', since: s.tick, from: r.at, yaw: r.yaw, turn: r.turn })
        s.held = PIT
        say(s, 'handbrake', 2, r.at, 0.5)
        return
      }
      if (r.kind !== 'wheel' || s.held !== PIT) {
        // Somebody else has him now.
        if (s.act?.kind === 'fly') s.foot = s.act = null
        Object.assign(me, { does: 'waits', left: s.tick })
        return
      }
      // He slides the last metre, and stands on the line.
      const u = 1 - (1 - clamp(t / T.stands)) ** 2, yaw = Math.atan2(-box.x[2], box.x[0]), by = Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw))
      r.at = me.from.map((v, k) => v + (box.o[k]! - v) * u) as unknown as V3
      Object.assign(r, { yaw: me.yaw + by * u, v: 0, side: 0, vy: 0, lean: 0, leanV: 0, air: 0, turn: me.turn + (Math.round(me.turn / 6.2832) * 6.2832 - me.turn) * u })
      if (t >= T.hooked && t < T.sits) {
        s.foot = turned(atIn(box, [-0.05, footAt(t), 0]), r.yaw + 0.1 * Math.sin(t / 5), 0, 0.12 * Math.sin(t / 6.5))
        if (s.act?.kind !== 'fly') s.act = { kind: 'fly', tick: s.tick }
      } else if (s.foot) s.foot = s.act = null
      if (t === T.hooked) say(s, 'clink', 2, r.at, 0.8)
      if (t === T.up) say(s, 'quack', 2, atIn(box, [2, 1, -2]), 0.6, 'one')
      if (t === T.gone - 6) say(s, 'light', 1, atIn(box, [4, 1, -5]), 0.5)
      if (t === T.sits) say(s, 'kadunk', 2, r.at, 0.7)
      if (t > T.nuts[0] && t < T.nuts[1] && t % 5 === 0) say(s, 'buzz', 1, r.at, 0.8)
      if (t === T.go) say(s, 'ding', 2, r.at, 1)
      if (t < T.off) return
      s.held = s.foot = s.act = null
      const off = { ...newWheel({ at: box.o, yaw }), radius: r.radius, whole: r.whole, v: OUT, help: 60, hot: HOT }
      s.ride = off
      Object.assign(me, { does: 'waits', left: s.tick, n: me.n + 1, ready: 1 })
      delight(off, 1)
      say(s, 'pitstop', 4, box.o, 1)
    },
    // Those who stand beside the lane are there to bump into; in it they get out of the way.
    body: (me) => (me.does === 'stop' ? [] : CREW.map(({ waits: [x, z] }) => ({ shape: 'post' as const, f: turned(atIn(box, [x, 0.95, z]), 0), half: [0.75, 0.95, 0.75] as V3, floor: 'cloth' as const, bounce: 0.4 }))),
    hit(me, i, hard, s) {
      if (hard < 1.5 || s.tick - me.hurt < 20) return
      Object.assign(me, { hurt: s.tick, who: i })
      say(s, 'quack', 2, s.ride.at, clamp(hard / 9), 'one')
    },
    draw(me, sink, s, shot) {
      drawCrew(sink, box, me, s, shot)
    },
  }
  site.actor(pit)
  setLeftover(site, atIn(box, [12, 2, 0]))
  // From the folder over the zebra and round to the left, on to the grid: before him is the line, and behind it the race.
  const grid = trackAt(24, 1.5)
  mouths(site, 'rally.start.mouth', [{ at: grid.at, yaw: grid.yaw, seen: trackAt(13, -2).at, deep: 32, run: 6 }], (s) => trackNear(s.ride.at[0], s.ride.at[2]).side < -2.5)
  // And whoever looks at the gate itself, over the grass.
  mouths(site, 'rally.gate.mouth', [{ at: trackAt(31, -1).at, yaw: trackAt(31).yaw, seen: FINISH.o, deep: 48, run: 6 }], (s) => trackNear(s.ride.at[0], s.ride.at[2]).side < 8)
  site.lens(overTheCrowd(box))
}

/** From behind him, over his shoulder and the heads of the last row of the stand: they do it before the giant cone, in which somebody is always on his way. It looks over the heads of the crowd, who have all turned round. On his way
 * to the box his own eye comes round to there behind his back, as slowly as he has metres left. */
const overTheCrowd = (box: Frame): Lens => ({
  id: 'rally.pit', at: atIn(box, [-7, 3, 0]), half: [17, 6, 17], blend: 0.8,
  eye(s, _shape, own): Eye | null {
    const me = pitOf(s), since = me ? s.tick - me.left : 1e6, stops = me?.does === 'stop'
    if (!me || s.fall || s.ride.kind !== 'wheel') return null
    const { ahead } = inBox(box, s.ride.at), t = stops ? s.tick - me.since : since < 46 ? T.off + since : 0, there = stops || since < 46
    if (!there && (me.to === null || me.to <= 0 || me.to > 22 || me.ready < 0.05)) return null
    // Slowly nearer while they work, and up and after him as he goes.
    const near = rise(0, T.sits, t), on = clamp(ahead, -2, 9), tall = Math.min(7, towerHigh(s))
    // More behind him than beside him: from the stand it was three cuts in a second, and he had lost left and right by it (a stranger, 2026-12-31).
    // And over the duck with the drink, whose straw had stood before the lens like a mast.
    const at = atIn(box, [-9 + near * 0.9 + on * 0.75, 6 + on * 0.1, -2.7 - near * 0.5]), aim = atIn(box, [1.5 + on, 2.6 + tall * 0.42, 0.5])
    const k = there ? 1 : rise(22, 3, me.to!), mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
    return { at: mix(own.at, at), aim: mix(own.aim, aim), up: [0, 1, 0], wide: own.wide + (0.84 + tall * 0.035 - own.wide) * k, on: [s.ride.at[0], s.ride.at[1] + 1.9, s.ride.at[2]] }
  },
})
