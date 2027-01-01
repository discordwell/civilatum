// tsx src/streamer/world/games/alp/tour.check.ts [seconds] [seeds] [v]
// What one sees of the alp while nobody plays: the autopilot rides from the cellar on, as in the game window of the stream after Publish. Where it is and when, which bells ring, who rides along, and how much of its way it has ridden before.
import { bellsOf } from '../../alp/bells'
import { liftsOf } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { State, V3 } from '../../types'
import { game, type Rules } from '.'

const [seconds = '200', seeds = '3', v] = process.argv.slice(2), w = buildNow(game.map), clock = (t: number): string => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`
/** What there is to see, and from how near one has seen it. */
const SIGHTS: Readonly<Record<string, readonly [x: number, z: number, near: number]>> = { edge: [4, 200, 26], garden: [158, 100, 45], brook: [214, 10, 34], fall: [176, -240, 40], rocks: [132, -290, 45], cow: [-14, -214, 34], wood: [-190, -200, 60], tree: [-182, -22, 40], hives: [-176, 20, 26], hens: [-152, 95, 40], ridge: [0, 20, 62] }
for (let seed = Number(process.env.FIRST ?? 1); seed < Number(process.env.FIRST ?? 1) + Number(seeds); seed++) {
  const s: State = create(w, { seed, ride: 'wheel' }), r = (s.game = game.begin(s, w, 0)) as Rules, been = new Map<string, number>(), cells = new Map<string, number>(), tells: string[] = []
  let [metres, twice, falls, slow]: number[] = [0, 0, 0, 0], last: V3 = s.ride.at, on = ''
  for (let t = 0; t < Number(seconds) * 60; t++) {
    const k = game.input!(r, s, w, game.bot(r, s, w))
    step(w, s, k)
    game.step(r, s, w, k)
    const { at } = s.ride, gone = Math.min(1, Math.hypot(at[0] - last[0], at[2] - last[2]))
    metres += gone
    last = at
    if (gone < 0.03) slow += 1 / 60
    // The same twelve metres again, more than a quarter of a minute later.
    const c = `${Math.round(at[0] / 12)},${Math.round(at[2] / 12)}`, was = cells.get(c)
    if (was !== undefined && s.tick - was > 900 && s.tick - was < 1e6) twice += gone
    if (was === undefined || s.tick - was < 900) cells.set(c, s.tick)
    for (const [id, [x, z, near]] of Object.entries(SIGHTS)) if (!been.has(id) && Math.hypot(at[0] - x, at[2] - z) < near && (id !== 'ridge' || at[1] > 84)) been.set(id, s.tick)
    if (s.fall?.tick === s.tick) falls++
    for (const m of s.moments) if (m.tick === s.tick && ((m.kind === 'bell' && r.struck?.tick === s.tick && r.struck.first) || m.kind === 'lift-home')) tells.push(`${clock(s.tick)} ${m.kind === 'bell' ? 'bell' : 'home'} ${m.what}`)
    const rides = liftsOf(w).filter((a) => (s.cast[a.id] as { does?: string })?.does === 'rides').map((a) => a.id).join('+')
    if (rides !== on) { if (rides) tells.push(`${clock(s.tick)} with ${rides}`); on = rides }
    if (v && t % 300 === 0) console.log(clock(t), at.map(Math.round).join(), s.ride.v.toFixed(1), on)
  }
  console.log(`seed ${seed}: ${[...been].map(([id, t]) => `${id} ${clock(t)}`).join(' · ')}\n   ${tells.join(' · ')}\n   ${metres.toFixed(0)} m, ${((twice / metres) * 100).toFixed(0)} % of them where he had been, ${falls} falls, ${slow.toFixed(0)} s standing; not seen: ${Object.keys(SIGHTS).filter((id) => !been.has(id)).join(' ')}; bells ${bellsOf(w).filter((b) => r.bells.includes(b.bell.id)).length}`)
}
