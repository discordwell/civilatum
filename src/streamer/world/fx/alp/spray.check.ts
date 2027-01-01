// tsx src/streamer/world/fx/alp/spray.check.ts [seconds] [seed]: the autopilot rides the alp, and this says what he throws up there: how many of each at once at the most, how much of each ground, and what it costs of our own time in a tick.
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import { pilot } from '../../land/pilot'
import { throwsOn, thrownOf } from '.'

const [seconds = '60', seed = '1'] = process.argv.slice(2), w = buildNow(MAPS.alp!)
const spot = process.env.AT, s = create(w, { seed: +seed, ride: 'wheel', at: w.spots[spot ?? 'yard.view']! }), hands = pilot()
const had: Record<string, number> = {}, most: Record<string, number> = {}, times: number[] = []
for (let i = 0; i < +seconds * 60; i++) {
  step(w, s, hands(w, s))
  const from = performance.now()
  throwsOn(w, s)
  times.push(performance.now() - from)
  const t = thrownOf(s)!
  for (const [name, r] of Object.entries({ drops: t.drops, skins: t.skins[0], softs: t.softs, bits: t.bits, marks: t.marks })) {
    let now = 0
    // Where each says how long it goes: a skin for 0.62 s (draw/alp/splash.ts).
    const lives = { drops: 7, skins: -1, softs: 7, bits: 11, marks: 14 }[name]!
    for (let k = 0; k < Math.min(r.n, r.most); k++) { const o = k * r.each, age = (s.tick - r.data[o + 3]!) / 60; if (age >= 0 && age < (lives < 0 ? 0.62 : r.data[o + lives]!)) now++ }
    most[name] = Math.max(most[name] ?? 0, now)
    had[name] = r.n
  }
}
times.sort((a, b) => a - b)
console.log('in all', had, 'at once at the most', most, `ms a tick: middle ${times[times.length >> 1]!.toFixed(3)}, 99 of 100 under ${times[Math.floor(times.length * 0.99)]!.toFixed(3)}`)
