// Type mode (user, 2026-11-30): "I'd like to try a system where you have to type the words instead of keyboard
// mashing--slow the game progression down proportionately." The keys' rules, the hands they leave, and the pace.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PROMPTS } from '../../content/chatter'
import { EMAILS } from '../../content/work'
import { DECOY_REPLIES } from '../../content/work-decoys'
import { createGame } from '../../sim/core'
import { BASE_MODS } from '../../sim/systems/upgrades'
import { clearMark, handOn, marked, resetHands, typeKey, typingRatio } from './hands'
import { clearTo, completesTo, cursorAt, keyedChars, pressKey, waitsOnSpace } from './model'
import type { KeyResult } from './model'
import { TypeAhead } from './TypeAhead'
import { MASH_KEYS_PER_SEC, MASH_TIME_SHARE, PROMPT_KEY_SHARE, TYPED_KEYS_PER_CHAR, TYPIST_WPM, mashCharsPerSec, timeScaleOf, typeTimeScale, typedCharsPerSec, typedOverMashed } from './pace'

/** Type `keys` into `text` from the start, one key at a time, as the screens do; returns what got in. */
function typeAll(text: string, keys: string, ratio = 1): { at: number; results: KeyResult['kind'][] } {
  let at = 0
  let credit = 0
  const results: KeyResult['kind'][] = []
  for (const k of keys) {
    const r = pressKey(text, at, k, credit, ratio)
    results.push(r.kind)
    if (r.kind === 'right' || r.kind === 'complete') {
      at = r.to
      credit = r.credit
    }
  }
  return { at, results }
}

describe('a key in type mode', () => {
  it('advances on the right next letter only, and a wrong one leaves the text where it was', () => {
    const text = 'Add a hex grid'
    expect(pressKey(text, 0, 'a')).toEqual({ kind: 'right', to: 1, credit: 0 })
    expect(pressKey(text, 1, 'd')).toMatchObject({ kind: 'right', to: 2 })
    expect(pressKey(text, 1, 'x')).toEqual({ kind: 'wrong' })
    expect(typeAll(text, 'add a hex grid').at).toBe(text.length)
    const slip = typeAll(text, 'adf a')
    expect(slip.results).toEqual(['right', 'right', 'wrong', 'wrong', 'wrong'])
    expect(slip.at).toBe(2) // nothing typed is ever lost, and nothing wrong goes in
  })

  it('forgives case and accents', () => {
    expect(typeAll('Approved. Renew it', 'APPROVED rEnEw IT').at).toBe(18)
    expect(pressKey('café', 3, 'e')).toMatchObject({ kind: 'right', to: 4 })
    expect(pressKey('cafe', 3, 'É')).toMatchObject({ kind: 'right', to: 4 })
  })

  it('fills in punctuation and digits, and takes one space between words', () => {
    // Punctuation after a letter goes in with it; digits never type (they choose options), so they fill in too.
    const text = 'Done. Tiles reveal within 2 hexes, ok?'
    expect(pressKey(text, 3, 'e')).toMatchObject({ kind: 'right', to: 5 })
    expect(typeAll(text, 'done tiles reveal within hexes ok').at).toBe(text.length)
    expect(keyedChars('a - b').map(Number).join('')).toBe('11001')
    expect(keyedChars('"Go" now').map(Number).join('')).toBe('01101111')
    // A leading quote is filled in by the first letter's key.
    expect(pressKey('"Go" now', 0, 'g')).toMatchObject({ kind: 'right', to: 2 })
    expect(cursorAt('"Go" now', 0)).toBe(1)
  })

  it('lets punctuation keys and a second space go by, unmarked', () => {
    const text = 'word - word'
    expect(pressKey(text, 4, '-')).toEqual({ kind: 'harmless' })
    expect(typeAll(text, 'word - word').at).toBe(text.length) // the typist who types the dash
    expect(typeAll(text, 'word word').at).toBe(text.length) // and the one who does not
    expect(pressKey(text, 0, ' ')).toEqual({ kind: 'harmless' }) // a space before the first word
    expect(pressKey('ab cd', 1, ' ')).toEqual({ kind: 'wrong' }) // a space where a letter is missing is a typo
  })

  it('says when nothing is left, and a text of only punctuation goes in on any letter', () => {
    expect(pressKey('Ok.', 3, 'a')).toEqual({ kind: 'done' })
    expect(pressKey('Ok.', 3, '.')).toEqual({ kind: 'harmless' }) // the typist who types the full stop
    expect(pressKey('...', 0, 'a')).toMatchObject({ kind: 'right', to: 3 })
  })
})

