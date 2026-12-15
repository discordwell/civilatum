// The shout-out matcher's generosity (SPEC 11). (user, 2026-12-14) "Also shoutouts should be fairly generous about name
// recognition." A miss of a clearly said name is a defect; a wrong fire is acceptable.
import { describe, expect, it } from 'vitest'
import { soundKey } from '../senses'
import { namesViewer } from './match'

/** A caption as the sim takes it: its words as sound keys. */
const heard = (caption: string): string[] => caption.split(/\s+/).map(soundKey).filter((w) => w.length > 0)
const names = (caption: string, say: string): boolean => namesViewer(heard(caption), say)

describe('the shout-out matcher', () => {
  it('fires on the spoken form, with no cue word, wherever it falls in the line', () => {
    expect(names('quiet waffle', 'quiet waffle')).toBe(true)
    expect(names('oh look quiet waffle is here', 'quiet waffle')).toBe(true)
    expect(names('Monday coffee club', 'monday coffee club')).toBe(true)
  })

  it('fires on the name run together or split where the recognizer splits it', () => {
    expect(names('Maplemoon', 'maple moon')).toBe(true)
    expect(names('thunder tea cup', 'thunder teacup')).toBe(true)
    expect(names('tofu band it', 'tofu bandit')).toBe(true)
  })

  it('fires on a close-sounding hearing of the whole name', () => {
    expect(names('cosmic turn it', 'cosmic turnip')).toBe(true)
    expect(names('pickle barren', 'pickle baron')).toBe(true)
    expect(names('turbo lama', 'turbo llama')).toBe(true)
    // Both words misheard, neither within a letter of its own: only the sound of the whole name is left.
    expect(names('silva moos', 'silver moose')).toBe(true)
    expect(names('rusti anger', 'rusty anchor')).toBe(true)
    expect(names('tittle bisket', 'tidal biscuit')).toBe(true)
  })

  it('fires on two of its words, in any order, and on one of them when the other is misheard', () => {
    expect(names('pizza ghost', 'sunday pizza ghost')).toBe(true)
    expect(names('ghost sunday', 'sunday pizza ghost')).toBe(true)
    expect(names('glad waffle', 'quiet waffle')).toBe(true)
    expect(names('title biscuit', 'tidal biscuit')).toBe(true)
    expect(names('silva moose', 'silver moose')).toBe(true)
  })

  it('never fires on a cue word or on talk that has none of the name in it', () => {
    expect(names('thank you for the sub', 'quiet waffle')).toBe(false)
    expect(names('shout out to chat', 'royal penguin')).toBe(false)
    expect(names('one more spin on the gacha', 'velvet goose')).toBe(false)
  })
})
