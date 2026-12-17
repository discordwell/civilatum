// The gear check after a voice calibration that heard too little (notes/voicefix-open-defects.json: a bass voice under
// 75 Hz fails "say hi to chat" every time, "heard 1310 ms, need 1500"). The player is told, and every way on works.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, drainOutbox } from '../../sim/core'
import type { SensesConfig } from '../../sim/systems/senses/types'
import { CalibrationFailed, calibrationNote, waysOn } from './GearPanel'

const failed = { phase: 'failed', heardMs: 1310, needMs: 1500 } as const
const level: SensesConfig = { mic: 'level', camera: true }

describe('a failed voice calibration', () => {
  /** The notice as drawn, for a calibration that heard `heardMs` of voice while the level bar reached `loudest`. */
  const notice = (heardMs: number, loudest: number): string =>
    renderToStaticMarkup(
      <CalibrationFailed failed={{ ...failed, heardMs }} loudest={loudest} ways={waysOn(level, true)} onPick={() => {}} />,
    )

  it('says what it heard against what it needs, in plain words, with the ways on', () => {
    const html = notice(1310, 0.6)
    expect(html).toContain('It heard 1.3 s of your voice and needs 1.5 s.')
    for (const label of ['Try again', 'Go on without it', 'Use speech', 'Use the keys']) expect(html).toContain(label)
  })

  // verify-polish-w3e-r1: the line beside the button repeated "Go on without it"'s note word for word, and a
  // calibration that heard nothing said "It heard 0.0 s of your voice".
  it('names the state beside the button while the notice says why, and says when it heard nothing', () => {
    const goOn = waysOn(level, true).find((w) => w.label === 'Go on without it')!.note as string
    expect(calibrationNote(failed, true)).toBe('Not calibrated.')
    expect(calibrationNote(failed, false)).toBe(`Not calibrated: ${goOn[0]!.toLowerCase()}${goOn.slice(1)}`)
    const none = notice(20, 0.02)
    expect(none).toContain('It heard no voice at all: is this the microphone you talk into?')
    expect(none).not.toContain('0.0 s')
  })

  // Regression (verify-polish-w3e-r2): a deep voice moved the level bar past half and was asked whether this was the
  // microphone it talks into.
  it('does not doubt the microphone when the level bar moved but no voice was heard', () => {
    const deep = notice(20, 0.56)
    expect(deep).toContain('Your microphone works, but the meter could not pick out a voice.')
    expect(deep).toContain('deep ones most')
    expect(deep).not.toContain('is this the microphone')
  })

  it('offers speech only while the microphone is a meter and speech could start', () => {
    const labels = (c: SensesConfig, speech: boolean) => waysOn(c, speech).map((w) => w.label)
    expect(labels(level, false)).toEqual(['Try again', 'Go on without it', 'Use the keys'])
    expect(labels({ mic: 'speech', camera: false }, true)).toEqual(['Try again', 'Go on without it', 'Use the keys'])
  })

  it('each way on does what it says, as an action a script can send too', () => {
    const play = (label: string) => {
      const s = createGame(5)
      dispatch(s, { type: 'stream/senses', mic: 'level', camera: true })
      drainOutbox(s)
      const way = waysOn(s.senses.config, true).find((w) => w.label === label)!
      if (way.action) dispatch(s, way.action)
      return { config: s.senses.config, events: drainOutbox(s).map((e) => e.type) }
    }
    expect(play('Try again').events).toContain('stream/calibrating')
    expect(play('Go on without it')).toEqual({ config: level, events: [] })
    expect(play('Use speech').config).toEqual({ mic: 'speech', camera: true })
    expect(play('Use the keys').config).toEqual({ mic: 'off', camera: true })
  })
})
