// The Say box says what it is before the first key (play-first10: a typist typed "yo chat day two lets go" and the
// stream said the box's own line, "one more ball, one more, I can feel it chat").
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { dispatch } from '../../sim/core'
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
})
