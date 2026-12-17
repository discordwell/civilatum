// The screen shows the keys player's mouth while a game has the keys (play-w3d defect 2): the Say row says T talks
// there and shows each call-out's line, and the face says the line in its bubble.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CALLOUT_LINES } from '../../content/chat'
import { createGame, dispatch, step } from '../../sim/core'
import type { GameState } from '../../sim/types'
import { TICK_SEC } from '../../sim/types'
import { act, loadState } from '../store'
import FacecamBody from '../windows/facecam/body'
import { SayRow } from './SayRow'

function inOverlock(): GameState {
  const s = createGame(4)
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'overlock' })
  loadState(s)
  return s
}

const say = (): string => renderToStaticMarkup(<SayRow focused={false} />)
const face = (): string => renderToStaticMarkup(<FacecamBody pane="facecam" cells={{ w: 2, h: 2 }} onAir focused={false} />)

describe('a call-out on screen', () => {
  it('the Say row says T talks while a game has the keys, and chat\'s key elsewhere', () => {
    const s = inOverlock()
    expect(say()).toContain('data-callout-hint')
    expect(say()).toContain('to talk while you play')
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(say()).not.toContain('data-callout-hint')
  })

  it('the Say row and the face say the line while it is on the air, and stop when it runs out', () => {
    const s = inOverlock()
    act({ type: 'stream/callout' })
    const said = (x: string): boolean => CALLOUT_LINES.overlock.some((l) => x.includes(l))
    expect(said(say())).toBe(true)
    expect(face()).toContain('data-callout')
    expect(said(face())).toBe(true)
    for (let i = 0; i < 40; i++) step(s, TICK_SEC)
    expect(said(say())).toBe(false)
    expect(face()).not.toContain('data-callout')
  })

  it('the face says which key talks once a keys player in a game has gone quiet', () => {
    const s = inOverlock()
    for (let i = 0; i < 60; i++) step(s, TICK_SEC)
    expect(face()).toMatch(/<kbd class="sm-key">T<\/kbd> talk/)
  })
})
