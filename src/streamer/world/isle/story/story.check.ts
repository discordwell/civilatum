// tsx src/streamer/world/isle/story/story.check.ts [minutes] [seed]: the autopilot goes round, and every half minute he has a new hat or has brought somebody home, until there is nothing left.
// When the window came, why then and not before, where he was, and what the arrow did with it; and whether it ever came where it must not.
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { LiftMe } from '../lift'
import { liftsOf } from '../lift'
import { atEase, offView, storyOf } from './story'

const [minutes, seed] = [Number(process.argv[2] ?? 20), Number(process.argv[3] ?? 0)]
const w = buildNow(bigCheese.map)
const s = create(w, { seed, ride: 'wheel' })
const r = bigCheese.begin(s, w, 0)
s.game = r
const hats = [...new Set(w.hats.map((h) => h.hat))], home = liftsOf(w).map((l) => l.id).filter((id) => !id.startsWith('stowaway'))
const time = (t: number): string => `${Math.floor(t / 3600)}:${String(Math.floor(t / 60) % 60).padStart(2, '0')}`
let news: string[] = [], last = -1e9, bad = 0, first = 0
let spent = 0, most = 0
const why: Record<string, number> = {}
console.log('at     gap    what is new                              waited  where            v   off  what it does  what it says')
for (let i = 0; i < minutes * 3600; i++) {
  if (i % 1800 === 1799) {
    const hat = hats.find((h) => !s.found.includes(h)), who = home.find((id) => (s.cast[id] as LiftMe | undefined)?.does !== 'there')
    // Two hats, then somebody.
    if (hat && (i / 1800) % 3 > 1) s.found.push(hat), news.push(hat)
    else if (who && s.cast[who]) Object.assign(s.cast[who] as LiftMe, { does: 'there', since: s.tick, auto: false }), news.push(who)
    first ||= s.tick
  }
  const keys = bigCheese.bot(r, s, w), had = storyOf(s)?.show
  step(w, s, keys)
  if (keys.drive !== undefined && s.input.drive !== keys.drive) bad++, console.log('his keys were not his', time(s.tick))
  const t0 = performance.now()
  bigCheese.step(r, s, w, {})
  const cost = performance.now() - t0
  spent += cost
  most = Math.max(most, cost)
  const me = storyOf(s)!
  if (me.news && !me.show && s.tick > me.last + 9000 && s.tick > me.news + 150 && !atEase(s, w)) {
    const k = s.fall ? 'falls' : s.held ? 'held' : s.rail ? 'on a rail' : s.ride.air ? 'in the air' : Math.hypot(s.ride.at[0], s.ride.at[2]) < 118 ? 'on the mountain' : 'over a drop or busy'
    why[k] = (why[k] ?? 0) + 1
  }
  if (!me.show || had) continue
  if (s.tick - last < 7200 || s.held || s.fall || s.rail) bad++, console.log('it must not come here')
  const { at, v } = s.ride
  console.log(`${time(s.tick).padEnd(6)} ${last > 0 ? time(s.tick - last).padEnd(6) : 'first '} ${news.join(' ').slice(0, 40).padEnd(40)} ${first ? `${((s.tick - first) / 60).toFixed(0)} s`.padEnd(7) : '       '} ${`${s.place ?? 'ring'} ${at[0].toFixed(0)} ${at[2].toFixed(0)}`.padEnd(16)} ${v.toFixed(1).padStart(4)} ${offView(s).toFixed(1).padStart(4)}  ${me.show.how.padEnd(12)}  ${me.show.text}`)
  last = s.tick
  news = []
  first = 0
}
console.log(`${minutes} minutes: ${bad} times where it must not. It waited for a better moment because: ${Object.entries(why).map(([k, n]) => `${k} ${(n / 60).toFixed(0)} s`).join(', ')}`)
console.log(`all of the game's own rules: ${(spent / (minutes * 3600)).toFixed(3)} ms a tick, at most ${most.toFixed(1)}`)