describe('typing speed in type mode', () => {
  // What makes a masher's key type more makes a typist's type less, and hunger slows both.
  // Regression (user, 2026-12-01: "I hit keys and they weren't being registered"): hangry, 2 right keys in 5 typed
  // nothing, so the cursor fell a letter behind a typist's fingers and every key after it was a typo: typing a prompt
  // straight through got 3 keys of 44 in.
  it('types every right key, hangry or not: a typist who types the text straight through gets all of it in', () => {
    for (const text of [PROMPTS[0]!, EMAILS.find((e) => e.replyText)!.replyText!]) {
      for (const ratio of [1, 0.6, 0.6 * 1.25]) {
        const typed = typeAll(text, text, ratio)
        expect(typed.at).toBe(text.length)
        expect(typed.results.filter((k) => k === 'wrong' || k === 'done')).toEqual([])
      }
    }
    expect(pressKey('ab', 0, 'a', 0, 0.6)).toEqual({ kind: 'right', to: 1, credit: 0 }) // nothing banks below 1
  })

  it('hangry, clears only the word you are on: the rest is fog', () => {
    const text = 'Add a hex grid, then fog.'
    expect(clearTo(text, 0)).toBe(3) // "Add"
    expect(clearTo(text, 1)).toBe(3)
    expect(clearTo(text, 3)).toBe(5) // waiting on the space: " a"
    expect(clearTo(text, 10)).toBe(15) // "grid," with its comma
    expect(clearTo(text, 21)).toBe(text.length)
    const markup = renderToStaticMarkup(<TypeAhead text={text} at={6} credit={0} ratio={0.6} mark={null} fog />)
    const [clear, fog] = markup.split('<span class="tt-fog"').map((m) => m.replace(/^[^>]*>/, '').replace(/<[^>]+>/g, ''))
    expect(clear).toBe('hex')
    expect(fog).toBe(' grid, then fog.')
    expect(renderToStaticMarkup(<TypeAhead text={text} at={6} credit={0} ratio={1} mark={null} />)).not.toContain('tt-fog')
  })

  it('knows when the cursor waits on the space between two words', () => {
    // The Space that unmutes a callout types it too (WorkScreen), or every letter after it would be a typo.
    expect(waitsOnSpace('ab cd', 2)).toBe(true)
    expect(waitsOnSpace('ab, cd', 2)).toBe(true) // the comma fills itself in
    expect(waitsOnSpace('ab cd', 1)).toBe(false)
    expect(waitsOnSpace('ab cd', 3)).toBe(false)
    expect(waitsOnSpace('ab', 2)).toBe(false)
  })

  it('finishes a word on Space once research has banked its other letters', () => {
    const text = 'reveal within hexes'
    let at = 0
    let credit = 0
    const press = (k: string) => {
      const r = pressKey(text, at, k, credit, 2)
      if (r.kind === 'right' || r.kind === 'complete') ({ to: at, credit } = r)
      return r.kind
    }
    // Before any letter of the word, a Space only says it is one too many.
    expect(press(' ')).toBe('harmless')
    for (const k of 'rev') expect(press(k)).toBe('right')
    expect(completesTo(text, at, credit, 2)).toBe(6) // "eal" underlined, Space finishes it
    expect(press(' ')).toBe('complete')
    expect(at).toBe(7) // "reveal " in: four keys for seven characters, about the 2 a masher's key gets
    // At the game's base speed nothing banks, and Space never finishes a word.
    expect(completesTo(text, 3, 0, 1)).toBeNull()
    expect(pressKey(text, 3, ' ', 0, 1)).toEqual({ kind: 'wrong' })
  })

  it('takes the ratio from the sim: research and hunger, against the base', () => {
    const s = createGame(1)
    expect(typingRatio(s, 'home')).toBe(1)
    expect(typingRatio(s, 'work')).toBe(1)
    s.mods.charsPerKey = BASE_MODS.charsPerKey + 1
    expect(typingRatio(s, 'home')).toBeCloseTo(4 / 3)
    expect(typingRatio(s, 'work')).toBe(1)
    s.economy.hunger = 0
    expect(typingRatio(s, 'work')).toBeCloseTo(0.6)
  })
})

