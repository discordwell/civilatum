// The mail alone, as a letter in the work row and on the stream, on a live stream with a few arrivals:
// `?game=streamer&only=ui-windows-inbox`. It plays: the clock runs, the keys work. `&open=<mail id>` opens that letter,
// `&typed=<n>` writes n characters of its reply, `&form=whole|wide|half|narrow` is its part of the stream, `&all=<n>`
// lays out every letter at the size it has in the work row, six at a time from the nth on, and `&stamps` every stamp.
import { useEffect } from 'react'
import { MAILS } from '../../../content/mail'
import { createGame, dispatch } from '../../../sim/core'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { useGrid } from '../../desk/grid'
import { installKeys } from '../../keys'
import { Root } from '../../Root'
import { loadState, startTicker, useGame } from '../../store'
import { Sample } from '../../desk/Sample'
import type { Form } from '../../desk/stream'
import { Letter } from './Letter'
import { Foot, Sheet } from './Sheet'
import { Stamp } from './signs'

const q = new URLSearchParams(location.search)
const FROM = q.has('all') ? Number(q.get('all')) : null
const SHOWN = 6
const SENDERS = [...new Map(MAILS.map((d) => [d.from.name, d])).values()]

function setUp(): GameState {
  const s = createGame(Number(q.get('seed')) || 11)
  s.clock.day = 4
  s.audience.inputs.tier = 3
  dispatch(s, { type: 'clock/goLive' })
  s.clock.sec = 150
  const first = q.get('open') ?? 'invite-trq212'
  const ids = FROM === null ? ['fan-grandma', 'scam-billion-tokens', 'throne-seat', 'twitch-payout'] : MAILS.slice(FROM, FROM + SHOWN).map((d) => d.id)
  ;[...ids.filter((id) => id !== first), ...(FROM === null ? [first] : [])].forEach((id, i) => deliver(s, id, s.clock.sec - 40 + i * 9))
  if (FROM !== null) return s
  dispatch(s, { type: 'inbox/open', id: s.inbox.mail.find((m) => m.def === first)!.id })
  dispatch(s, { type: 'inbox/type', keys: Math.ceil(Number(q.get('typed') ?? 0) / 3) })
  dispatch(s, { type: 'desk/focus', pane: 'inbox' })
  return s
}

export default function InboxPart() {
  const s = useGame()
  const g = useGrid()
  useEffect(() => {
    loadState(setUp())
    const stop = startTicker()
    const keys = installKeys()
    return () => {
      stop()
      keys()
    }
  }, [])
  const wide = Math.round((g.sw * 2) / 3)
  return (
    <Root>
      <div className="sm-screen" style={{ padding: 16, display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start', alignContent: 'flex-start' }}>
        {q.has('stamps') ? (
          SENDERS.map((d) => (
            <figure key={d.id} style={{ margin: 0, width: 112, ['--stamp' as string]: '96px' }}>
              <Stamp d={d} />
              {d.from.name}
            </figure>
          ))
        ) : FROM !== null ? (
          s.inbox.mail.map((m) => (
            <section key={m.id} className="sm-letter" style={{ width: wide, height: g.row, ['--n' as string]: 0 }}>
              <Sheet s={s} m={m}>
                <Foot s={s} m={m} take={() => {}} />
              </Sheet>
            </section>
          ))
        ) : (
          <>
            <div style={{ position: 'relative', display: 'grid', width: wide, height: 'var(--row)' }}>
              <Letter s={s} />
            </div>
            <Sample pane="inbox" form={(q.get('form') as Form | null) ?? 'half'} />
          </>
        )}
      </div>
    </Root>
  )
}
