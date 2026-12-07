// The screens outside the day, rendered to markup: what the player sees for a given state and localStorage.
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { sleepNow } from '../../sim/testkit'
import { WORK_END_MIN } from '../../sim/types'
import type { GameState } from '../../sim/types'
import { DayScreen } from '../shell/DayScreen'
import { loadState, pauseDay } from '../store'
import { BriefScreen } from './BriefScreen'
import { TIPS } from './copy'
import { saveGame } from './save'
import { SummaryScreen } from './SummaryScreen'
import { TitleScreen } from './TitleScreen'
import { WideNotice } from './WideNotice'

function memoryStorage(): Storage {
  const m = new Map<string, string>()
  return {
    get length() {
      return m.size
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  }
}

const logError = console.error
beforeEach(() => {
  vi.stubGlobal('localStorage', memoryStorage())
  // The stage measures the window in a layout effect, which a string render skips; that is all this warns about.
  vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
    if (!String(args[0]).includes('useLayoutEffect does nothing on the server')) logError(...args)
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

// (user, 2026-11-28) "Too many words. Having words at the beginning makes it hard. Having a cluttered screen isn't
// inherently bad especially for the job." So the screens before play have a word budget, and the laptops do not.
const TITLE_WORDS = 45 // every visible word but the logo, for a first-time visitor
const BRIEF_WORDS = 45 // every visible word outside the calendar window, on any morning
const TIP_WORDS = 9

const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const ENTITY: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: ' ', rsquo: '\u2019', '#x27': "'", '#39': "'" }

/** The words a player can read in rendered markup: text outside anything aria-hidden or `skip`ped. A word has a
 * letter or a digit in it, so key caps count ("A", "Esc", "1") and arrows do not. */
function visibleWords(html: string, skip: RegExp | null = null): string[] {
  const words: string[] = []
  const hidden: boolean[] = []
  const markup = html.replace(/<!--[\s\S]*?-->/g, '')
  for (const [, close, tag, attrs, selfClose, text] of markup.matchAll(/<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>|([^<]+)/g)) {
    if (text !== undefined) {
      if (hidden.at(-1)) continue
      const plain = text.replace(/&(#?\w+);/g, (_, e: string) => ENTITY[e] ?? ' ')
      words.push(...plain.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)))
    } else if (close) hidden.pop()
    else if (!selfClose && !VOID.has(tag!.toLowerCase())) hidden.push(Boolean(hidden.at(-1)) || /aria-hidden="true"/.test(attrs!) || (skip?.test(attrs!) ?? false))
  }
  return words
}

const titleWords = () => visibleWords(renderToStaticMarkup(<TitleScreen onStart={() => {}} />), /class="sc-wordmark"/)
// The calendar stays as it is; "Saved" appears once the brief has saved, after the first render.
const renderBrief = (s: GameState) => {
  loadState(s)
  return renderToStaticMarkup(<BriefScreen />)
}
const briefWords = (s: GameState) => {
  loadState(s)
  return [...visibleWords(renderToStaticMarkup(<BriefScreen />), /class="[^"]*\bsc-cal\b/), 'Saved']
}

describe('word budget', () => {
  it('keeps the title to a few words for a first-time visitor', () => {
    const words = titleWords()
    expect(words.length, words.join(' ')).toBeLessThanOrEqual(TITLE_WORDS)
    expect(words.join(' ')).toContain('One more turn. One more breach.')
    expect(words.join(' ')).toContain('Start on Standard')
    // (user, 2026-11-30) "type the words instead of keyboard mashing": two input modes, a word each.
    expect(words.join(' ')).toContain('M Mash T Type')
  })

  it('picks the input mode a browser last picked, beside the realism modes, with its own records', () => {
    const picked = () => renderToStaticMarkup(<TitleScreen onStart={() => {}} />).match(/aria-checked="true" class="sc-input[^"]*"[^>]*>[\s\S]*?sc-input-name">(\w+)</)?.[1]
    expect(picked()).toBe('Mash')
    localStorage.setItem('civilatum/input', '"type"')
    expect(picked()).toBe('Type')
    localStorage.setItem('civilatum/best', JSON.stringify({ standard: { days: 12, rank: 'GS-12', seed: 1, at: 0 } }))
    localStorage.setItem('civilatum/best/type', JSON.stringify({ standard: { days: 19, rank: 'GS-9', seed: 2, at: 0 } }))
    expect(renderToStaticMarkup(<TitleScreen onStart={() => {}} />)).toContain('Best 19 days')
    localStorage.setItem('civilatum/input', '"mash"')
    expect(renderToStaticMarkup(<TitleScreen onStart={() => {}} />)).toContain('Best 12 days')
  })

  it('keeps the brief to a few words outside the calendar, on the first morning and later ones', () => {
    const first = briefWords(createGame(5, 'standard'))
    expect(first.length, first.join(' ')).toBeLessThanOrEqual(BRIEF_WORDS)
    expect(first.join(' ')).toContain('Grade') // the first morning's empty card says what will go on it
    const later = briefWords(fixtureState('brief', 5))
    expect(later.length, later.join(' ')).toBeLessThanOrEqual(BRIEF_WORDS)

    // The wordiest morning: the longest heat word, a two-word era, the press on the story, a grade and a nine-word tip.
    const s = fixtureState('brief', 5)
    Object.assign(s.job, { heatStage: 0, security: 60, lastGrade: 'C+' })
    s.project.tier = 4
    Object.assign(s.incident, { active: true, publicKnown: true })
    s.incident.nodes = s.incident.nodes.map((n) => ({ ...n, state: 'ok' as const }))
    s.economy.hunger = 30
    s.economy.fridge = { ramen: 2 }
    const worst = briefWords(s)
    expect(worst.join(' ')).toMatch(/Nobody is looking .* public .* Industrial Era .* C\+ Tip Getting hungry/)
    expect(worst.length, worst.join(' ')).toBeLessThanOrEqual(BRIEF_WORDS)
  })

  it('(user, 2026-12-06) shows job security and Civilatum on the first morning, and heat and the breach once met', () => {
    const s = createGame(5, 'standard')
    const meters = () => [...renderBrief(s).matchAll(/class="sc-stat-head"><span>([^<]+)<\/span>/g)].map((m) => m[1])
    expect(meters()).toEqual(['Job security', 'Civilatum'])
    s.job.heatKnown = true
    expect(meters()).toEqual(['Job security', 'Public heat', 'Civilatum'])
    s.incident.active = true
    expect(meters()).toEqual(['Job security', 'Public heat', 'Breach', 'Civilatum'])
  })

  it('keeps every morning tip to nine words', () => {
    for (const tip of TIPS) expect(tip.text.split(/\s+/).length, tip.text).toBeLessThanOrEqual(TIP_WORDS)
  })
})

