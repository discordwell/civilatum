// The screen shows the keys player's mouth while a game has the keys (play-w3d defect 2): the Say row says T talks
// there and shows each call-out's line, and the face says the line in its bubble.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CALLOUT_LINES } from '../../content/chat'
import { ROSTER } from '../../content/mail'
import { GUESTS_TUNING, openLine, startVisit } from '../../sim/systems/guests'
import { keyedReply } from '../say'
import { createGame, dispatch, step } from '../../sim/core'
import { deadwatchStatus } from '../../sim/systems/deadwatch'
import { deadwatchHands, playDeadwatch } from '../../sim/systems/deadwatch/play'
import type { DeadwatchPlayer } from '../../sim/systems/deadwatch/play'
import { SENSES } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'
import { TICK_SEC } from '../../sim/types'
import { act, loadState } from '../store'
import FacecamBody from '../windows/facecam/body'
import { SayRow } from './SayRow'

/**
 * Deadwatch has the keys; `playing`, a sharp hand has played it for 2 s and plays on as time runs. `kind` picks
 * another of Deadwatch's scripted players.
 */
function inDeadwatch(playing = true, kind: DeadwatchPlayer = 'sharp'): { s: GameState; run: (sec: number) => void } {
  const s = createGame(4)
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  const hands = deadwatchHands(kind, 1)
  const run = (sec: number): void => {
    for (let i = 0; i < Math.round(sec / TICK_SEC); i++) {
      if (playing) for (const a of playDeadwatch(hands, TICK_SEC)) dispatch(s, a)
      step(s, TICK_SEC)
    }
  }
  run(2)
  loadState(s)
  return { s, run }
}

const say = (): string => renderToStaticMarkup(<SayRow focused={false} />)
const face = (): string => renderToStaticMarkup(<FacecamBody pane="facecam" cells={{ w: 2, h: 2 }} onAir focused={false} />)

describe('a call-out on screen', () => {
  it('the Say row says T talks while a game has the keys, and chat\'s key elsewhere', () => {
    const { s } = inDeadwatch()
    expect(say()).toContain('data-callout-hint')
    expect(say()).toContain('to talk while you play')
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(say()).not.toContain('data-callout-hint')
  })

  it('the Say row and the face say the line while it is on the air, and stop when it runs out', () => {
    const { run } = inDeadwatch()
    act({ type: 'stream/callout' })
    const said = (x: string): boolean => CALLOUT_LINES.deadwatch.some((l) => x.includes(l))
    expect(said(say())).toBe(true)
    expect(face()).toContain('data-callout')
    expect(said(face())).toBe(true)
    run(4)
    expect(said(say())).toBe(false)
    expect(face()).not.toContain('data-callout')
  })

  it('the face says which key talks once a keys player in a game has gone quiet', () => {
    const { run } = inDeadwatch()
    run(6)
    expect(face()).toMatch(/<kbd class="sm-key">T<\/kbd> talk/)
  })

  // (verify-keysplay-w3e-r1) A call-out is about what the hands do: with the game idle, T says nothing, and the row
  // says so instead of offering it.
  it('with nothing happening in the game the Say row says T waits for play, and a press shows no line', () => {
    inDeadwatch(false).run(SENSES.calloutSec + 1) // the last test's line is off the air
    expect(say()).toContain('talks once you play')
    act({ type: 'stream/callout' })
    expect(CALLOUT_LINES.deadwatch.some((l) => say().includes(l) || face().includes(l))).toBe(false)
  })

  // (verify-keysplay-w3e-r3) Autopilot is not play: with the aim frozen or the gun sprayed at nothing, T put a line on
  // the air and earned talk all the same.
  it('on Deadwatch autopilot T puts no line on the air and the Say row says T waits for play', () => {
    for (const kind of ['frozen', 'spray'] as const) {
      const x = inDeadwatch(true, kind)
      x.run(SENSES.calloutSec + 4)
      expect(deadwatchStatus(x.s).kind, kind).toBe('autopilot')
      const air = x.s.senses.say.airUntil
      act({ type: 'stream/callout' })
      expect(x.s.senses.say.airUntil, kind).toBe(air)
      expect(say(), kind).toContain('talks once you play')
      expect(CALLOUT_LINES.deadwatch.some((l) => say().includes(l)), kind).toBe(false)
    }
  })
})

// (play-w3f defect 3) With a guest's line open in a game, T is the reply: the row says so, then says the reply.
describe('T with a guest on call, on screen', () => {
  it('the Say row says T answers the guest, then shows the reply it sent while it is on the air', () => {
    const { s, run } = inDeadwatch(false)
    run(10) // past any call-out an earlier test left on the air (the line on screen is the module's)
    startVisit(s, { guest: ROSTER[0].id, seconds: 180, credit: 0, interest: 0, workers: 0 })
    run(GUESTS_TUNING.firstLineSec + 0.2)
    const line = openLine(s)!
    expect(say()).toContain(`answers ${line.guest}`)
    act({ type: 'stream/callout' })
    const { replies, wrong } = line.def.ask
    expect(say()).toContain(replies[keyedReply(wrong)])
    expect(s.guests.visit!.open).toBe(null)
  })
})
