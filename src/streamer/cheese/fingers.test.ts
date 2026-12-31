import { afterEach, expect, test, vi } from 'vitest'
import { everyFinger } from './fingers'

afterEach(() => { vi.unstubAllGlobals() })

// In the film "Another cut" answered the right thumb once and then no more, for as long as the left one lay on the stick (a stranger on a phone, 2026-12-31).
test('a second finger goes on pressing when a button has lost the focus', () => {
  const hears = new Map<string, (e: object) => void>(), listens = { addEventListener: (name: string, f: (e: object) => void) => void hears.set(name, f), removeEventListener: () => {} }
  let pressed = 0
  const button = { dataset: {}, isConnected: true, closest: () => button, click: () => void pressed++ }, stick = { closest: () => null }
  vi.stubGlobal('window', listens)
  vi.stubGlobal('document', { ...listens, elementFromPoint: () => button })
  everyFinger()
  const say = (name: string, target: object, pointerId = 0): void => hears.get(name)!({ target, pointerId, pointerType: 'touch', timeStamp: 0 })
  say('pointerdown', stick, 1)
  for (let i = 0; i < 2; i++) {
    say('pointerdown', button, 2 + i)
    say('pointerup', button, 2 + i)
    say('blur', button)
  }
  expect(pressed).toBe(2)
})
