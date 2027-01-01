// node node_modules/tsx/dist/cli.mjs src/streamer/world/hero/mind.check.ts [seconds] [seed] [v]
// What his face says on the alp while the autopilot rides, as numbers: of the forty-four pictures of a tour (one every six seconds, tick 360 n of seed 1) and of every tenth of a second in between, in how many has he only the face he has when nothing is
// going on, in how many does he laugh, and how often do his eyes lie on whoever looks. Aim (an art director, 2027-01-01): of 44 at most 18 plain and at least 8 laughing. `v` says each picture.
import { dot, FLOATS, Sink, sub, unit, type V3 } from '../../deadwatch/ending/mesh'
import { game, type Rules } from '../games/alp'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, step } from '../ride'
import { eyeOf } from '../ride/eye'
import type { State, Wheel } from '../types'
import { framesOf, MARK } from './bones'
import { hero } from './index'

const [seconds = '264', seed = '1', v] = process.argv.slice(2)
const w = buildNow(game.map), s: State = create(w, { seed: Number(seed), ride: 'wheel' }), r = (s.game = game.begin(s, w, 0)) as Rules, sink = new Sink()

interface Face { says: string; laughs: boolean; plain: boolean; off: number }
/** What is drawn is asked: the numbers of his face as the painter gets them. */
function face(): Face | null {
  const e = eyeOf(w, s, 16 / 9, false, (own) => game.eye!(r, s, w, own, 16 / 9))
  sink.clear()
  hero(sink, s, w, lens(e, 1600, 900))
  const f = framesOf(sink), d = sink.data
  if (!f) return null
  let i = 0
  while (d[i + 9] !== MARK) i += 3 * FLOATS
  const mien = (k: number): number => d[i + (2 + Math.floor(k / 3)) * FLOATS + 6 + (k % 3)]!, head = f[0]!, to = unit(sub(e.at, head.o)), at: V3 = [dot(to, unit(head.x)), dot(to, unit(head.y)), dot(to, unit(head.z))]
  const [shut, wide, mouth, smile] = [d[i + 6]!, d[i + 7]!, d[i + 8]!, d[i + FLOATS + 6]!], ride = s.ride as Wheel, is = ride.body?.mind?.is ?? 'road', over = Math.abs(ride.body?.mind?.over ?? 0)
  const says = s.fall ? 'falls' : s.act ? `does ${s.act.kind}` : ride.air ? 'flies' : ride.danger ? 'screams' : is !== 'road' ? is : over > 0.2 ? 'tips' : 'road'
  const off = Math.acos(Math.max(-1, Math.min(1, dot(at, unit([mien(0), mien(1), mien(2)]))))) * 57.3, teeth = mien(8)
  return { says, off, laughs: (mouth > 0.38 || teeth > 0.6) && smile > 0.5 && wide < 0.4, plain: says === 'road' || off < 12 && wide < 0.3 && shut < 0.4 && mouth < 0.21 && teeth < 0.5 }
}
const tour: Face[] = [], all: Face[] = []
for (let t = 1; t <= Number(seconds) * 60; t++) {
  const keys = game.input!(r, s, w, game.bot(r, s, w))
  if (!game.holds!(r, s)) step(w, s, keys)
  game.step(r, s, w, keys)
  // His springs want to see each of his ticks, or nearly.
  if (t % 6) continue
  const f = face()
  if (!f) continue
  all.push(f)
  if (t % 360 === 0) {
    tour.push(f)
    if (v) console.log(String(t / 360).padStart(3), f.says.padEnd(12), f.laughs ? 'laughs' : f.plain ? 'plain ' : '      ', `eyes ${f.off.toFixed(0)} degrees off us`)
  }
}
const share = (list: readonly Face[], is: (f: Face) => boolean): string => `${((list.filter(is).length / Math.max(1, list.length)) * 100).toFixed(0)}%`
const many = new Map<string, number>()
for (const f of all) many.set(f.says, (many.get(f.says) ?? 0) + 1)
console.log(`${tour.length} pictures of the tour: ${tour.filter((f) => f.plain).length} plain, ${tour.filter((f) => f.laughs).length} laughing, eyes on us in ${tour.filter((f) => f.off < 12).length}`)
// One set of forty-four is a throw of dice: so the others as well that lie between them, a second apart.
const sets = Array.from({ length: 6 }, (_, k) => all.filter((_, i) => i % 60 === k * 10 + 9)), of = (is: (f: Face) => boolean): string => sets.map((a) => a.filter(is).length).join(' ')
console.log(`six such sets, a second apart: plain ${of((f) => f.plain)}; laughing ${of((f) => f.laughs)}`)
console.log(`all the time: plain ${share(all, (f) => f.plain)}, laughing ${share(all, (f) => f.laughs)}, eyes on us ${share(all, (f) => f.off < 12)}`)
console.log([...many].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${((n / all.length) * 100).toFixed(0)}%`).join(' · '))
