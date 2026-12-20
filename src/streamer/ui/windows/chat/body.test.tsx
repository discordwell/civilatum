// The chat window as drawn from the sim: what waits on the streamer sits in the tray, once, with its way to answer.
import type { ReactElement, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { dispatch } from '../../../sim/core'
import { act, goLive, newGame, playUntil, talking } from '../../../sim/testkit'
import type { Ask } from '../../../sim/systems/chat/types'
import type { GameState } from '../../../sim/types'
import { act as press, getState, loadState } from '../../store'
import ChatBody, { AskCard, chatKey } from './body'

function liveWithAskAndRainbow(): GameState {
  const s = newGame(5)
  act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  playUntil(s, (x) => x.chat.rainbow !== null && x.chat.asks.length > 0, talking)
  return s
}

const draw = (s: GameState, cells = { w: 3, h: 8 }): string => {
  loadState(s)
  return renderToStaticMarkup(<ChatBody pane="chat" cells={cells} onAir={false} focused />)
}

const count = (html: string, text: string): number => html.split(text).length - 1

/** The <li> elements of a card's element tree, as React made them (no DOM in the suite). */
function itemsOf(node: ReactNode): ReactElement<{ onPointerDown?: (e: unknown) => void; onClick?: (e: unknown) => void }>[] {
  if (Array.isArray(node)) return node.flatMap(itemsOf)
  if (!node || typeof node !== 'object' || !('props' in node)) return []
  const el = node as ReactElement<{ children?: ReactNode }>
  const own = el.type === 'li' ? [el as ReturnType<typeof itemsOf>[number]] : []
  return [...own, ...itemsOf(el.props.children)]
}

/** The ask a reply key (1, 2 or 3, with no card clicked) closes now, found by pressing one on a copy of the stream. */
function askTheKeysAnswer(s: GameState): Ask {
  const copy = structuredClone(s)
  dispatch(copy, { type: 'chat/reply', option: 0 })
  return s.chat.asks.find((a) => !copy.chat.asks.some((b) => b.id === a.id))!
}
const escape = (t: string): string =>
  t.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

describe('the chat window', () => {
  it('shows the rainbow name painted, with its shout-out button and key, once', () => {
    const s = liveWithAskAndRainbow()
    const r = s.chat.rainbow!
    const html = draw(s)
    expect(html).toMatch(new RegExp(`class="sm-rb">${r.name}<`))
    expect(html).toContain('Shout out')
    expect(count(html, `>${r.name}<`)).toBe(1) // in the tray, not also in the feed
  })

  it('shows each open ask once, the front one with its three replies under keys 1 to 3', () => {
    const s = liveWithAskAndRainbow()
    const a = s.chat.asks[0]!
    const html = draw(s)
    expect(count(html, `data-ask="${a.id}"`)).toBe(1)
    for (const r of a.replies) expect(html).toContain(escape(r))
    expect(html).toMatch(/<kbd class="sm-key">1<\/kbd>/)
  })

  it('pins the stream title in a tall window and drops it in a short one', () => {
    const s = liveWithAskAndRainbow()
    expect(draw(s)).toContain(escape(s.chat.title))
    expect(draw(s, { w: 2, h: 3 })).not.toContain('sm-chat-pin')
  })

  // A regression (verify-chat-w2-r1): a chat four rows tall or less, preset 4's 4x4 among them, hid every ask while a
  // rainbow name waited, so the asks ran out unseen and 1, 2 and 3 answered replies no one could read.
  it('keeps the ask the reply keys answer, with its replies, on screen beside a waiting rainbow name at every size', () => {
    const s = newGame(5)
    act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
    goLive(s)
    playUntil(s, (x) => x.chat.rainbow !== null && x.chat.asks.length >= 2, talking)
    const r = s.chat.rainbow!
    // Up and Down move the selection through every ask and the name; the keys answer whatever it lands on.
    for (let turn = 0; turn <= s.chat.asks.length + 1; turn++) {
      const keyed = askTheKeysAnswer(s)
      for (let h = 3; h <= 8; h++)
        for (let w = 2; w <= 6; w++) {
          const html = draw(s, { w, h })
          expect(count(html, `data-ask="${keyed.id}"`), `${w}x${h}`).toBe(1)
          for (const reply of keyed.replies) expect(html, `${w}x${h}`).toContain(escape(reply))
          expect(count(html, `data-rainbow="${r.id}"`), `${w}x${h}`).toBe(1)
          expect(html, `${w}x${h}`).toContain('Shout out')
        }
      dispatch(s, { type: 'chat/cycle', dir: 1 })
    }
  })

  // A regression (play-first10): the tray grows upward from the Say row, and a rainbow name arriving was drawn under
  // the asks, so it lifted their replies between the player's aim and the click, which then hit the name's card.
  it('draws a card that arrives above the cards already waiting, so they hold still', () => {
    const s = newGame(5)
    act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
    goLive(s)
    const ready = (x: GameState): boolean =>
      x.chat.asks.length > 0 && x.chat.rainbow !== null && x.chat.rainbow.id > x.chat.asks[0]!.id
    playUntil(s, ready, talking)
    const html = draw(s)
    const ask = html.indexOf(`data-ask="${s.chat.asks[0]!.id}"`)
    expect(html.indexOf(`data-rainbow="${s.chat.rainbow!.id}"`)).toBeLessThan(ask)
  })

  // A regression (verify-hands-w3h-r1): the tray was drawn newest on top while Up and Down walked the sim's order, asks
  // oldest first and then the rainbow name, so Down moved the selection up the screen and Up moved it down.
  it('moves the selection down the tray on screen with Down and up it with Up', () => {
    const s = newGame(5)
    act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
    goLive(s)
    const ready = (x: GameState): boolean =>
      x.chat.asks.length > 0 && x.chat.rainbow !== null && x.chat.rainbow.id > x.chat.asks[0]!.id
    playUntil(s, ready, talking)
    const drawn = [...draw(s).matchAll(/data-(?:ask|rainbow)="(\d+)"/g)].map((m) => Number(m[1]))
    expect(drawn.length).toBeGreaterThanOrEqual(2)
    const press = (code: string): number | null => {
      chatKey({ code, key: code })
      return s.chat.selected
    }
    expect(press('ArrowDown')).toBe(drawn[0])
    for (let i = 1; i < drawn.length; i++) expect(press('ArrowDown')).toBe(drawn[i])
    expect(press('ArrowDown')).toBe(drawn[0])
    expect(press('ArrowUp')).toBe(drawn[drawn.length - 1])
    expect(press('ArrowUp')).toBe(drawn[drawn.length - 2])
  })

  // A regression (play-first10): 1, 2 and 3 answer only while chat has the keys, and the card did not say so.
  it('names the key that gives chat the keys on the front ask while it lacks them', () => {
    const s = liveWithAskAndRainbow()
    loadState(s)
    const without = renderToStaticMarkup(<ChatBody pane="chat" cells={{ w: 3, h: 8 }} onAir={false} focused={false} />)
    expect(without).toMatch(/data-ask-keys[^>]*><kbd class="sm-key">(?:⌥|Alt )1<\/kbd> then 1-3/)
    expect(draw(s)).not.toContain('data-ask-keys')
  })

  // A regression (verify-day1-w3h, hands-open-defects): a held click on a reply while another window had the keys
  // answered nothing. The press gave chat the keys, the replies lost their "off" look and moved in the narrow strip, and
  // the release landed off the reply, so no click fired on it. The press answers now, whatever the release does.
  it('answers an ask on the press of a reply, held across the focus change the press makes', () => {
    const s = liveWithAskAndRainbow()
    act(s, { type: 'desk/focus', pane: 'gacha' })
    loadState(s)
    expect(getState().desk.focus).not.toBe('chat')
    const ask = s.chat.asks[0]!
    const card = AskCard({ ask, now: s.clock.sec, front: true, selected: false, more: 0, keys: false })
    const replies = itemsOf(card)
    expect(replies).toHaveLength(ask.replies.length)
    let kept = false
    const event = (button: number) => ({ button, preventDefault: () => (kept = true), stopPropagation: () => {} })
    replies[0]!.props.onPointerDown?.(event(2)) // a right press answers nothing
    expect(getState().chat.asks.some((a) => a.id === ask.id)).toBe(true)
    replies[0]!.props.onPointerDown?.(event(0)) // the press, held
    press({ type: 'desk/focus', pane: 'chat' }) // the window takes the keys under the held button; the replies move
    // ...and the release lands off the reply: no click reaches it.
    expect(getState().chat.asks.some((a) => a.id === ask.id)).toBe(false)
    expect(kept).toBe(true) // the press keeps its default from moving the keys under the button
  })

  it('shows a donation as an alert with its message', () => {
    const s = liveWithAskAndRainbow()
    dispatch(s, { type: 'clock/pause', paused: false })
    const text = 'testgiver donated $250'
    const alert = { alert: 'donation', from: 'testgiver', text, message: 'make the car fly', amount: 250 } as const
    s.chat.log.push({ kind: 'alert', id: 99_999, at: s.clock.sec, ...alert })
    const html = draw(s)
    expect(html).toContain('testgiver donated $250')
    expect(html).toContain('make the car fly')
  })
})
