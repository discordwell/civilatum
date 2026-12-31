import { add, atIn, box, hex, Sink, stamp, turned, within, type Frame } from '../../../deadwatch/ending/mesh'
import { at, block, ink, line, metal, red, sides, white } from '../../../roll/props/kit'
import { hatOf } from '../../hero/hats'
import { find } from '../../isle/finds'
import { sweeps, type LiftMe } from '../../isle/lift'
import { topOf } from '../../isle/tower'
import { say } from '../../ride'
import { write } from '../../signs'
import type { Actor, Eye, Lens, Site, State, V3 } from '../../types'

// MAX 5 m: a bar on two chains over the way in. At first he rolls through under it and thinks nothing of it. From five hats on
// the topmost one knocks against it, tonk, and it swings. Crouching helps for a while; one day he goes round it. Nobody has
// measured: it hangs at six metres twenty. Whoever sits on his hats higher than that has not read it, and stays there. That one sees from beside it (`watched`): who is taken off, and how he comes running.

const HIGH = 6.2, HALF = 5.5, HUNG = 1.5
interface BarMe { swing: number; v: number; knocked: number; /** From which sides one sees it, since the tick in which it was plain that it will take somebody off; and the tick in which it did. */ sees?: { tick: number; sides: number[]; way: number; tall: number }; took?: number }

/** The even tinier hat has stood on the bar since the first minute, six centimetres high. Only a tower that knocks against it gets it. */
export function onTheBar(site: Site, f: Frame): void {
  const spot = (swing: number): V3 => atIn(f, [Math.sin(swing) * -HUNG, HIGH + HUNG + 0.3 - HUNG * Math.cos(swing) + 0.25, 2.6])
  const o = spot(0)
  find(site, 'tinier', o[0], o[2], {
    y: o[1], abs: true, large: 1,
    given(s) {
      const me = s.cast.bar as BarMe | undefined
      return me?.knocked && s.tick - me.knocked < 3 ? spot(me.swing) : null
    },
    draws(sink, s, shot) {
      const at = spot((s.cast.bar as BarMe | undefined)?.swing ?? 0)
      if (Math.hypot(at[0] - shot.at[0], at[2] - shot.at[2]) < 70) stamp(sink, (part = part?.n ? part : made()), turned(at, 1.2))
    },
  })
}
let part: Sink | null = null
function made(): Sink {
  const s = new Sink()
  hatOf('tinier').draw(s)
  return s
}

export const bar = (f: Frame): Actor<BarMe> => ({
  id: 'bar', at: f.o, wakes: 140, seen: 260,
  begin: () => ({ swing: 0.05, v: 0, knocked: 0 }),
  step(me, s, w) {
    const top = topOf(s).o
    const d: V3 = [top[0] - f.o[0], top[1] - f.o[1], top[2] - f.o[2]]
    const ahead = d[0] * f.x[0] + d[2] * f.x[2]
    const aside = d[0] * f.z[0] + d[2] * f.z[2]
    const high = d[1] + (s.load?.tall ?? 0)
    const goes = s.ride.v * (Math.cos(s.ride.yaw) * f.x[0] - Math.sin(s.ride.yaw) * f.x[2])
    if (s.load && high > HIGH + 0.3 && !s.fall && Math.abs(aside) < HALF - 0.3 && ahead * goes < 0 && Math.abs(ahead) < Math.abs(goes) * EYE.before && (!me.sees || s.tick - me.sees.tick > 240)) {
      const him: V3 = [s.ride.at[0], s.ride.at[1] + 2.4, s.ride.at[2]]
      me.sees = { tick: s.tick, way: Math.sign(goes), tall: high + 2.4, sides: [1, -1].filter((k) => { const from = atIn(f, [-EYE.back * Math.sign(goes), EYE.up, k * EYE.out]); return !w.solid.touch(from, 1).length && [him, atIn(f, [0, 2.4, aside]), atIn(f, [0, HIGH + 1, aside])].every((p) => !w.solid.ray(from, p, false, true)) }) }
    }
    if (!s.fall && Math.abs(ahead) < 0.5 && Math.abs(aside) < HALF - 0.3 && high > HIGH && s.tick - me.knocked > 40) {
      me.knocked = s.tick
      const v = s.ride.v * Math.cos(s.ride.yaw - Math.atan2(-f.x[2], f.x[0]))
      me.v += Math.sign(v || 1) * Math.min(3.2, 1.2 + Math.abs(v) * 0.25)
      say(s, 'tonk', 3, add(f.o, f.y, HIGH), Math.min(1, Math.abs(v) / 8), 'bar')
      if (sweeps(w, s, f.o[1] + HIGH)) return void (me.took = s.tick)
      // It takes the tower with it a little.
      const last = s.swayV.at(-1)
      if (last) last[0] -= Math.sign(v || 1) * 2.4
      if (s.ride.kind === 'wheel') s.ride.leanV += (s.tick % 2 ? 1 : -1) * Math.min(0.9, (high - HIGH) * 0.5)
    }
    me.v += (-9 * Math.sin(me.swing) - 0.9 * me.v) / 60
    me.swing += me.v / 60
  },
  draw(me, s) { shape(s, f, me.swing) },
  body: () => sides.map((k) => ({ shape: 'post' as const, f: { ...f, o: atIn(f, [0, 4, k * HALF]) }, half: [0.24, 4, 0.24] as V3, floor: 'metal' as const })),
})

