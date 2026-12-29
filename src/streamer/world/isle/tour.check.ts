// tsx src/streamer/world/isle/tour.check.ts [minutes] [seed]: the autopilot goes round. Which leg took how long, his saves and falls, and the longest stretch
// in which nothing happened, and where he has pushed for five seconds and not come away.
import { buildNow } from '../land/build'
import { bigCheese } from '../games/bigCheese'
import { create, step } from '../ride'
import type { V3 } from '../types'

const [minutes, seed] = [Number(process.argv[2] ?? 10), Number(process.argv[3] ?? 0)]
const w = buildNow(bigCheese.map)
const s = create(w, { seed, ride: 'wheel' })
const r = bigCheese.begin(s, w, 0)
s.game = r
const count: Record<string, number> = {}
let [leg, since, last, dull, dullAt, lost] = ['', 0, 0, 0, 0, 0]
const spent: string[] = []
let where = ''
let [stood, from]: [number, V3] = [0, s.ride.at]
let [vain, lifted, over]: [number, number, V3] = [0, 0, s.ride.at]
const jams: Record<string, number> = {}
for (let i = 0; i < minutes * 3600; i++) {
  step(w, s, bigCheese.bot(r, s, w))
  bigCheese.step(r, s, w, {})
  const now = `${r.tour!.round}.${r.tour!.leg}`
  if (now !== leg) {
    spent.push(`${leg} ${((i - since) / 60).toFixed(0)} s`)
    ;[leg, since] = [now, i]
  }
  for (const m of s.moments) if (m.tick === s.tick || (m.tick === s.tick - 1 && /antic|shows/.test(m.kind))) {
    count[m.kind] = (count[m.kind] ?? 0) + 1
    if (m.kind === 'lost') console.log('lost at', s.ride.at.map((v) => v.toFixed(0)).join(' '), 'leg', now, 'k', r.tour!.k)
    if (m.weight >= 2) {
      if (i - last > 600) console.log(`dull for ${((i - last) / 60).toFixed(0)} s, from ${where} to ${s.ride.at.map((v) => v.toFixed(0)).join(' ')}, leg ${now}, then ${m.kind}`)
      if (i - last > dull) [dull, dullAt] = [i - last, last]
      last = i
      where = s.ride.at.map((v) => v.toFixed(0)).join(' ')
    }
  }
  // He has given up, and comes down out of the sky somewhere else.
  if (s.held === 'sky' && over[1] < 200 && s.ride.at[1] > over[1] + 60) console.log('lifted out at', over.map((v) => v.toFixed(0)).join(' '), 'leg', now, 'tick', i, ++lifted)
  over = s.ride.at
  // He pushes, and something is in the way.
  if (s.ride.kind === 'wheel' && s.ride.stuck > 30) {
    vain++
    const at = `${s.place ?? 'ring'} ${[0, 2].map((k) => Math.round(s.ride.at[k] / 6) * 6).join(' ')}`
    jams[at] = (jams[at] ?? 0) + 1
  }
  // Neither a view nor a hat keeps him there, and nobody has him in his hands.
  if (Math.hypot(s.ride.at[0] - from[0], s.ride.at[2] - from[2]) > 1.6 || r.tour!.cue || r.tour!.play.gaze || s.held || r.paint.now) [stood, from] = [i, s.ride.at]
  else if (i - stood === 300) console.log('stuck at', s.ride.at.map((v) => v.toFixed(1)).join(' '), 'leg', now, 'k', r.tour!.k, 'tick', i)
  if (r.tour!.k !== lost && s.tick - r.tour!.since === 480) console.log('slow at', s.ride.at.map((v) => v.toFixed(0)).join(' '), 'leg', now, 'k', (lost = r.tour!.k))
}
console.log(spent.slice(1).join(' | '))
console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '))
console.log(`${minutes} min: ${count.fall ?? 0} falls, ${count.save ?? 0} saves; lifted out ${lifted} times; nothing for ${(dull / 60).toFixed(0)} s from ${(dullAt / 60).toFixed(0)} s on`)
console.log(`pushes in vain for ${(vain / 60).toFixed(0)} s: ${Object.entries(jams).filter(([, n]) => n > 60).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${(n / 60).toFixed(0)}`).join(', ')}`)
