// The line under the needle names the player's own face and talk only as the screen shows them. Regression
// (play3-first, seen 5 times in one session): "Your face reads bored [=] grins" beside a facecam labelled Happy, and the
// player grinned harder and nothing changed: why.ts named the face whenever its factor sat under 0.85 of an all-happy
// face. And "Nobody is talking" stayed up through the first seconds of talk.
import { describe, expect, it } from 'vitest'
import { dispatch } from '../../core'
import { act, goLive, newGame, nextDay, playSec, playUntil } from '../../testkit'
import type { Script } from '../../testkit'
import type { GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { WHY_TEXT } from '../../../content/screens'
import { stepWhy } from '../../../ui/live/WhyLine'
import { interestWhy } from './why'

const spin: Script = (s) => {
  const last = s.gacha.machine.lastRelease
  if (s.audience.share.gacha > 0 && (last === null || s.clock.sec - last >= 1)) dispatch(s, { type: 'gacha/spin', count: 1 })
}
const every =
  (sec: number, f: Script): Script =>
  (s) => {
    if (Math.round(s.clock.sec / TICK_SEC) % Math.round(sec / TICK_SEC) === 0) f(s)
  }
const grin = (sec: number): Script => every(sec, (s) => dispatch(s, { type: 'stream/emote', expr: 'happy' }))
const callout = (sec: number): Script => every(sec, (s) => dispatch(s, { type: 'stream/callout' }))
const all =
  (...f: Script[]): Script =>
  (s) =>
    f.forEach((g) => g(s))

/** Day 2 live with Gacha Gamblor on stream (the facecam in its corner, on air), spun and called out all day 1. */
function day2(seed: number): GameState {
  const s = newGame(seed)
  goLive(s)
  act(s, { type: 'desk/show', pane: 'gacha' })
  playUntil(s, () => false, all(spin, callout(3)))
  nextDay(s)
  goLive(s)
  act(s, { type: 'desk/show', pane: 'gacha' })
  return s
}

/** The top bar's line, stepped a tick at a time as the bar steps it, its hold carried from one stretch to the next. */
function line(s: GameState) {
  let h = null as ReturnType<typeof stepWhy> | null
  /** Play `sec` seconds; `each` sees the words shown after each tick. */
  return (sec: number, script: Script, each: (words: string | null, at: string) => void): void => {
    for (let i = 0; i < Math.round(sec / TICK_SEC); i++) {
      playSec(s, TICK_SEC, script)
      h = stepWhy(h, s)
      each(h.said?.words ?? null, `day ${s.clock.day} at ${s.clock.sec.toFixed(1)} s, face ${s.senses.expr}`)
    }
  }
}

describe('the line names the face and the talk only as the screen shows them', () => {
  // A t76-190: the face read bored, the player grinned, the facecam read Happy, and the line went on saying bored.
  it('never says the face is bored beside a face that is not, while the grins bring it back', () => {
    for (const seed of [1, 2, 3]) {
      for (const sec of [3, 5, 8]) {
        const s = day2(seed)
        const watch = line(s)
        let bored = 0
        watch(40, all(spin, callout(3)), (words) => {
          if (words === WHY_TEXT.bored) bored++
        })
        expect(bored, `seed ${seed}: a face left neutral drifts bored, and the line says so`).toBeGreaterThan(0)
        expect(s.senses.expr).toBe('bored')
        watch(40, all(spin, callout(3), grin(sec)), (words, at) => {
          const why = interestWhy(s)
          if (why?.kind === 'bored') expect(s.senses.expr, `seed ${seed}, = every ${sec} s, ${at}`).toBe('bored')
          if (words === WHY_TEXT.bored) expect(s.senses.expr, `seed ${seed}, = every ${sec} s, ${at}`).toBe('bored')
        })
      }
    }
  })

  it('takes the words back the moment = grins, and never names a neutral face', () => {
    for (const seed of [1, 2, 3]) {
      const s = day2(seed)
      const watch = line(s)
      watch(40, all(spin, callout(3)), (words, at) => {
        if (s.senses.expr === 'neutral') expect(words, `seed ${seed}, ${at}`).not.toBe(WHY_TEXT.bored)
      })
      dispatch(s, { type: 'stream/emote', expr: 'happy' })
      watch(3, all(spin, callout(3)), (words, at) => {
        expect(words, `seed ${seed}, ${at}`).not.toBe(WHY_TEXT.bored)
      })
    }
  })

  it('never says nobody is talking while the senses hear talk', () => {
    for (const seed of [1, 2, 3]) {
      const s = day2(seed)
      const watch = line(s)
      let quiet = 0
      watch(20, all(spin, grin(4)), (words) => {
        if (words === WHY_TEXT.quiet) quiet++
      })
      expect(quiet, `seed ${seed}: silence reads as silence`).toBeGreaterThan(0)
      watch(6, all(spin, grin(4), callout(2)), (words, at) => {
        if (s.senses.talking) expect(words, `seed ${seed}, ${at}`).not.toBe(WHY_TEXT.quiet)
      })
    }
  })
})
