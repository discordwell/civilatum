// The chat window as drawn from the sim: what waits on the streamer sits in the tray, once, with its way to answer.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { dispatch } from '../../../sim/core'
import { act, goLive, newGame, playUntil, talking } from '../../../sim/testkit'
import type { GameState } from '../../../sim/types'
import { loadState } from '../../store'
import ChatBody from './body'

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

  it('pins the stream title, and a short window keeps one card and its feed', () => {
    const s = liveWithAskAndRainbow()
    expect(draw(s)).toContain(escape(s.chat.title))
    const short = draw(s, { w: 2, h: 3 })
    expect(short).not.toContain('sm-chat-pin')
    expect(count(short, 'data-ask=')).toBe(0) // the rainbow name is the one card while it waits
    expect(short).toContain('sm-rainbow')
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
