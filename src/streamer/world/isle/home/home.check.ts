// node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/home/home.check.ts ride|ways|cost [MINUTES]
//   ride   three hands (ride/people.ts) with everybody home, so many minutes each, by day and at night by turns: along the ring, through every place, over the table, down the necks, over the
//          backs. Who hangs about, falls, gets lost? `ride 20 nobody`: the same with nobody home, to compare.
//   ways   the two new ways, from both ends, thirty people each: who gets to the other end?
//   cost   milliseconds of our own time a picture for all of it, and its triangles: at the table at night with everybody, by day, and with him sitting there.
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { shotOf, viewOf } from '../../draw/eye'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { keep, begins } from '../../land/kept'
import { create, eyeOf, step } from '../../ride'
import { person } from '../../ride/people'
import type { Input, State, V3, Wheel } from '../../types'
import { liftsOf } from '../lift'
import { homeOf } from './out'

const [what = 'ride', many = '20', nobody] = process.argv.slice(2)
const w = buildNow(bigCheese.map)
const all = nobody ? [] : liftsOf(w).map((l) => l.id)
const f1 = (v: number): string => v.toFixed(1)
export function begun(seed: number, at: { at: V3; yaw: number }, night: boolean, brought = all): State {
  const s = create(w, { seed, ride: 'wheel', at })
  s.game = bigCheese.begin(s, w, 0, { beta: false, brought, day: { now: night ? 0.84 : 0.3, been: ['trail', 'rally'] } })
  ;(s.game as Rules).open = null
  return s
}
export function tick(s: State, keys: Input): void {
  const g = s.game as Rules, input = bigCheese.input?.(g, s, w, keys) ?? keys
  step(w, s, input)
  bigCheese.step(g, s, w, input)
}
const spot = (a: V3, b: V3) => ({ at: [a[0], a[1] + 0.4, a[2]] as V3, yaw: Math.atan2(a[2] - b[2], b[0] - a[0]) })
const [t, row] = [w.spots['ring.table']!.at, 112]
/** What a way of its own is for: past the table and through under its tree, down the necks, over the backs. */
const OURS: Record<string, readonly V3[]> = {
  table: [[-8, 5, -171], [14, 5, -171], [t[0], t[1], t[2]], [t[0] + 14, 5, t[2] - 2], [44, 6, -186], [30, 6, -189], [18, 5, -182], [t[0] - 4, 5, t[2] + 1], [60, 5, -161]],
  necks: [...w.ways['coast.necks']!.points, [-62, 1, -252], [-50, 1, -240]],
  backs: [[-246, 9, 116], [-242, 9, row], [-236, 8.4, row], [-228, 8, row], [-220.5, 8, row], [-214, 6.4, row], [-212, 6.3, 120], [-222, 6.2, 124], [-229, 6.2, 128], [-240, 6.5, 134]],
}

if (what === 'ride') {
  const minutes = Number(many), ways = [...Object.values(w.ways).filter((v) => /^ring$|\.tour$/.test(v.id)).map((v) => [v.id, v.points] as const), ...Object.entries(OURS), ...Object.entries(OURS)]
  console.log(`${minutes} minutes each, ${all.length} home, over ${ways.map(([id]) => id).join(' ')}`)
  for (const [who, busy] of [['beginner', false], ['average', false], ['beginner', 'lets go']] as const) {
    let [falls, lost, far, longest, ticks, sat] = [0, 0, 0, 0, 0, 0]
    const rows: string[] = []
    for (let leg = 0; ticks < minutes * 3600; leg++) {
      const [id, points] = ways[leg % ways.length]!, every = points.filter((_, i) => i % Math.max(1, Math.round(points.length / 60)) === 0)
      const s = begun(leg + 1, spot(every[0]!, every[1]!), leg % 2 === 1)
      const me = person(who, leg + 1, { points: every.map((p) => [p[0], p[2]] as const), leaps: [], loop: true }, busy)
      let mark = { at: s.ride.at, tick: 0, said: false }
      for (let i = 0; i < 60 * 60 && ticks < minutes * 3600; i++, ticks++) {
        const was = s.ride.at, key = me(s)
        tick(s, { ...key, jump: key.jump || (i % 400 > 370 && i % 400 < 395), squeak: i % 700 < 4 })
        const r = s.ride as Wheel
        if (![...r.at, r.v, r.vy, r.side, r.yaw, r.lean, r.leanV].every(Number.isFinite)) { rows.push(`no number at ${was.map(f1)} on ${id}`); break }
        far += Math.min(2, Math.hypot(r.at[0] - was[0], r.at[2] - was[2]))
        sat += Number(!!homeOf(s)?.sits)
        for (const m of s.moments) if (m.tick === s.tick) (falls += Number(m.kind === 'fall')), (lost += Number(m.kind === 'lost'))
        if (Math.hypot(r.at[0] - mark.at[0], r.at[2] - mark.at[2]) > 5 || s.held || s.rail) mark = { at: r.at, tick: i, said: false }
        longest = Math.max(longest, i - mark.tick)
        if (i - mark.tick > 600 && !mark.said) (mark.said = true), rows.push(`10 s on one spot: ${r.at.map(f1)} on ${id}, ${leg % 2 ? 'at night' : 'by day'}${s.fall ? `, a ${s.fall.kind}` : ''}`)
      }
    }
    console.log(`${`${who}${busy ? ` ${busy}` : ''}`.padEnd(18)} ${f1((falls / ticks) * 3600)} falls a minute, ${f1((far / ticks) * 60)} m/s, put back ${lost} times, longest on one spot ${f1(longest / 60)} s, sat ${f1(sat / 60)} s`)
    for (const r of rows) console.log('   ', r)
  }
}

