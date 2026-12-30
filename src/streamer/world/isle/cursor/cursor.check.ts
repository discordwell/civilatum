// The autopilot rolls, and the arrow comes by: what it does and when, whether everything is back in the end, and what it costs. Not a test: numbers to look at.
//
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/cursor/cursor.check.ts [minutes] [seed] [hats]
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { State } from '../../types'
import { cursor, cursorOf } from './index'
import { climbOf } from '../../places/heap/gate'

const [minutes = '20', seed = '1', hats = '3'] = process.argv.slice(2)
const w = buildNow(bigCheese.map)
const s = create(w, { seed: Number(seed), ride: 'wheel', found: ['party', 'crown', 'duck', 'bowl', 'lamp', 'viking'].slice(0, Number(hats)) })
s.auto = true
const r = bigCheese.begin(s, w, 0)
s.game = r
const me = cursorOf(s)!
let cost = 0
const real = cursor.step
cursor.step = (a, b, c) => {
  const t = performance.now()
  real(a, b, c)
  cost += performance.now() - t
}
let [was, busy, slowest, whole, falls] = ['', 0, 0, 0, 0]
const all: string[] = [], gone = new Map<string, number>()
let longest = 0
const N = Number(minutes) * 3600
for (let i = 0; i < N; i++) {
  const t0 = performance.now()
  const input = bigCheese.input!(r, s, w, bigCheese.bot(r, s, w))
  step(w, s, input)
  bigCheese.step(r, s, w, input)
  const took = performance.now() - t0
  whole += took
  slowest = Math.max(slowest, took)
  if (s.moments.some((m) => m.tick === s.tick && m.kind === 'nothing')) falls++
  if (me.play || me.boxes.length || me.glass) busy++
  const now = me.play ? `${me.play.kind}@${me.play.since}` : ''
  if (now && now !== was) {
    all.push(me.play!.kind)
    const bad = s.inside ? 'IN A MACHINE' : climbOf(s) ? 'IN THE CLIMB' : s.tick < 3600 ? 'IN THE FIRST MINUTE' : ''
    console.log((s.tick / 3600).toFixed(1).padStart(5), 'min', me.play!.kind.padEnd(7), s.place ?? 'between', `v ${s.ride.v.toFixed(1)}`, bad, all.at(-1) === all.at(-2) ? 'TWICE IN A ROW' : '')
  }
  was = now
  for (const c of s.cuts ?? []) if (c.gone && !gone.has(c.id)) gone.set(c.id, s.tick)
  for (const [id, since] of gone) if (!s.cuts?.some((c) => c.id === id)) {
    longest = Math.max(longest, (s.tick - since) / 60)
    gone.delete(id)
  }
}
const left = (x: State): string => JSON.stringify({ cuts: x.cuts?.length ?? 0, rings: x.rings?.length ?? 0, things: me.things.length, menu: !!me.menu, held: x.loose.filter((l) => l.held).length, fallen: !!x.fall })
console.log('left behind', left(s), '| longest away', longest.toFixed(1), 's | through a hole', falls, '| busy', ((busy / N) * 100).toFixed(1), '% | its own time', ((cost / N) * 1000).toFixed(0), 'us a tick, while busy', ((cost / Math.max(1, busy)) * 1000).toFixed(0), 'us | a whole tick', (whole / N).toFixed(3), 'ms, slowest', slowest.toFixed(1))