// (user, 2026-11-28) "it's not stated that he has to care about his neighbors at the beginning". Nothing before
// the reveal says friendship matters: not the title, not the brief, not a tip, whatever the friendships stand at.
describe('the neighbours, unmentioned', () => {
  const ABOUT_THEM = /friend|rapport|neighbo|knock|errand/i
  it('says nothing about friendship on the title, the brief or in any tip before the reveal', () => {
    expect(titleWords().join(' ')).not.toMatch(ABOUT_THEM)
    const s = fixtureState('brief', 5)
    s.neighbors.list.forEach((n, i) => (n.friendship = (i % 9) - 3)) // snubbed, strangers and friends
    s.neighbors.notes = [{ neighborId: s.neighbors.list[0]!.id, askId: 'marjorie-notice', day: s.clock.day - 1 }]
    expect(s.neighbors.revealed).toBe(false)
    for (const morning of [createGame(5, 'standard'), s]) expect(briefWords(morning).join(' ')).not.toMatch(ABOUT_THEM)
    for (const tip of TIPS) expect(tip.text).not.toMatch(ABOUT_THEM)
  })
})

// Regression: a Tab press left focus on a grocery button, and every Enter (shown as Sleep) bought one more:
// 144 energy drinks in one live game.
describe('summary keys', () => {
  // (user, 2026-12-06) Groceries only at the bodega: the night's Groceries panel sells nothing.
  it('sells nothing at night: the Groceries panel shows how fed you are and what the fridge holds, with no button', () => {
    const s = fixtureState('summary', 5)
    s.economy.fridge = { ramen: 1, microwave_lasagna: 2 }
    loadState(s)
    const html = renderToStaticMarkup(<SummaryScreen />)
    const panel = html.slice(html.indexOf('aria-label="Groceries"')).replace(/<!-- -->/g, '')
    expect(panel).toMatch(/Fed <b[^>]*>\d+%<\/b>/)
    expect(panel).toContain('Fridge 3 of 4')
    expect(panel).toContain('Desk Ramen')
    expect(panel).toContain('Microwave Lasagna')
    expect(panel).not.toContain('<button')
    s.economy.fridge = {}
    loadState(s)
    expect(renderToStaticMarkup(<SummaryScreen />)).toContain('Empty. Food is at the bodega, out front.')
  })
})

