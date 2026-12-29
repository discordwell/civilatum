// tsx src/streamer/world/isle/tour.check.ts [minutes] [seed]: the autopilot goes round. Which leg took how long, his saves and falls, and the longest stretch
// in which nothing happened.
import { buildNow } from '../land/build'
import { bigCheese } from '../games/bigCheese'
import { create, step } from '../ride'

const [minutes, seed] = [Number(process.argv[2] ?? 10), Number(process.argv[3] ?? 0)]
const w = buildNow(bigCheese.map)
const s = create(w, { seed, ride: 'wheel' })
const r = bigCheese.begin(s, w, 0)
s.game = r
const count: Record<string, number> = {}
let [leg, since, last, dull, dullAt, lost] = ['', 0, 0, 0, 0, 0]
const spent: string[] = []
let where = ''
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
  if (r.tour!.k !== lost && s.tick - r.tour!.since === 480) console.log('slow at', s.ride.at.map((v) => v.toFixed(0)).join(' '), 'leg', now, 'k', (lost = r.tour!.k))
}
console.log(spent.slice(1).join(' | '))
console.log(Object.entries(count).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '))
console.log(`${minutes} min: ${count.fall ?? 0} falls, ${count.save ?? 0} saves; nothing for ${(dull / 60).toFixed(0)} s from ${(dullAt / 60).toFixed(0)} s on`)
