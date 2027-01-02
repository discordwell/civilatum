// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/face.check.ts [seconds] [seed]
// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/face.check.ts forty [heap,plate]     the forty pictures that nobody has chosen: in which of them one sees both his eyes, and for how much of the way there.
//   ... face.check.ts alp [yard,meadow]     the same on the alp, from the postcard of each place: an arm or his tail before his face shows there too.
//   All eight places take 50 s; one process for each two of them, side by side, 15.
// How much of his face whoever plays gets to see, as numbers: does an arm, a paw or his tail lie before an eye, his nose or his mouth, and in how many pictures, one a
// second, are an eye and his nose or mouth to be seen at all. Three people on the ring road (ride/people.ts), and clumsy keys on a bare field; from the eye one plays with,
// and from the same place on his other side. What is drawn is asked, not the pose: the frames hero() hands to the painter.
import { add, atIn, cross, dot, len, mix3, mul, Sink, sub, unit, type Frame } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { GAMES } from '../games'
import { MAPS } from '../maps'
import { create, eyeOf, step } from '../ride'
import { PEOPLE, person, type Who } from '../ride/people'
import type { Eye, Input, State, V3, Wheel, World } from '../types'
import { framesOf } from './bones'
import { hero } from './index'
import { both, faceOf, plainly, shows, type Face } from './seen'

const ALP = process.argv[2] === 'alp', FORTY = ALP || process.argv[2] === 'forty'
const [seconds = '60', seed = '1'] = FORTY ? [] : process.argv.slice(2)
const TICKS = Number(seconds) * 60

// ---- the forty pictures (tools/forty): the eight ways in, the autopilot, one every four seconds; and all that lies between them, for a moment may be lucky

async function forty(): Promise<void> {
  const game = (await (ALP ? GAMES.alp! : GAMES.bigCheese!)())!, w = buildNow(ALP ? game.map : MAPS.island!)
  let [n, seen, clear, ticks, all, most, tails, arms] = [0, 0, 0, 0, 0, 0, 0, 0]
  const by = new Map<string, [seen: number, of: number]>()
  const only = process.argv[3]?.split(',')
  for (const g of Object.keys(w.spots).filter((k) => (ALP ? /^[^.]+\.view$/ : /^[^.]+\.gate$/).test(k))) {
    if (only && !only.includes(g.split('.')[0]!)) {
      n += 5
      continue
    }
    const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[g]!, bugs: [], found: [] }), sink = new Sink()
    s.game = game.begin(s, w, 0)
    const look = (): Face | null => {
      const e = eyeOf(w, s, 16 / 9, false, game.eye && ((own) => game.eye!(s.game, s, w, own, 16 / 9)))
      sink.clear()
      hero(sink, s, w, lens(e, 1600, 900))
      const f = framesOf(sink)
      return f && faceOf(f, e.at)
    }
    look()
    for (let i = 1; i <= 1200; i++) {
      const key = game.bot(s.game, s, w), input = game.input?.(s.game, s, w, key) ?? key
      if (!game.holds?.(s.game, s)) step(w, s, input)
      game.step(s.game, s, w, input)
      const face = look(), yes = !!face && both(face), plain = !!face && plainly(face), what = doing(s), c = by.get(what) ?? [0, 0]
      ticks++
      all += +yes
      most += +plain
      by.set(what, [c[0] + +yes, c[1] + 1])
      if (face?.arm) {
        arms++
        if (process.env.LIST) console.log(`  ${g}, tick ${i}: ${face.arm}, ${what}${s.act ? `, ${s.act.kind}` : ''}, ${(s.ride as Wheel).body?.mind?.is ?? ''}`)
      }
      if (face?.tail) {
        tails++
        if (process.env.LIST) console.log(`  ${g}, tick ${i}: his tail, ${what}${s.act ? `, ${s.act.kind}` : ''}`)
      }
      if (i % 240) continue
      n++
      seen += +yes
      clear += +plain
      console.log(`${String(n).padStart(2, '0')}-${g.split('.')[0]}-${i / 60}s`.padEnd(17), plain ? 'both eyes, plainly' : yes ? 'both eyes' : face && shows(face) ? 'one' : '-', `${face ? (Math.acos(Math.min(1, face.to)) * 57.3).toFixed(0) : '?'} degrees away, eyes ${face?.eyes.map((e) => e.toFixed(1)).join(' ')}, ${what}, lean ${((s.ride.kind === 'wheel' ? s.ride.lean : 0) * 57.3).toFixed(0)}${s.act ? `, ${s.act.kind}` : ''}`)
    }
  }
  console.log(`an arm before his face in ${arms} ticks, his tail in ${tails}; plainly ${clear} and ${most} ticks; both his eyes in ${seen} of ${ticks / 240} pictures, and in ${all} of ${ticks} ticks: ${[...by].sort((a, b) => b[1][1] - a[1][1]).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', ')}`)
}