// Regression: a save with a damaged info block left the title black for good (it threw while rendering).
describe('title', () => {
  const junk = ['{', 'null', '[]', '"save"', '42', '{"version":2}', '{"version":2,"info":{},"state":{}}', JSON.stringify({ version: 1, info: { day: 'x' }, state: null })]

  it('renders whatever storage holds', () => {
    for (const raw of junk) {
      localStorage.setItem('civilatum/save', raw)
      localStorage.setItem('civilatum/best', raw)
      localStorage.setItem('civilatum/realism', raw)
      const html = renderToStaticMarkup(<TitleScreen onStart={() => {}} />)
      expect(html).toContain('Start on Standard')
      if (raw !== 'null') expect(html).toMatch(/could not be read|another version/)
    }
  })

  // Regression: ?realism= in a shared link was ignored: the title selected Standard and Start made a Standard game.
  it('preselects the mode a link asks for, over the one this browser picked last', () => {
    localStorage.setItem('civilatum/realism', '"vibes"')
    vi.stubGlobal('location', { search: '?seed=12&realism=staff' })
    expect(renderToStaticMarkup(<TitleScreen onStart={() => {}} />)).toContain('Start on Staff Engineer')
    vi.stubGlobal('location', { search: '?realism=garbage' })
    expect(renderToStaticMarkup(<TitleScreen onStart={() => {}} />)).toContain('Start on Vibes')
  })

  it('names what Continue opens', () => {
    const s = fixtureState('summary', 5)
    s.clock.minute = 18 * 60
    saveGame(s, Date.now())
    const html = renderToStaticMarkup(<TitleScreen onStart={() => {}} />)
    expect(html).toContain(`Continue night ${s.clock.day}`)
    expect(html).toContain(`Opens the day ${s.clock.day} night report`)
  })
})

// Regression: the summary said "The agents do not sleep." while nothing moves between bedtime and 9:00 AM.
describe('overnight', () => {
  it('claims nothing runs in the night, and nothing does', () => {
    const s = fixtureState('busy', 8)
    s.clock.minute = WORK_END_MIN + 5
    sleepNow(s)
    expect(s.clock.phase).toBe('summary')
    loadState(s)
    const html = renderToStaticMarkup(<SummaryScreen />)
    expect(html).toContain('Sleep')
    expect(html).not.toMatch(/do not sleep|overnight|all night|while you sleep/i)
    // (The 9:00 AM usage reset does wake a limited agent: that is the morning, not the night.)
    const still = (g: GameState) => ({ runs: g.agents.list.map((a) => a.runLeft), progress: g.project.progress, breach: g.incident.breach })
    const before = still(s)
    dispatch(s, { type: 'clock/nextDay' })
    expect(still(s)).toEqual(before)
  })
})

// Regression: hiding the tab froze the clock, and the day snapped back to life the moment the tab returned.
describe('hidden tab', () => {
  it('pauses a running day, and nothing else', () => {
    const s = createGame(3)
    loadState(s)
    pauseDay()
    expect(s.clock.paused).toBe(false) // the brief has no clock to stop
    dispatch(s, { type: 'clock/startDay' })
    pauseDay()
    expect(s.clock.paused).toBe(true)
    expect(renderToStaticMarkup(<DayScreen />)).toContain('aria-label="Paused"')
  })
})

// Regression: a landscape phone was told to turn the screen sideways. (Narrowing the window mid-day also left the
// day running behind the notice; the notice now pauses it, which takes a browser to see: .shots/fix2/n3-narrow.mjs.)
describe('narrow-window notice', () => {
  const at = (w: number, h: number) => vi.stubGlobal('window', { innerWidth: w, innerHeight: h, addEventListener: () => {}, removeEventListener: () => {} })

  it('says what fixes this window', () => {
    at(720, 900)
    expect(renderToStaticMarkup(<WideNotice />)).toContain('Turn the screen sideways or widen the window')
    at(844, 390)
    const phone = renderToStaticMarkup(<WideNotice />)
    expect(phone).toContain('Make the window bigger, or open it on a computer with a keyboard.')
    expect(phone).not.toMatch(/sideways/)
    at(1440, 900)
    expect(renderToStaticMarkup(<WideNotice />)).toBe('')
  })
})