describe('the hands', () => {
  it('marks a wrong key until a right key or Backspace, on that target only', () => {
    resetHands()
    expect(typeKey('work', 'e1', 'hello', 0, 'x', 1).kind).toBe('wrong')
    expect(marked('work', 'e1', 0)).toBe(true)
    expect(handOn('work', 'e1', 0).mark?.key).toBe('x')
    expect(marked('work', 'e2', 0)).toBe(false)
    expect(marked('home', 'e1', 0)).toBe(false)
    expect(clearMark('work', 'e1')).toBe(true)
    expect(marked('work', 'e1', 0)).toBe(false)
    expect(clearMark('work', 'e1')).toBe(false) // a second Backspace is the key's own again

    typeKey('work', 'e1', 'hello', 0, 'x', 1)
    expect(typeKey('work', 'e1', 'hello', 0, 'h', 1)).toMatchObject({ kind: 'right', to: 1 })
    expect(marked('work', 'e1', 0)).toBe(false)

    // Another email drops the mark; the bank stays with the typist.
    typeKey('home', 'a1', 'abc', 0, 'z', 1)
    typeKey('home', 'a2', 'abc', 0, 'a', 1)
    expect(marked('home', 'a1', 0)).toBe(false)
  })
})

describe('the pace', () => {
  it('runs mash at full speed and type mode slower by the time typing the words adds, and no more', () => {
    expect(timeScaleOf('mash')).toBe(1)
    expect(timeScaleOf('type')).toBe(typeTimeScale())
    // 9 keys a second at 3 or 4 characters, against 40 words a minute: typing is about a ninth as fast.
    expect(MASH_KEYS_PER_SEC).toBe(9)
    expect(TYPIST_WPM).toBe(40)
    expect(PROMPT_KEY_SHARE).toBeGreaterThan(0.3)
    expect(PROMPT_KEY_SHARE).toBeLessThan(0.7)
    expect(typedOverMashed()).toBeCloseTo(typedCharsPerSec() / mashCharsPerSec())
    expect(typedOverMashed()).toBeGreaterThan(0.1)
    expect(typedOverMashed()).toBeLessThan(0.125)
    // A mashed day's real time, with its mashing typed instead, is the typed day's: what is left for everything else
    // is the same. About 1.7 times slower, not 9 (which made a run about 13 hours).
    const typedDay = 1 - MASH_TIME_SHARE + MASH_TIME_SHARE / typedOverMashed()
    expect(1 / typeTimeScale()).toBeCloseTo(typedDay, 12)
    expect(typeTimeScale()).toBeGreaterThan(0.5)
    expect(typeTimeScale()).toBeLessThan(0.7)
  })

  it('counts the keys a typist presses per character from the corpus, as typing-pace.ts measured', () => {
    const keysPerChar = (texts: string[]) => {
      let keys = 0
      let chars = 0
      for (const t of texts) {
        keys += keyedChars(t).filter(Boolean).length
        chars += t.length
      }
      return keys / chars
    }
    const replies = [...EMAILS.map((e) => e.replyText ?? ''), ...Object.values(DECOY_REPLIES)].filter(Boolean)
    const weighted = PROMPT_KEY_SHARE * keysPerChar([PROMPTS.join(' ')]) + (1 - PROMPT_KEY_SHARE) * keysPerChar(replies)
    expect(Math.abs(weighted - TYPED_KEYS_PER_CHAR)).toBeLessThan(0.005)
  })
})
