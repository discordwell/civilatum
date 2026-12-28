// The mail alone, open as a letter as in the work row and on the stream, on a live stream with a morning's mail and a few
// arrivals: `?game=streamer&only=ui-windows-inbox`. It plays: the clock runs, the keys work while it has focus.
// `&open=<mail id>` opens that mail; `&typed=<n>` types n characters of its reply.
import { useEffect } from 'react'
import { createGame, dispatch } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { installKeys } from '../../keys'
import { Root } from '../../Root'
import { loadState, startTicker, useGame } from '../../store'
import { Sample } from '../../desk/Sample'
import { Letter } from './Letter'

const q = new URLSearchParams(location.search)

function setUp(): GameState {
  const s = createGame(Number(q.get('seed')) || 11)
  s.clock.day = 4
  s.audience.inputs.tier = 3
  dispatch(s, { type: 'clock/goLive' })
  s.clock.sec = 150
  const ids = ['fan-grandma', 'scam-billion-tokens', 'throne-seat', 'twitch-payout', 'invite-trq212']
  ids.forEach((id, i) => deliver(s, id, s.clock.sec - 40 + i * 9))
  const open = s.inbox.mail.find((m) => m.def === (q.get('open') ?? 'invite-trq212'))!
  dispatch(s, { type: 'inbox/open', id: open.id })
  dispatch(s, { type: 'inbox/type', keys: Math.ceil(Number(q.get('typed') ?? 0) / 3) })
  dispatch(s, { type: 'desk/focus', pane: 'inbox' })
  return s
}

export default function InboxPart() {
  const s = useGame()
  useEffect(() => {
    loadState(setUp())
    const stop = startTicker()
    const keys = installKeys()
    return () => {
      stop()
      keys()
    }
  }, [])
  return (
    <Root>
      <div className="sm-screen" style={{ padding: 24, display: 'flex', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ position: 'relative', display: 'grid', width: '46%', height: 'var(--row)' }}>
          <Letter s={s} />
        </div>
        <Sample pane="inbox" form="half" />
      </div>
    </Root>
  )
}