/** Beside it and a little before it, so that one reads what is written there: so far off, so far back and so high; and in so many seconds it has gone round to his side. So many seconds before it is time it is
 * there, and for so many after that, or until he steers. So much of it is in the picture at least, and so much more beside the two; and so far ahead of them it
 * looks, or he would look out of the picture. */
const EYE = { out: 12, back: 8, up: 3.2, rounds: 1.3, before: 0.75, after: 2.8, least: 1, tall: 8.6, beside: 7, leads: 1.6 }
/** From the side on which one is anyway: he, whoever has just been taken off his head, and then the two farther and farther apart until that one runs. */
export const watched = (f: Frame): Lens => ({
  id: 'ring.bar', at: add(f.o, f.y, 4), half: [24, 12, 24], blend: 0.5,
  eye(s, shape, own): Eye | null {
    const me = s.cast.bar as BarMe | undefined, sees = me?.sees
    if (!sees?.sides.length || s.fall || s.held || s.rail || s.tick < sees.tick) return null
    const took = me!.took !== undefined && me!.took >= sees.tick ? (s.tick - me!.took) / 60 : null, off = took === null ? null : left(s)
    if (took === null ? s.tick - sees.tick > 100 : took > EYE.after || (took > EYE.least && (!off || s.input.lean))) return null
    const at = (p: V3): { ahead: number; aside: number } => { const d: V3 = [p[0] - f.o[0], 0, p[2] - f.o[2]]; return { ahead: d[0] * f.x[0] + d[2] * f.x[2], aside: d[0] * f.z[0] + d[2] * f.z[2] } }
    const his = at(s.ride.at), its = off ? at(off) : his, mine = Math.sign(at(own.at).aside - his.aside) || 1, side = sees.sides.includes(mine) ? mine : sees.sides[0]!
    // Both of them, and as long as somebody is up there the bar as well.
    const apart = Math.abs(his.ahead - its.ahead), mid = (his.ahead + its.ahead) / 2, u = Math.min(1, (took ?? 0) / EYE.rounds), goes = u * u * (3 - 2 * u), high = Math.max(EYE.tall + (Math.max(EYE.tall, sees.tall) - EYE.tall) * (1 - goes), (apart + EYE.beside) / Math.max(0.8, shape)), from = mid * 0.8 - sees.way * EYE.back * (1 - goes)
    return { ...own, both: true, up: [0, 1, 0], at: atIn(f, [from, EYE.up, side * EYE.out]), aim: atIn(f, [mid + sees.way * EYE.leads * goes, high * 0.45, his.aside]), wide: 2 * Math.atan(high / 2 / Math.hypot(EYE.out - side * his.aside, mid - from)), on: add(s.ride.at, [0, 2, 0]) }
  },
})
/** Where he is whom it has taken off, as long as he has not got on again. */
function left(s: State): V3 | null {
  for (const one of Object.values(s.cast)) {
    const me = one as Partial<LiftMe> | null
    if (me && typeof me === 'object' && me.at && (me.swept || me.does === 'comes') && Math.hypot(me.at[0] - s.ride.at[0], me.at[2] - s.ride.at[2]) < 30) return me.at
  }
  return null
}

function shape(s: Sink, f: Frame, swing: number): void {
  for (const k of sides) {
    // Posts in red and white, a foot of concrete, an arm on top.
    for (let i = 0; i < 7; i++) box(s, at(f, [0, 0.62 + i * 1.12, k * HALF]), [0.2, 0.56, 0.2], i % 2 ? white : red)
    block(s, at(f, [0, 0.1, k * HALF]), [0.5, 0.24, 0.5], hex(0xb9bccb), 0.08)
  }
  box(s, at(f, [0, 8.06, 0]), [0.18, 0.16, HALF + 0.3], ink)
  const hung = within(f, turned([0, HIGH + HUNG + 0.3, 0], 0, 0, swing))
  for (const k of sides) for (let i = 0; i < 6; i++) {
    const y = -0.1 - i * 0.24
    line(s, hung, [0, y, k * 3.6], [0, y - 0.2, k * 3.6], i % 2 ? 0.05 : 0.08, metal, 5)
  }
  const beam = at(hung, [0, -HUNG, 0])
  for (let i = 0; i < 9; i++) block(s, at(beam, [0, 0, (i - 4) * 1.02]), [0.14, 0.24, 0.51], i % 2 ? red : white, 0.04)
  // The words, to both sides.
  for (const k of sides) {
    const face = within(beam, turned([0.17 * k, 0.72, 0], (k * Math.PI) / 2))
    block(s, at(beam, [0, 0.72, 0]), [0.09, 0.46, 1.75], white, 0.05)
    write(s, face, 'MAX 5 m', { high: 0.52, colour: red, fat: 0.7, seed: 4 })
  }
}
