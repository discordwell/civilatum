import { afterEach, expect, test, vi } from 'vitest'
import { handsOn, type Wants } from './hands'
import { speakers } from './speakers'

afterEach(() => { vi.unstubAllGlobals() })

/** As much of a page as hands need, and what one does to it. */
function page(more: Partial<Wants> = {}, browser: object = {}) {
  const hears = new Map<string, Set<(e: object) => void>>(), pressed: string[] = []
  const listens = {
    addEventListener: (name: string, f: (e: object) => void) => void (hears.get(name) ?? hears.set(name, new Set()).get(name)!).add(f),
    removeEventListener: (name: string, f: (e: object) => void) => void hears.get(name)?.delete(f),
  }
  const element = (): object => ({ ...listens, dataset: {}, style: {}, append: () => {}, remove: () => {}, querySelectorAll: () => [] })
  const body = {}, doc = { ...listens, body, activeElement: body as object, hidden: false, createElement: element }
  vi.stubGlobal('window', listens)
  vi.stubGlobal('document', doc)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('navigator', browser)
  const hands = handsOn(element() as HTMLElement, { press: (k) => void pressed.push(k), pause: () => {}, clip: () => {}, open: () => false, left: () => false, free: () => false, ...more })
  const key = (name: string, code: string, how: object = {}): void => { for (const f of hears.get(name) ?? []) f({ code, key: code.replace(/^Key|Left$/, ''), preventDefault: () => {}, ...how }) }
  return { hands, pressed, doc, key }
}

// Cmd+Shift+4, and he rolled on by himself until W was pressed again (2026-12-31).
test('a letter that is let go while Cmd is down does not stay pressed, and one that is held on counts again', () => {
  const { hands, key } = page()
  key('keydown', 'KeyW')
  expect(hands.read().drive).toBe(1)
  key('keydown', 'MetaLeft', { metaKey: true })
  key('keydown', 'KeyW', { metaKey: true, repeat: true })
  key('keyup', 'MetaLeft')
  expect(hands.read().drive).toBe(0)
  key('keydown', 'KeyW', { repeat: true })
  expect(hands.read().drive).toBe(1)
})

test('after a click beside the window Enter and Space go on, and a button that has the focus keeps them', () => {
  const { pressed, doc, key } = page({ open: () => true })
  key('keydown', 'Enter')
  key('keydown', 'Space')
  expect(pressed).toEqual(['Enter', 'Enter'])
  doc.activeElement = {}
  key('keydown', 'Enter')
  key('keydown', 'Space')
  expect(pressed.length).toBe(2)
})

test('a gamepad or a loudspeaker that throws is one that is not there', () => {
  const no = (): never => { throw new DOMException('no', 'SecurityError') }
  const { hands, key } = page({}, { getGamepads: no, userActivation: { hasBeenActive: true } })
  key('keydown', 'KeyW')
  expect(hands.read().drive).toBe(1)
  hands.shake({ tick: 0, moments: [] } as never)
  hands.shake({ tick: 2, moments: [{ kind: 'fall', tick: 1, power: 1 }] } as never)
  const AudioContext = no
  vi.stubGlobal('AudioContext', AudioContext)
  Object.assign(window, { AudioContext })
  expect(speakers().out()).toBe(null)
})
