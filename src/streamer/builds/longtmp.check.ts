import { createGame, dispatch, step } from '../sim/core'
import { buildTo, playtestInput, stamp } from '../sim/systems/build'
import { TIERS, MOUSE_FEATURES, CAR_FEATURES } from './ladder'
import { ENGINE } from './ladder'
import type { GameState } from '../sim/types'
for (const k of Object.keys(ENGINE) as (keyof typeof ENGINE)[]) ENGINE[k] = 'world'
/** A person who plays, talks two seconds of three, and looks pleased now and then. */
function day(points: number, how: 'endless' | 'rounds' | 'afk', talks: boolean) {
  const s: GameState = createGame(11)
  dispatch(s, { type: 'clock/skipTutorial' })
  buildTo(s, points)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'stream/senses', mic: 'level', camera: false } as never)
  dispatch(s, { type: 'desk/air', pane: 'roblox', zone: 'fill' })
  dispatch(s, { type: 'desk/focus', pane: 'roblox' })
  const out: number[] = []
  const had = s.money.balance
  let began = 0
  let last = 0
  while (s.clock.phase === 'live') {
    const now = s.clock.sec
    if (!s.build.playtest) { dispatch(s, { type: 'build/playtest' }); began = now }
    if (how !== 'afk' && now - last >= 0.5) { last = now; dispatch(s, { type: 'stream/played' }) }
    if (talks) dispatch(s, { type: 'stream/voice', speaking: now % 6 < 4, level: now % 6 < 4 ? 0.5 : 0.02, yell: false } as never)
    if (talks && Math.floor(now) % 20 === 0) dispatch(s, { type: 'stream/emote', expr: 'happy' } as never)
    if (how !== 'afk' && Math.floor(now * 10) % 250 === 0 && s.build.playtest) dispatch(s, { type: 'build/moment', moment: { kind: 'save', t: now - began, weight: 2 } })
    if (how === 'rounds' && s.build.playtest && now - began > 110) {
      dispatch(s, { type: 'build/moment', moment: { kind: 'goal', t: 110, weight: 5 } })
      const pt = s.build.playtest
      dispatch(s, { type: 'build/report', report: { tier: pt.tier, build: TIERS[pt.tier]!.build, seed: pt.seed, seconds: 113, endReason: 'goal', heldBy: null, goalReached: true, goalSec: 110, stamped: [], distance: 0, progress: { have: 3, need: 3 }, score: 0, falls: 0, longestFall: 0, bugs: [], moments: [] } })
    }
    step(s)
    if (Math.floor(now / 30) >= out.length) out.push(Math.round(s.audience.interest))
  }
  console.log(TIERS[s.build.tier]!.title.padEnd(18), how.padEnd(8), talks ? 'talks ' : 'silent', out.join(' ').padEnd(40), '$' + Math.round((s.money.balance - had) / 1000) + 'k', 'ended', s.clock.endedBy, 'fans', Math.round(s.audience.fans / 1000) + 'k')
}
for (const p of [350, 1500, 3500, 5000, 7500, 10000]) for (const how of ['endless', 'rounds', 'afk'] as const) day(p, how, how !== 'afk')
day(1500, 'endless', false)
