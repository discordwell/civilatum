import { Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { chick, family, MOTHER } from '../../isle/duckling'
import { lift, type LiftMe } from '../../isle/lift'
import { MOST, pileOf } from '../../isle/pile'
import { say } from '../../ride/moments'
import { blastOf, fly, type Blast } from '../../games/carGame/blast'
import type { Actor, LooseKind, Site, World } from '../../types'
import { TOP } from './ground'
import { WALL } from './plan'
import { box } from './rooms'

/** The wall of forty goes off when he comes fast enough: the same as in CAR GAME (1). */
export const goesOff = (x: number, z: number): Actor<{ blast: Blast | null; tick: number }> => ({
  id: 'plate.wall', at: [x, TOP, z], wakes: 60,
  begin: () => ({ blast: null, tick: -999 }),
  step(me, s, w) {
    if (me.blast) {
      if (!fly(w, s, me.blast)) me.blast = null
      return
    }
    const r = s.ride
    if (s.fall || s.held || Math.abs(r.v) < 5 || s.tick - me.tick < 60 || Math.hypot(r.at[0] - x, r.at[2] - z) > 14) return
    const hit = s.loose.find((l) => l.quiet === 0 && !l.held && w.loose[l.i].kind.id.startsWith('box ') && Math.hypot(l.at[0] - r.at[0], l.at[2] - r.at[2]) < 3.5
      && Math.hypot(l.at[0] - w.loose[l.i].at[0], l.at[2] - w.loose[l.i].at[2]) < 1)
    if (!hit) return
    const blast = blastOf(w, s, r.at, r.v < 0 ? r.yaw + Math.PI : r.yaw, Math.abs(r.v), hit.i)
    if (blast.who.length < 4) return
    me.blast = blast
    me.tick = s.tick
    if (r.kind === 'wheel') r.help = Math.max(r.help, 40)
    say(s, 'burst', 4, r.at, Math.min(1, blast.who.length / 8), `${blast.who.length}`)
  },
  draw() {},
})

// One of the forty boxes says DUCK. It peeps when somebody comes near, and as soon as somebody has knocked it down he is out of it and after him.

export const DUCK: LooseKind = box('DUCK', 1)
const numbers = new WeakMap<World, number>()
const boxOf = (w: World): number => {
  let i = numbers.get(w)
  if (i === undefined) numbers.set(w, i = w.loose.findIndex((l) => l.kind === DUCK))
  return i
}
/** `flew`: the tick at which his box was first knocked about. */
interface Own { out: boolean; peep: number; flew?: number }
const own = (me: LiftMe): Own => (me.own ??= { out: false, peep: 0 } satisfies Own) as Own

export function boxed(site: Site, x: number, z: number): void {
  const a = lift({
    id: 'duckling-plate', at: [x, z, Math.PI / 2], y: 0.05, to: MOTHER, near: 12, party: 'ducklings', sticks: true, tall: 0.62, room: 1.9, reach: 1.1, wide: 1.2, perches: true, weight: 0.3, draw: chick, want: family,
    ready: (me, s) => own(me).out && s.tick - own(me).peep > 12,
    step(me, s, w) {
      const o = own(me)
      if (o.out || me.does !== 'waits') return
      const i = boxOf(w)
      const moved = s.loose.find((l) => l.i === i)
      const at = moved?.at ?? w.loose[i].at
      me.at = [at[0], at[1] - 0.35, at[2]]
      if (!moved || moved.held) o.flew = 0
      else o.flew ||= s.tick
      if (o.flew && s.tick - o.flew > 26) {
        // He does not wait until it has come to rest: whoever has let him out is long gone by then. Out he is, and after him.
        o.out = true
        o.peep = s.tick
        me.at = [at[0] + 1.3, w.solid.under(at[0] + 1.3, at[1] + 1, at[2] + 0.6)?.y ?? TOP, at[2] + 0.6]
        say(s, 'peep', 3, me.at, 1, 'duckling')
        if (Math.hypot(me.at[0] - s.ride.at[0], me.at[2] - s.ride.at[2]) < 26 && pileOf(w, s).length < MOST) Object.assign(me, { does: 'comes', since: s.tick, falls: [] } satisfies Partial<LiftMe>)
      } else if (Math.hypot(at[0] - s.ride.at[0], at[2] - s.ride.at[2]) < 15 && s.tick - o.peep > 75) {
        o.peep = s.tick
        say(s, 'peep', 1, at, 0.6, 'duckling')
      }
    },
  })
  const drawn = a.draw.bind(a)
  a.draw = (me, sink, s, shot, w) => {
    const o = own(me)
    if (!o.out && me.does === 'waits') return
    const t = s.tick - o.peep
    if (me.does !== 'waits' || t > 24) return drawn(me, sink, s, shot, w)
    // Up he pops, and looks round.
    part.clear()
    chick(part, { does: 'waits', t: t / 60, now: s.tick / 60, wave: 1, point: null, wrong: 0, danger: 0, v: 0, lean: 0, high: 0, squash: 0, nth: 0, falls: 0, far: 10 })
    const up: V3 = [me.at[0], me.at[1] + Math.abs(Math.sin((t / 24) * Math.PI)) * 1.1, me.at[2]]
    stamp(sink, part, turned(up, me.yaw + t * 0.26))
  }
  site.actor(a)
  site.actor(goesOff(WALL.x, WALL.z))
}
const part = new Sink()
