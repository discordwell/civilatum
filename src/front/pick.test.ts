import { describe, expect, it } from 'vitest'
import { pickGame } from './pick'

describe('pickGame', () => {
  it('shows the front screen for a bare link', () => {
    expect(pickGame('')).toBeNull()
    expect(pickGame('?utm=x')).toBeNull()
  })
  it('opens the game the link names', () => {
    expect(pickGame('?game=civilatum')).toBe('civilatum')
    expect(pickGame('?game=streamer')).toBe('streamer')
    expect(pickGame('?game=streamer&seed=4')).toBe('streamer')
  })
  it('shows the front screen for a game it does not know', () => {
    expect(pickGame('?game=tetris')).toBeNull()
  })
  it('still opens Civilatum for links shared before the front screen existed', () => {
    expect(pickGame('?seed=11&realism=standard')).toBe('civilatum')
    expect(pickGame('?fixture=midgame')).toBe('civilatum')
    expect(pickGame('?only=hud')).toBe('civilatum')
    expect(pickGame('?input=type')).toBe('civilatum')
  })
})
