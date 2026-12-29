// Chat's column: the stream's title, chat, what the mail and the next guest have put on the stream, and the Say box.
// Nothing ever covers it: private notices take a place at its top, in its flow. Before the first stream it is early, and
// some are here already.
import { memo, useEffect, useRef } from 'react'
import type { PointerEvent, RefObject } from 'react'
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

/** A hand is on its way for about so long, and so often one looks where the buttons stand, in ms. */
const ON_ITS_WAY = 350
const LOOKS = 70
/** Presses that act by themselves: a shout-out, a sponsor's line, a happening's answers. The replies of an ask know it already (chat/body.tsx meant). */
const BUTTONS = 'button, .sm-deal.go'
/**
 * The Say box opens, a card comes, and everything over it slides up: a press just after that means the button that stood there. True when it was one of those
 * and has been pressed. (A stranger's click on Read the ad hit nothing, 2026-12-29; the work row has the same, Row.tsx useAim.)
 */
function useSlid(col: RefObject<HTMLElement | null>): (e: PointerEvent) => boolean {
  const past = useRef<{ at: number; places: Map<HTMLElement, DOMRect> }[]>([])
  useEffect(() => {
    const id = window.setInterval(() => {
      const all = [...(col.current?.querySelectorAll<HTMLElement>(BUTTONS) ?? [])]
      past.current = [...past.current.slice(1 - ON_ITS_WAY / LOOKS), { at: performance.now(), places: new Map(all.map((el) => [el, el.getBoundingClientRect()])) }]
    }, LOOKS)
    return () => window.clearInterval(id)
  }, [])
  return (e) => {
    const holds = (r: DOMRect): boolean => e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom
    for (const { at, places } of past.current) {
      if (performance.now() - at > ON_ITS_WAY) continue
      const was = [...places].find(([, r]) => holds(r))?.[0]
      if (!was?.isConnected || holds(was.getBoundingClientRect())) continue
      e.preventDefault()
      e.stopPropagation()
      was.click()
      // The click that belongs to this press would go to whatever stands there now.
      const none = (x: MouseEvent): void => {
        x.preventDefault()
        x.stopPropagation()
      }
      window.addEventListener('click', none, { capture: true, once: true })
      window.setTimeout(() => window.removeEventListener('click', none, true), ON_ITS_WAY)
      return true
    }
    return false
  }
}

export function ChatColumn({ s }: { s: GameState }) {
  const focused = s.desk.focus === 'chat'
  const ref = useRef<HTMLElement>(null), slid = useSlid(ref)
  return (
    <aside
      ref={ref}
      className={`sm-chat-col${focused ? ' focus' : ''}`}
      data-pane="chat"
      onPointerDownCapture={(e) => {
        if (slid(e)) return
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
