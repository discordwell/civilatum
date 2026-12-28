// The early viewers of day 1: they talk among themselves while the streamer sets up, and answer when he says something or
// tries on somebody new (content/waiting.ts). The screen's own, as nothing in the sim moves before the stream. Once it is
// live their lines go up with chat's and out at its top.
import { useEffect, useRef, useState } from 'react'
import { WAITING_CHAT, WAITING_HEARD, WAITING_SEES, WAITING_YELLED } from '../../content/waiting'
import type { Early } from '../../content/waiting'
import { badgeOf, hueOf } from '../../sim/systems/chat/names'
import type { ChatMessage } from '../../sim/systems/chat/types'
import { speaking } from '../senses/typed'
import { useYou } from '../senses/you'
import { Line } from '../windows/chat/Line'

/** Milliseconds between two lines, in turn: people type unevenly. */
const GAPS = [900, 1500, 1100, 2000, 1300, 1700]
const ANSWER_MS = [500, 1300]
/** The live lines that push the last of theirs out of the tallest chat. */
const GONE = 40

let nextId = -1

const messageOf = ([from, text]: Early): ChatMessage => ({
  ...{ kind: 'msg', id: nextId--, at: 0, from, hue: hueOf(from), badge: badgeOf(from), text, paint: 'plain' },
})

export function Waiting({ live, lines }: { live: boolean; lines: number }) {
  const [log, setLog] = useState<ChatMessage[]>([])
  const { see, vtuber } = useYou()
  const post = (e: Early | undefined): void => void (e && setLog((l) => [...l.slice(-GONE), messageOf(e)]))
  /** What of each list has been said: nothing is said twice. */
  const said = useRef(new Map<readonly Early[], number>())
  const next = (list: readonly Early[]): Early | undefined => {
    const n = said.current.get(list) ?? 0
    said.current.set(list, n + 1)
    return list[n]
  }
  const timers = useRef(new Set<number>())
  const later = (ms: number, f: () => void): void => {
    const t = window.setTimeout(() => {
      timers.current.delete(t)
      f()
    }, ms)
    timers.current.add(t)
  }

  // Their talk, for as long as he takes.
  useEffect(() => {
    if (live) return
    let turn = 0
    const go = (): void => {
      post(next(WAITING_CHAT))
      later(GAPS[turn++ % GAPS.length]!, go)
    }
    later(500, go)
    return () => {
      for (const t of timers.current) window.clearTimeout(t)
      timers.current.clear()
    }
  }, [live])

  // He shows them somebody new.
  const shown = see === 'webcam' ? 'webcam' : vtuber
  const first = useRef(shown)
  useEffect(() => {
    if (live || shown === first.current) return
    first.current = ''
    const list = WAITING_SEES[shown] ?? []
    // Only if he stays with them: whoever leafs through is not commented on six times.
    const t = window.setTimeout(() => ANSWER_MS.forEach((ms, i) => later(ms * i, () => post(next(list)))), ANSWER_MS[0])
    return () => window.clearTimeout(t)
  }, [live, shown])

  // They hear him. The voice is the page's, not the sim's, so it is asked.
  useEffect(() => {
    if (live) return
    let was = ''
    const listen = window.setInterval(() => {
      const now = speaking()
      if (!now || now.line === was) return void (was = now ? was : '')
      was = now.line
      later(ANSWER_MS[1]!, () => post(next(now.shout ? WAITING_YELLED : WAITING_HEARD)))
    }, 120)
    return () => window.clearInterval(listen)
  }, [live])

  if (lines > GONE) return null
  return (
    <div className="sm-chat-wait" data-waiting>
      {log.map((l) => (
        <Line key={l.id} line={l} seed={0} />
      ))}
    </div>
  )
}
