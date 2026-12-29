// tsx src/streamer/world/games/flipLot/people.check.ts [bot|beginner|average]: three kinds of people play until they have their three tens: how long it takes them, and how many evenings.
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { rules as game } from './rules'
import { bot } from './bot'
import { flying } from './out'
import type { Evening } from './state'
import type { Input } from '../../types'
const only = process.argv[2]
for (const [name, plays] of Object.entries({
  bot: null,
  // Holds W, steers roughly where the bot would with 0.4 s delay, never presses Space.
  beginner: 'w', average: 'space',
})) for (const level of [0, 1, 2, 3, 4]) {
  if (only && !name.includes(only)) continue
  const w = buildNow(game.maps!(level))
  const out: string[] = []
  for (const seed of [1, 2, 3]) {
    const s = create(w, { ride: 'stunt', seed })
    s.game = game.begin(s, w, level)
    const r = s.game as Evening
    let dice = seed * 7919
    const roll = () => ((dice = (dice * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff)
    const old: Input[] = []
    let t = 0, best = 0, off = 0
    for (; t < 60 * 700 && r.phase !== 'won'; t++) {
      if (r.phase === 'title' && r.age === 60) game.key!(r, 'w', s, w)
      const good = bot(r, s, w)
      old.push(good)
      let key: Input = good
      if (plays) {
        const late = old[Math.max(0, old.length - (plays === 'w' ? 24 : 14))]
        if (t % 40 === 0) off = (roll() - 0.5) * (plays === 'w' ? 0.7 : 0.35)
        key = { drive: plays === 'w' ? ((late.drive ?? 0) < 0 ? -1 : 1) : late.drive, lean: Math.max(-1, Math.min(1, (late.lean ?? 0) + off)), jump: plays === 'w' ? false : late.jump }
        if (flying(s) && plays === 'w') key = { drive: 1 }
      }
      const k = game.input!(r, s, w, key)
      const was = s.ride.at, high = s.ride.air
      if (!game.holds!(r, s)) step(w, s, k)
      game.step(r, s, w, k)
      if (process.env.STUCK && !high && s.moments.some((m) => m.tick === s.tick && m.kind === 'sky')) console.log(`   stuck at ${was.map((v) => v.toFixed(1)).join(' ')}, facing ${s.ride.yaw.toFixed(1)}`)
      if (process.env.TRACE === `${level}.${seed}` && t % 120 === 0) console.log(`   ${(t / 60).toFixed(0)} s ${r.phase} evening ${r.round + 1} left ${(r.left ?? 0).toFixed(0)} total ${r.total}: ${s.ride.at.map((v) => v.toFixed(0)).join(' ')} v ${s.ride.v.toFixed(1)} yaw ${s.ride.yaw.toFixed(1)} ${s.fall ? 'falls' : ''}${s.held ? ` held ${s.held}` : ''}${s.rail ? ' rail' : ''} keys ${JSON.stringify(k)} ${r.last?.points ?? ''}`)
      if (r.last) best = Math.max(best, r.last.points)
    }
    out.push(`${(t / 60).toFixed(0)} s, evening ${r.round + 1}, best ${best}${r.phase === 'won' ? '' : ` NOT WON: ${r.total} of ${r.target}, ${r.wish} ${r.seen}, he is at ${s.ride.at.map((v) => v.toFixed(0)).join(' ')}`}`)
  }
  console.log(`${name} level ${level}: ${out.join(' | ')}`)
}
