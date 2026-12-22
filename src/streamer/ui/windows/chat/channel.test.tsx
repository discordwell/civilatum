// Chat as drawn calls the channel by the name the player chose, everywhere a line carries it: the words, an emote,
// an alert's message, an ask, and a viewer's handle made of the channel's (build-name-w3r: "{chtag}watcher_2019" was
// drawn raw as a handle, since only the message was filled).
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { logIn, reloadChannel } from '../../../identity/record'
import type { Ask, ChatAlert, ChatMessage } from '../../../sim/systems/chat/types'
import { AskCard } from './body'
import { Line } from './Line'

const text = (html: string): string => html.replace(/<[^>]+>/g, '')

describe('a chat line under a chosen name', () => {
  beforeEach(() => {
    const mem = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => mem.set(k, v) })
    vi.stubGlobal('fetch', async () => new Response('', { status: 404 }))
    reloadChannel()
    logIn('DarkSlayer')
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    reloadChannel()
  })

  const msg = (over: Partial<ChatMessage>): ChatMessage => ({
    kind: 'msg', id: 1, at: 0, from: 'someone', hue: 0, badge: null, text: '', paint: 'plain', ...over,
  })

  it('draws the handle, the words and the emote with the name, no token left', () => {
    const html = renderToStaticMarkup(<Line line={msg({ from: '{chtag}watcher_2019', text: 'hi {ch} {chemote}L' })} seed={4} />)
    expect(text(html)).toContain('darkslayerwatcher_2019')
    expect(html).toContain('slayerL')
    expect(html).toMatch(/data-m="love"[^>]*>slayerL</)
    expect(html).not.toMatch(/\{(ch|Ch|CH|chtag|chemote)\}/)
  })

  it("fills an alert's words and its message", () => {
    const alert: ChatAlert = {
      kind: 'alert', id: 2, at: 0, alert: 'resub', from: '{chtag}watcher_2019', amount: 0,
      text: '{chtag}watcher_2019 resubscribed', message: '{ch} please play the game you made, just once',
    }
    const html = text(renderToStaticMarkup(<Line line={alert} seed={4} />))
    expect(html).toContain('darkslayerwatcher_2019 resubscribed')
    expect(html).toMatch(/(darkslayer|\w+) please play the game you made/)
    expect(html).not.toContain('{')
  })

  it("draws an ask's asker and words with the name, as its line in the feed reads", () => {
    const ask = { id: 9, from: '{chtag}watcher_2019', hue: 0, text: '@{Ch} PLAY DEADWATCH', replies: ['a', 'b', 'c'] } as unknown as Ask
    const card = renderToStaticMarkup(
      AskCard({ ask: { ...ask, at: 0, until: 15, kind: 'question' } as Ask, now: 1, front: true, selected: false, more: 0, keys: false, seed: 4 }),
    )
    const line = renderToStaticMarkup(<Line line={msg({ id: 9, from: ask.from, text: ask.text })} seed={4} />)
    expect(text(card)).toContain('darkslayerwatcher_2019')
    const said = (h: string): string => text(h).match(/@\S+ PLAY DEADWATCH/)![0]
    expect(said(card)).toBe(said(line))
    expect(card).not.toMatch(/\{(ch|Ch|CH|chtag|chemote)\}/)
  })
})
