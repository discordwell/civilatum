// The bench on its own: `?game=streamer&only=ui-bench&fixture=<fresh|bench>&kit=<none|day6|all>`. kit grants what
// earlier days would have bought (day6: the agents fixture's cards, straps and cap; all: everything up to the Exo Rig
// and the Conductor), as the shop would through grant() and mods/buy.
import { useEffect } from 'react'
import { buildTo } from '../../sim/systems/build'
import { UNLOCKS, grant } from '../../sim/systems/agents'
import type { UnlockId } from '../../sim/systems/agents'
import { drainOutbox } from '../../sim/core'
import { Root } from '../Root'
import { act, getState, refresh, startTicker } from '../store'
import { query } from '../url'
import { BenchScreen } from './BenchScreen'
import { SECTIONS } from './sections'

const DAY6: UnlockId[] = ['planner', 'tester', 'judge', 'swarm', 'climbing', 'chestRig', 'harness2', 'harness3']

function setUp(): void {
  const s = getState()
  drainOutbox(s)
  const kit = query().get('kit')
  if (kit === 'all') {
    buildTo(s, Math.max(s.build.points, 4_600)) // every card's build reached
    for (const u of UNLOCKS) grant(s, u.id)
    s.mods.owned = ['workers8', 'workers16', 'workers32', 'caching']
  } else if (kit === 'day6') {
    for (const id of DAY6) grant(s, id)
    s.mods.owned = ['workers8']
  }
  if (kit) s.agents.harnesses.forEach((h, i) => act({ type: 'agents/spell', harness: i + 1, spell: h.spell, preset: true }))
  refresh()
}
setUp()

export default function BenchPart() {
  useEffect(() => startTicker(), [])
  if (getState().clock.phase !== 'bench') return <p style={{ color: '#fff', padding: 24 }}>This fixture is not on the bench.</p>
  return (
    <Root>
      <BenchScreen sections={SECTIONS} />
    </Root>
  )
}
