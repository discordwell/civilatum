// The live screen alone, on any fixture: `?game=streamer&only=ui-live&fixture=<fresh|morning|midRun|lateRun|summary|
// won|floored|agents|playtest>`.
// A fixture before its stream goes live at 0:00. The state holds still unless `&run=1`, so a screenshot or a check sees the
// same thing every time; the mouse and the keys still act on it. `&panes=all` adds every pane a run can have (the
// Roblox window and terminals 2 to 4), for checking crowded layouts.
import { useEffect } from 'react'
import { addPane } from '../../sim/systems/desk'
import type { PaneId } from '../../sim/systems/desk/types'
import { installKeys } from '../keys'
import { Root } from '../Root'
import { act, getState, refresh, startTicker } from '../store'
import { query } from '../url'
import { LiveScreen } from './LiveScreen'

const EVERY_LATER_PANE: PaneId[] = ['roblox', 'term:2', 'term:3', 'term:4']

function setUp(): void {
  const q = query()
  const s = getState()
  if (q.get('panes') === 'all') for (const p of EVERY_LATER_PANE) addPane(s, p)
  if (s.clock.phase === 'offline') act({ type: 'clock/goLive' })
  refresh()
}
setUp()

export default function LivePart() {
  useEffect(() => installKeys(), [])
  useEffect(() => (query().get('run') === '1' ? startTicker() : undefined), [])
  return (
    <Root>
      <LiveScreen />
    </Root>
  )
}
