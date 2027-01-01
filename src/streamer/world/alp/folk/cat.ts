import { add, atIn, clamp, dice, dirIn, turned, unit, sub, type V3 } from '../../../deadwatch/ending/mesh'
import { rise } from '../../land/noise'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import type { Actor, Site, State } from '../../types'
import { catSolid, drawCat, FACE_AT, type CatPose } from './shapes/cat'

// The cat. She sleeps. Whoever squeaks beside her, or rings twice near her, has one eye on him, green, for four seconds; then it shuts again. She never does anything: that is the joke, and it holds for the whole game.
//
//   layCat(site, { at, yaw })      `at` is the edge of what she lies on, she looks over it (at yaw 0 to the south); or `site.actor(cat({ at, yaw }))`, her alone

export interface CatLies { at: V3; yaw: number }
interface Me { /** The tick when the eye began to open, which one it is, and how it looks. */ opens: number; which: 1 | -1; x: number; y: number; ear: number; flick: number; rung: number[]; /** How far her tail is out of his way, and how fast it goes. */ lift: number; rises: number; dreams: number }
const OPEN = 22, LOOKS = 240, SHUT = 34, REST = 120
/** How far the eye is open. */
const opened = (me: Me, t: number): number => { const u = t - me.opens; return u < 0 ? 0 : rise(0, OPEN, u) * (1 - rise(OPEN + LOOKS, OPEN + LOOKS + SHUT, u)) }

