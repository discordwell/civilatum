// tsx src/streamer/world/alp/stuffs.check.ts [part/of]     0/4, 1/4, 2/4 and 3/4 side by side: half a minute
// Who on the alp is made of what, and whether the program he is drawn with knows that stuff. Each of the alp's programs can do what is there and no more (draw/alp/kin.ts, draw/alp/land.ts, draw/toys.ts): whoever brings something new of the
// island's sees here that it is painted like something matt. From every spot somebody rolls off for four seconds, at four hours of the day, with half of the hats on his head, and every fourth of them has
// rung all bells already; what moves is asked every third of a second. Of what figures are made says draw/branches.test.ts.
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { familyOf, REST, WOODS } from '../draw/alp/families'
import { KNOWS } from '../draw/alp/kin'
import { FLOOR_KNOWS } from '../draw/alp/land'
import { shotOf, viewOf } from '../draw/eye'
import { EARLY, FLOORS, paintwork } from '../draw/paintwork'
import { shaped } from '../draw/shapes'
import { skinned } from '../draw/skin'
import { oneOf } from '../draw/troupe'
import { game } from '../games/alp'
import { MARK } from '../hero/bones'
import { buildNow } from '../land/build'
import { unpacked } from '../land/blocks'
import { Moving } from '../land/kept'
import { live } from '../land/stage'
import { create, eyeOf, step } from '../ride'
import { STUFF } from '../types'
import { TWELVE } from './bells'
import { alpHats } from './hats/index'
import { ALP } from './stuff'

const [part, of] = (process.argv[2] ?? '0/1').split('/').map(Number) as [number, number], w = buildNow(game.map)
const nameOf = (k: number): string => [...Object.entries(ALP), ...Object.entries(STUFF)].find(([, n]) => n === k)?.[0] ?? `${k}`
/** Of whom it is, by what draws it. */
const all = { rest: new Map<number, Set<string>>(), live: new Map<number, Set<string>>(), his: new Map<number, Set<string>>() }
const add = (to: keyof typeof all, k: number, who: string): void => void (all[to].get(k) ?? all[to].set(k, new Set()).get(k)!).add(who)
const figures = { live: new Set<string>(), his: new Set<string>() }
let others = 0

