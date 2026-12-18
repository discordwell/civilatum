import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FrontScreen } from './FrontScreen'
import { STREAMER_SAVE_KEY, discardStreamerRun, readStreamerRun } from './streamerRun'

function memoryStorage(): Storage {
  const items = new Map<string, string>()
  return {
    get length() {
      return items.size
    },
    clear: () => items.clear(),
    getItem: (key) => items.get(key) ?? null,
    key: (index) => [...items.keys()][index] ?? null,
    removeItem: (key) => void items.delete(key),
    setItem: (key, value) => void items.set(key, String(value)),
  }
}

function renderFront() {
  return renderToStaticMarkup(<FrontScreen />)
}

function readableText(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function links(html: string) {
  return html.match(/<a\b[^>]*>/g) ?? []
}

function href(link: string) {
  return link.match(/\shref="([^"]+)"/)?.[1]
}

const record = (days: number) => ({ days, rank: 'GS-12', seed: 1, at: 0 })

beforeEach(() => vi.stubGlobal('localStorage', memoryStorage()))
afterEach(() => vi.unstubAllGlobals())

describe('front screen', () => {
  it('shows a heading and the game links in order, with no footer line (user, 2026-12-15)', () => {
    const html = renderFront()

    expect(html).toMatch(/<h1\b[^>]*>Legends of Vibe Coding<\/h1>/)
    expect(links(html).map(href)).toEqual(['?game=civilatum', '?game=streamer'])
    expect(html).not.toMatch(/<footer\b|A parody/)
  })

  it('fits within 45 readable words with a two-digit Civilatum record', () => {
    localStorage.setItem('civilatum/best', JSON.stringify({ standard: record(12) }))
    const plain = readableText(renderFront())
    const words = plain.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word))

    expect(plain).toContain('Best 12 days')
    expect(words.length, words.join(' ')).toBeLessThanOrEqual(45)
  })

  it('shows the smallest record across inputs and realism modes', () => {
    localStorage.setItem('civilatum/best', JSON.stringify({ standard: record(12) }))
    localStorage.setItem('civilatum/best/type', JSON.stringify({ vibes: record(14), staff: record(9) }))

    expect(readableText(renderFront())).toContain('Best 9 days')
  })

  it('uses the singular for a one-day record', () => {
    localStorage.setItem('civilatum/best', JSON.stringify({ standard: record(1) }))

    expect(readableText(renderFront())).toMatch(/\bBest 1 day\b/)
  })

  it('omits the record when there is no save', () => {
    expect(readableText(renderFront())).not.toContain('Best')
  })

  it('omits the record when neither save contains valid record data', () => {
    localStorage.setItem('civilatum/best', '{junk')
    localStorage.setItem('civilatum/best/type', JSON.stringify({ standard: record(0), staff: { days: '4' } }))

    expect(readableText(renderFront())).not.toContain('Best')
  })

  it('renders without a record when accessing localStorage throws', () => {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('Storage is unavailable')
      },
    })

    expect(readableText(renderFront())).not.toContain('Best')
  })

  it('picks Civilatum when it was the last game played', () => {
    localStorage.setItem('legends/game', 'civilatum')

    expect(links(renderFront()).filter((link) => link.includes('data-picked="true"')).map(href))
      .toEqual(['?game=civilatum'])
  })

  it('picks Streamer Mode with no remembered game', () => {
    expect(links(renderFront()).filter((link) => link.includes('data-picked="true"')).map(href))
      .toEqual(['?game=streamer'])
  })
})

// play-w3f: with a save the card said "New", Enter resumed it, and there was no way to start over.
describe('a saved Streamer Mode run', () => {
  const save = (day: number) => localStorage.setItem(STREAMER_SAVE_KEY, JSON.stringify({ info: { day, phase: 'bench' } }))

  it('says Continue with its day on the card, and offers New run outside the two game links', () => {
    save(6)
    const html = renderFront()
    const plain = readableText(html)

    expect(plain).toContain('Continue day 6')
    expect(plain).not.toMatch(/\bNew\b(?! run)/)
    expect(plain).toContain('New run N')
    expect(links(html).map(href)).toEqual(['?game=civilatum', '?game=streamer'])
    const words = plain.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word))
    expect(words.length, words.join(' ')).toBeLessThanOrEqual(45)
  })

  it('says New with no save, or with one it cannot read', () => {
    expect(readableText(renderFront())).toMatch(/\bNew\b/)
    expect(readableText(renderFront())).not.toContain('New run')
    localStorage.setItem(STREAMER_SAVE_KEY, '{junk')
    expect(readableText(renderFront())).not.toContain('Continue')
  })

  it('is discarded only by starting over', () => {
    save(3)
    expect(readStreamerRun()).toEqual({ day: 3 })
    discardStreamerRun()
    expect(readStreamerRun()).toBeNull()
    expect(localStorage.getItem(STREAMER_SAVE_KEY)).toBeNull()
  })
})