export function cat(c: CatLies): Actor<Me> {
  const f = turned(c.at, c.yaw), face = atIn(f, FACE_AT.o), tail = atIn(f, [-3.9, 0, 1])
  const wakes = (me: Me, s: State): void => {
    if (s.tick - me.opens < OPEN + LOOKS + SHUT + REST) return
    // The eye that is nearer to him.
    const d = sub(s.ride.at, face), side = d[0] * f.x[0] + d[2] * f.x[2]
    Object.assign(me, { opens: s.tick + 26, which: side > FACE_AT.x ? -1 : 1 })
    say(s, 'cat-eye', 3, face, 1)
  }
  return {
    id: 'cat', at: c.at, wakes: 160, seen: 480,
    begin: () => ({ opens: -9999, which: 1, x: 0, y: 0, ear: 0, flick: -999, rung: [], lift: 0, rises: 0, dreams: 2000 }),
    step(me, s) {
      const d = sub(add(s.ride.at, [0, 2.4, 0]), face), far = Math.hypot(...d), wakesNow = opened(me, s.tick)
      for (const m of s.moments) if (m.kind === 'bell' && m.tick === s.tick - 1 && Math.hypot(...sub(m.at, face)) < 60) { me.rung = [...me.rung, s.tick].slice(-2); if (me.rung.length > 1 && s.tick - me.rung[0]! < 900) { me.rung = []; wakes(me, s) } }
      // An ear for whatever rolls past; the other one sleeps on.
      const near = far < 24 && Math.abs(s.ride.v) > 1, side = Math.sign(d[0] * f.x[0] + d[2] * f.x[2]) || 1
      me.ear += ((near ? side : 0) - me.ear) * 0.14
      if (s.tick - me.flick > 300 && dice(s.tick * 0.9) < 0.004) { me.flick = s.tick; if (far < 30) say(s, 'cat-ear', 1, face, 0.3) }
      if (s.tick > me.dreams) me.dreams = s.tick + 1500 + dice(s.tick) * 2400
      // It goes after him while it is open, and nothing else of her does.
      if (wakesNow > 0.3) {
        const n = unit(d), ahead = n[0] * FACE_AT.f[0] + n[1] * FACE_AT.f[1] + n[2] * FACE_AT.f[2], right = n[0] * FACE_AT.r[0] + n[2] * FACE_AT.r[2], a = Math.atan2(-right, ahead)
        me.x += (clamp(wrap(a) / 0.9, -1, 1) - me.x) * 0.12
        me.y += (clamp(n[1] / 0.7, -1, 1) - me.y) * 0.12
      }
      // Whoever comes along beside her: she takes her tail out of his way, asleep.
      const at = s.ride.at, on = Math.abs(at[1] - c.at[1] - 0.6) < 2.6 && Math.hypot(at[0] - tail[0], at[2] - tail[2]) < 5.5
      me.rises += ((on ? 1 : 0) - me.lift) * 0.02 - me.rises * 0.18
      me.lift = clamp(me.lift + me.rises, 0, 1.1)
      if (far < 16 && s.tick % 140 === 0) say(s, 'cat-purrs', 1, face, 0.5)
    },
    // An ear she has for everybody, also for him who squeaks a second time; the eye opens when it has been shut for a while.
    heard(me, s) { me.flick = s.tick; wakes(me, s) }, hears: 23,
    draw(me, sink, s) { drawCat(sink, f, poseOf(me, s.tick)) },
    where: () => face,
  }
}
function poseOf(me: Me, t: number): CatPose {
  const eye = opened(me, t), u = t - me.opens - OPEN, bar = Math.floor(t / 52), rests = dice(bar * 3.1) < 0.24 || eye > 0.5, k = (t % 52) / 52, from = bar % 2 ? 1 : -1
  const flick = t - me.flick < 24 ? Math.sin((t - me.flick) * 1.1) * (1 - (t - me.flick) / 24) : 0, dream = me.dreams - t < 90 ? Math.sin(clamp((me.dreams - t) / 90) * Math.PI) : 0
  return {
    now: t / 60, breath: Math.sin(t * 0.0225 + 0.3 * Math.sin(t * 0.0225)), right: me.which > 0 ? eye : 0, left: me.which < 0 ? eye : 0, gazeX: me.x, gazeY: me.y,
    // First it is all black, then the light makes a slit of it, and before it shuts it has understood what it sees.
    wide: 0.75 - 0.65 * rise(0, 50, u) + 0.35 * rise(120, 150, u) * (1 - rise(190, 230, u)),
    earR: me.ear > 0 ? me.ear : 0, earL: me.ear < 0 ? -me.ear : 0, flick, tail: rests ? 0.12 * from * (1 - k) : 0.62 * (from * (1 - rise(0, 0.32, k)) - from * rise(0, 0.32, k)), hook: 0.25 + 0.3 * Math.sin(t * 0.02), dreams: dream, lift: me.lift,
  }
}
/** Her, and what one can roll over: she is warm, and gives nothing away. */
export function layCat(site: Site, c: CatLies): void {
  site.actor(cat(c))
  const f = turned(c.at, c.yaw), face = atIn(f, FACE_AT.o), ahead = dirIn(f, FACE_AT.f)
  // That eye is the whole joke, and from behind her or from under the bench nobody had seen it: as long as it is open one sees both of them, from wherever he squeaked.
  site.lens({
    id: 'cat.eye', at: face, half: [25, 12, 25], blend: 0.9, clear: true,
    eye(s) {
      const me = s.cast.cat as Me | undefined, t = s.tick - (me?.opens ?? -9999)
      if (!me || s.fall || t < -18 || t > OPEN + LOOKS + SHUT) return null
      const him = add(s.ride.at, [0, 2.4, 0]), d = sub(him, face), far = Math.hypot(d[0], d[2]), u: V3 = far > 2.5 ? [d[0] / far, 0, d[2] / far] : [-f.x[0], 0, -f.x[2]]
      if (far > 24) return null
      const side: V3 = [-u[2], 0, u[0]], k = side[0] * ahead[0] + side[2] * ahead[2] < 0 ? -1 : 1, way = unit([side[0] * k + ahead[0] * 0.8, 0.14, side[2] * k + ahead[2] * 0.8]), from = add(face, way, 6.6 + 0.34 * far)
      const a = unit(sub(face, from)), b = unit(sub(him, from)), between = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1))
      return { at: from, aim: add(face, d, 0.42), up: [0, 1, 0], wide: clamp((between + 0.5) / 1.62, 0.62, 1.1), both: true }
    },
  })
  site.draw((s) => catSolid(s, turned(c.at, c.yaw)), { solid: 'only', floor: 'cloth' })
}