if (what === 'ways') for (const [name, points] of [['down the necks', OURS.necks!.slice(0, -2)], ['up the necks', OURS.necks!.slice(0, -2).reverse()], ['over the backs', OURS.backs!.slice(1, 5)]] as const) {
  let [there, falls, off, secs] = [0, 0, 0, 0]
  for (let n = 0; n < 30; n++) {
    const s = begun(n + 1, spot(points[0]!, points[1]!), false), me = person(n % 2 ? 'average' : 'beginner', n + 1, { points: points.map((p) => [p[0], p[2]] as const), leaps: [], loop: false })
    const end = points.at(-1)!, high = points.reduce((h, p) => Math.min(h, p[1]), 99)
    for (let i = 0; i < 60 * 25; i++) {
      tick(s, me(s))
      if (s.moments.some((m) => m.kind === 'fall' && m.tick === s.tick)) { falls++; break }
      if (Math.hypot(s.ride.at[0] - end[0], s.ride.at[2] - end[2]) < 2.4) { there++; secs += i / 60; off += Number(Math.abs(s.ride.at[1] - end[1]) > 1.2 && high > -9); break }
    }
  }
  console.log(`${name.padEnd(16)} ${there} of 30 get there in ${f1(secs / Math.max(1, there))} s, ${off} of them beside it, ${falls} fall`)
}

if (what === 'cost') for (const [name, night, sits] of [['at night, everybody there', true, false], ['he sits there', true, true], ['by day', false, false]] as const) {
  const s = begun(1, { at: [20, 5.2, -169], yaw: 0.2 }, night), sink = new Sink(), ours = w.actors.filter((a) => /^(home|party|home\..*)$/.test(a.id))
  for (let i = 0; i < 900; i++) {
    if (i === 2) Object.assign(s.ride, { at: w.spots['ring.table']!.at, v: 0 })
    tick(s, sits ? {} : { lean: i % 40 < 20 ? 0.01 : -0.01 })
  }
  let [ms, pictures, corners, copies, stepMs] = [0, 0, 0, 0, 0]
  for (let i = 0; i < 600; i++) {
    const a = performance.now()
    tick(s, sits ? {} : { lean: i % 40 < 20 ? 0.01 : -0.01 })
    stepMs += performance.now() - a
    const eye = eyeOf(w, s, 16 / 9, false, (own) => bigCheese.eye!(s.game as Rules, s, w, own, 16 / 9)), shot = shotOf(eye, viewOf(eye, 16 / 9), 1054, 593)
    sink.clear()
    begins()
    const from = performance.now()
    for (const q of ours) if (s.cast[q.id] !== undefined) keep(q, s.cast[q.id], sink, s, shot, w)
    ms += performance.now() - from
    pictures++
    corners = Math.max(corners, sink.n / FLOATS)
  }
  for (const q of ours) for (const c of (s.cast[q.id] !== undefined && q.copies?.(s.cast[q.id])) || []) { sink.clear(); c.prop.draw(sink); copies += sink.n / FLOATS / 3 }
  console.log(`${name.padEnd(26)} ${(ms / pictures).toFixed(2)} ms a picture; ${Math.round(corners / 3)} triangles that move and ${Math.round(copies)} that stand; a whole tick of everything ${(stepMs / pictures).toFixed(2)} ms; there: ${homeOf(s)!.there.join(' ')}`)
}
