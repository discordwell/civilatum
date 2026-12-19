// A shout-out too late says so (play-first10: Alt+S after the rainbow name left did nothing at all, or put an ordinary
// Say line in the box, which read as if the shout-out had worked).
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { dispatch, step } from '../../../sim/core'
import { act, goLive, newGame, playUntil, talking } from '../../../sim/testkit'
import { TICK_SEC } from '../../../sim/types'
import type { GameState } from '../../../sim/types'
import { SayRow } from '../../desk/SayRow'
import { liveKey } from '../../keys'
import { sayLine } from '../../say'
import { loadState, refresh } from '../../store'
import { onToast } from '../../toasts'
import type { Toast } from '../../toasts'

/** A live stream, keys only, the first terminal with the keys, and a rainbow name in chat. */
function withRainbow(): GameState {
  const s = newGame(5)
  act(s, { type: 'stream/senses', mic: 'off', camera: false }, { type: 'desk/show', pane: 'gacha' })
  goLive(s)
  playUntil(s, (x) => x.chat.rainbow !== null, talking)
  dispatch(s, { type: 'desk/focus', pane: 'term:1' })
  loadState(s)
  return s
}

/** Run the stream, through the page's store, until the rainbow name has left chat. */
function untilItLeaves(s: GameState): string {
  const name = s.chat.rainbow!.name
  for (let i = 0; i < 400 && s.chat.rainbow?.name === name; i++) step(s, TICK_SEC)
  refresh()
  expect(s.chat.rainbow?.name).not.toBe(name)
  return name
}

const toasts: Toast[] = []
const stop = onToast((t) => toasts.push(t))
afterEach(() => void (toasts.length = 0))

describe('a shout-out too late', () => {
  it('says the name left, and leaves the keys and the Say box where they were', () => {
    const s = withRainbow()
    const name = untilItLeaves(s)
    const out = liveKey({ code: 'KeyS', key: 's', alt: true }, s)
    for (const a of out ?? []) dispatch(s, a)
    expect(out).toEqual([])
    expect(s.desk.focus).toBe('term:1')
    expect(sayLine(s).to).toBeUndefined()
    expect(toasts.map((t) => t.title)).toContain(`${name} left`)
  })

  it('says in the Say box that the name left, when its line was waiting there', () => {
    const s = withRainbow()
    for (const a of liveKey({ code: 'KeyS', key: 's', alt: true }, s) ?? []) dispatch(s, a)
    expect(s.desk.focus).toBe('chat')
    const name = untilItLeaves(s)
    const html = renderToStaticMarkup(createElement(SayRow, { focused: true }))
    expect(html).toContain('data-say-gone')
    expect(html).toContain(`${name}</b> left`)
  })
})

void stop