// ---- the rides

/** The same eye from his other side. */
function mirrored(e: Eye, s: State): Eye {
  const { at, yaw } = s.ride, side: V3 = [Math.sin(yaw), 0, Math.cos(yaw)]
  const flip = (p: V3): V3 => add(p, side, -2 * dot(sub(p, at), side))
  return { ...e, at: flip(e.at), aim: flip(e.aim) }
}
/** Two words of what he is about. */
const doing = (s: State): string => {
  if (s.fall) return 'falls'
  if (s.hang) return 'hangs'
  const r = s.ride
  if (r.kind !== 'wheel') return 'drives'
  return r.air ? 'in the air' : r.crouch ? 'crouches' : r.danger ? 'nearly over' : Math.abs(r.lean) > 0.3 ? 'deep in a bend' : Math.abs(r.lean) > 0.08 ? 'leans' : Math.abs(r.v) < 0.3 ? 'stands' : 'rolls'
}
interface Count { ticks: number; hides: number; tails: number }
function ride(name: string, w: World, s: State, keys: (s: State, i: number) => Input) {
  const sides = [{ name: 'as one plays', sink: new Sink(), by: new Map<string, Count>(), seen: 0, to: 0 }, { name: 'from his other side', sink: new Sink(), by: new Map<string, Count>(), seen: 0, to: 0 }]
  let pictures = 0
  for (let i = 0; i < TICKS; i++) {
    step(w, s, keys(s, i))
    const e = eyeOf(w, s)
    const pic = i % 60 === 30
    if (pic) pictures++
    for (const [k, one] of sides.entries()) {
      one.sink.clear()
      const eye = k ? mirrored(e, s) : e
      hero(one.sink, s, w, lens(eye, 1054, 593))
      const f = framesOf(one.sink)
      if (!f) continue
      const face = faceOf(f, eye.at), what = doing(s), c = one.by.get(what) ?? { ticks: 0, hides: 0, tails: 0 }
      c.ticks++
      if (face.tail) c.tails++
      if (face.tail && process.env.LIST) console.log(`  ${name}, ${one.name}: ${what}, tick ${i}, his tail`)
      if (face.arm) {
        if (process.env.LIST) console.log(`  ${name}, ${one.name}: ${what}, tick ${i}, ${face.arm}`)
        c.hides++
      }
      one.by.set(what, c)
      if (pic && shows(face)) one.seen++
      if (pic) one.to += Math.acos(face.to) * 57.3
    }
  }
  for (const one of sides) {
    const rides = [...one.by].filter(([k]) => k !== 'falls' && k !== 'hangs')
    const all = rides.reduce((n, [, c]) => n + c.hides, 0), tails = rides.reduce((n, [, c]) => n + c.tails, 0)
    console.log(`${name.padEnd(22)} ${one.name.padEnd(20)} face in ${String(one.seen).padStart(2)} of ${pictures} pictures, turned ${(one.to / pictures).toFixed(0)} degrees away on average; an arm before it in ${String(all).padStart(4)}, his tail in ${String(tails).padStart(4)} of ${rides.reduce((n, [, c]) => n + c.ticks, 0)} ticks`
      + (all || one.by.has('falls') ? `  (${[...one.by].filter(([, c]) => c.hides).map(([k, c]) => `${k} ${c.hides} of ${c.ticks}`).join(', ')})` : ''))
  }
}

if (FORTY) {
  await forty()
  process.exit()
}
const island = buildNow(MAPS.island!)
const way = island.ways.ring!
const every = way.points.filter((_, i) => i % Math.max(1, Math.round(way.points.length / 110)) === 0)
const route = { points: every.map((p): readonly [number, number] => [p[0], p[2]]), leaps: [], loop: true }
for (const who of Object.keys(PEOPLE) as Who[]) {
  const [a, b] = [every[0]!, every[1]!]
  const s = create(island, { seed: Number(seed), ride: 'wheel', at: { at: [a[0], a[1] + 0.5, a[2]], yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]) } })
  const keys = person(who, Number(seed), route)
  ride(`${who} on the ring`, island, s, (now) => keys(now))
}
// W, and once a second some key, held for a while: whoever has just sat down in front of it.
{
  const s = create(MAPS.park ? buildNow(MAPS.park) : island, { seed: Number(seed), ride: 'wheel' })
  let n = Number(seed) * 7919 + 13, key: Input = {}, left = 0
  const dice = (): number => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296
  ride('clumsy keys, park', buildNow(MAPS.park!), s, (_, i) => {
    if (i % 60 === 0) [key, left] = [[{ lean: 1 }, { lean: -1 }, { jump: true }, { lean: 1, jump: true }, {}][Math.floor(dice() * 5)]!, 8 + dice() * 34]
    return left-- > 0 ? { drive: 1, ...key } : { drive: 1 }
  })
}
