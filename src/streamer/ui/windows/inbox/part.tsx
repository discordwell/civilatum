// The inbox alone, at its opening size (6x7) and its smallest (5x4), on a live stream with a morning's mail and a few
// arrivals: `?game=streamer&only=ui-windows-inbox`. It plays: the clock runs, the keys work while it has focus.
// `&open=<mail id>` opens that mail; `&typed=<n>` types n characters of its reply.
import { useEffect } from 'react'
import { createGame, dispatch } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { installKeys } from '../../keys'
import { paneTitle } from '../../panes'
import { Root } from '../../Root'
import { loadState, startTicker, useGame } from '../../store'
import InboxBody from './body'
import '../../desk/desk.css'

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

function Window({ w, h }: { w: number; h: number }) {
  const s = useGame()
  return (
    <div
      className="sm-win-slot"
      data-pane="inbox"
      style={{ position: 'relative', width: 118 * w - 8, height: 104 * h - 8 }}
    >
      <section className={`sm-win${s.desk.focus === 'inbox' ? ' focus' : ''}`}>
        <header className="sm-win-bar">
          <span className="sm-win-title">
            {paneTitle('inbox', s).title}<small>{paneTitle('inbox', s).sub}</small>
          </span>
        </header>
        <div className="sm-win-body">
          <InboxBody pane="inbox" cells={{ w, h }} onAir={false} focused={s.desk.focus === 'inbox'} />
        </div>
      </section>
    </div>
  )
}

export default function InboxPart() {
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
        <Window w={6} h={7} />
        <Window w={5} h={4} />
      </div>
    </Root>
  )
}