// What stands still, and crowds. `whole`: all of it goes with the rest, whatever it is of (still.ts: a crowd, or a shape of which a part throws no shadow); and of the wood that knows nothing.
const lost = new Map<number, Set<string>>()
const read = (d: ArrayLike<number>, n: number, who: string, whole = false, from = 0): void => {
  for (let i = from * FLOATS + 9; i < (from + n) * FLOATS; i += FLOATS) {
    const k = d[i]!, family = familyOf[k]
    if (family === REST) add('rest', k, who)
    else if (whole && family === WOODS) (lost.get(k) ?? lost.set(k, new Set()).get(k)!).add(who)
  }
}
if (!part) {
  for (const b of w.blocks) read(unpacked(b), b.n, `in ${w.map.places[b.place]?.id ?? 'the open'}`)
  for (const prop of new Set([...w.copies.map((c) => c.prop), ...w.loose.map((l) => l.kind)])) {
    const s = new Sink(), making = shaped(s, prop, [])
    let made = making.next()
    while (!made.done) made = making.next()
    for (const { first, n, solid, and } of made.value.shapes) read(s.data, n, prop.id, !!and || solid !== n, first)
  }
}
// What moves: whoever has no bones, and the figures by their names.
const sink = new Moving()
function look(d: Float32Array, from: number, to: number, who: 'live' | 'his', name: string): void {
  for (let i = from; i < to;) {
    const k = d[i + FLOATS - 1]!, one = k <= MARK ? oneOf(d, i) : null, skin = k <= MARK && !one ? skinned(d, i) : null
    if (one) figures[who].add(one.it.id)
    else if (skin) others += +(who === 'live')
    else add(who, k, name)
    i += one?.long ?? skin?.long ?? 3 * FLOATS
  }
}
for (const [n, spot] of Object.keys(w.spots).entries()) {
  if (n % of !== part) continue
  const s = create(w, { seed: n + 1, ride: 'wheel', at: w.spots[spot]!, found: alpHats.filter((_, i) => i % 2 === n % 2).map((h) => h.id) })
  const r = (s.game = game.begin(s, w, 0, n % 4 === 2 ? { bells: [...TWELVE], hour: 0.7, at: [...w.spots[spot]!.at, w.spots[spot]!.yaw] } : undefined))
  r.hour = [0, 0.35, 0.7, 1][n % 4]!
  for (let i = 1; i <= 240; i++) {
    const keys = game.input!(r, s, w, { drive: n % 3 === 2 ? 0 : 1, lean: i % 200 > 150 ? 1 : 0, jump: i % 170 > 160, squeak: i % 97 === 0 })
    if (!game.holds!(r, s)) step(w, s, keys)
    game.step(r, s, w, keys)
    if (i % 20) continue
    for (const a of w.actors) if (a.copies && s.cast[a.id] !== undefined) for (const c of a.copies(s.cast[a.id] as never)) { const q = new Sink(); c.prop.draw(q); read(q.data, q.n / FLOATS, `${a.id}, a crowd`, true) }
    const eye = eyeOf(w, s, 16 / 9), shot = shotOf(eye, viewOf(eye, 16 / 9), 1054, 593)
    const hero = live(sink, w, s, shot, (q, st, sh) => game.draw!(r, q, st, w, sh), (q, st, sh) => game.hero!(r, q, st, w, sh), 'alp') * FLOATS
    look(sink.data, 0, hero, 'live', `at ${spot}`)
    for (const it of sink.kept) look(it.data, 0, it.n, 'live', `at ${spot}`)
    look(sink.data, hero, sink.n, 'his', `at ${spot}`)
  }
}

let wrong = 0
for (const [who, stuffs] of Object.entries(all) as [keyof typeof all, Map<number, Set<string>>][]) for (const [k, by] of [...stuffs].sort((a, b) => a[0] - b[0])) {
  const knows = k >= 50 ? who !== 'live' || !(KNOWS.neverLive as readonly number[]).includes(k) : (KNOWS[who] as readonly number[]).includes(k)
  if (!knows) wrong++
  console.log(`${knows ? ' ' : '!'} ${who.padEnd(5)} ${nameOf(k).padEnd(9)} ${[...by].slice(0, 6).join(', ')}${by.size > 6 ? ` and ${by.size - 6} more` : ''}${knows ? '' : '   ITS PROGRAM DOES NOT KNOW IT'}`)
}
for (const [k, by] of lost) console.log(`! rest  ${nameOf(k).padEnd(9)} ${[...by].slice(0, 6).join(', ')}   OF THE WOOD, AND DRAWN WITH THE REST`, wrong++)
console.log(`  figures ${[...figures.live].sort().join(', ')}; on him ${[...figures.his].sort().join(', ')}`)
if (others) console.log(`! ${others} times there was somebody else of his kind, and his program knows only him`, wrong++)
if (!part) {
  const work = paintwork(w)
  let it = work.next()
  while (!it.done) it = work.next()
  const floors = new Set<string>()
  for (let i = 3; i < it.value.floors.length; i += 4) floors.add(FLOORS[it.value.floors[i]! % EARLY]!)
  const lost = [...floors].filter((f) => !(FLOOR_KNOWS as readonly string[]).includes(f))
  wrong += lost.length
  console.log(`${lost.length ? '!' : ' '} ground ${[...floors].join(', ')}${lost.length ? `   NOBODY PAINTS ${lost.join(', ')}` : ''}`)
}
console.log(wrong ? `${wrong} that nobody knows` : 'every program knows what it draws')
process.exitCode = +!!wrong
