// The Say box says what it is before the first key (play-first10: a typist typed "yo chat day two lets go" and the
// stream said the box's own line, "one more ball, one more, I can feel it chat").
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { SAY_TEXT } from '../../content/screens'
import { dispatch, step } from '../../sim/core'
import { goLive, newGame } from '../../sim/testkit'
import { sayKey, sayLine } from '../say'
import { loadState } from '../store'
import { SayRow } from './SayRow'

describe('the Say box', () => {
  it('shows the line any key types, before the first key, while chat has the keys', () => {
    const s = newGame(5)
    dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
    goLive(s)
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    loadState(s)
    const before = renderToStaticMarkup(<SayRow focused />)
    expect(before).toContain('Any key types:')
    expect(before).toContain(sayLine(s).text.slice(-12).replace(/'/g, '&#x27;'))
    for (const a of sayKey('y', s) ?? []) dispatch(s, a)
    expect(renderToStaticMarkup(<SayRow focused />)).not.toContain('Any key types:')
  })

  // play3: a line typed and not sent read "Talking" while the microphone picked up a sound, beside the needle's
  // "Nobody is talking". Chat hears nothing of a typed line until Enter, and the box says so.
  it('says a typed line is unsaid, not talking, until Enter sends it', () => {
    const s = newGame(5)
    dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
    goLive(s)
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    for (const a of sayKey('y', s) ?? []) dispatch(s, a)
    dispatch(s, { type: 'stream/voice', speaking: true, level: 0.5, yell: false })
    step(s)
    expect(s.senses.talking).toBe(true)
    expect(s.senses.chatHears).toBe(false)
    loadState(s)
    const typed = renderToStaticMarkup(<SayRow focused />)
    expect(typed).not.toContain('Talking')
    expect(typed).toContain(SAY_TEXT.unsaid)
    expect(typed).toContain(SAY_TEXT.enter)
    for (const a of sayKey('Enter', s) ?? []) dispatch(s, a)
    step(s)
    loadState(s)
    const said = renderToStaticMarkup(<SayRow focused />)
    expect(said).not.toContain(SAY_TEXT.unsaid)
    expect(said).toContain('Talking')
  })
})
