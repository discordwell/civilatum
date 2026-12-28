// Chat's column: the stream's title, chat, what the mail and the next guest have put on the stream, and the Say box.
// Nothing ever covers it: private notices take a place at its top, in its flow. Before the first stream it is early, and
// some are here already.
import { memo } from 'react'
import type { GameState } from '../../sim/types'
import { Waiting } from '../opening/Waiting'
import { act } from '../store'
import { BodyBoundary } from '../windows/BodyBoundary'
import { DealRows } from '../windows/call/DealRows'
import { bodyFor } from '../windows/registry'
import { Num } from './AltKeys'
import { SayRow } from './SayRow'
import { keepsKeys } from './StreamView'
import { TitleRow } from './TitleRow'
import { Toasts } from './Toasts'

const Body = memo(function Body({ focused }: { focused: boolean }) {
  const Chat = bodyFor('chat')
  return (
    <BodyBoundary label="chat">
      <Chat pane="chat" form="whole" onAir={false} focused={focused} />
    </BodyBoundary>
  )
})

export function ChatColumn({ s }: { s: GameState }) {
  const focused = s.desk.focus === 'chat'
  return (
    <aside
      className={`sm-chat-col${focused ? ' focus' : ''}`}
      data-pane="chat"
      onPointerDownCapture={(e) => {
        // A press on a control that answers in place (an ask's reply) leaves the keys with the game being played.
        if (!focused && !keepsKeys(e.target)) act({ type: 'desk/focus', pane: 'chat' })
      }}
    >
      <TitleRow />
      <Toasts />
      <div className="sm-chat-body">
        {s.clock.day === 1 && <Waiting live={s.clock.phase === 'live'} lines={s.chat.log.length} />}
        <Body focused={focused} />
      </div>
      <DealRows s={s} />
      <SayRow focused={focused} />
      <Num pane="chat" />
    </aside>
  )
}
