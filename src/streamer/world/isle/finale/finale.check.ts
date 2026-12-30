// Plays the finale from the moment he is out at the top until he stands on the button: finale.check.ts [skill | all] [how many seeds] [the first seed] [v: every phase]
// node node_modules/tsx/dist/cli.mjs src/streamer/world/isle/finale/finale.check.ts all 6
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import { HANDS, type Skill } from '../cursor/riders'
import { finaleOf } from '.'
import { finaleHands } from './hands'

const [who = 'all', n = '3', first = '1', loud] = process.argv.slice(2)
const w = buildNow(bigCheese.map)
const MOST = 60 * 300
for (const skill of (who === 'all' ? Object.keys(HANDS) : [who]) as Skill[]) for (let seed = Number(first); seed < Number(first) + Number(n); seed++) {
  const s = create(w, { seed, ride: 'wheel', found: ['box', 'party', 'tiny'].slice(0, seed % 4) })
  const r = (s.game = bigCheese.begin(s, w, 0, { beta: false, seen: ['plate'], brought: [], top: true })) as Rules
  const me = finaleOf(s)!, took: Record<string, number> = {}
  let [was, falls, slow, ms] = [me.phase as string | null, 0, 0, 0]
  const from = s.tick
  while (!r.end && s.tick - from < MOST) {
    const i = bigCheese.input!(r, s, w, finaleHands(s, skill)), t0 = performance.now()
    const fell = s.fall?.tick
    step(w, s, i)
    bigCheese.step(r, s, w, i)
    const dt = performance.now() - t0
    ms += dt
    slow = Math.max(slow, dt)
    if (s.fall && s.fall.tick !== fell && me.phase === 'climb') falls++
    took[String(me.phase)] = (took[String(me.phase)] ?? 0) + 1 / 60
    if (loud && me.phase !== was) console.log(`  ${((s.tick - from) / 60).toFixed(1).padStart(6)} s  ${me.phase}  at ${s.ride.at.map((v) => v.toFixed(0)).join(' ')}  u ${me.near[0].toFixed(0)}`)
    was = me.phase
    if (!s.ride.at.every(Number.isFinite)) throw new Error('lost')
  }
  const all = (s.tick - from) / 60
  console.log(`${skill.padEnd(8)} seed ${seed}  ${r.end ? `${all.toFixed(0).padStart(4)} s` : 'NOT THERE'}  down the glass ${me.slid}  thrown off ${me.thrown}  fell on it ${falls}  ${(ms / (s.tick - from)).toFixed(2)} ms a tick, most ${slow.toFixed(1)}  ${Object.entries(took).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(', ')}`)
}
