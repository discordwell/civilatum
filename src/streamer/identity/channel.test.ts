// The channel's name in the game's words (user, 2026-12-21: "Your fans will mostly refer to you by that name; we make a
// single small haiku API call to get some likely nicknames in case somebody types in some random shit"): the nicknames
// guessed with no server, the forms the texts take, and how a line calls the channel.
import { describe, expect, it } from 'vitest'
import * as chat from '../content/chat'
import * as coding from '../content/coding'
import * as mail from '../content/mail'
import * as screens from '../content/screens'
import * as titles from '../content/titles'
import { cleanName, graphemes } from '../../../nickname-server/rules.mjs'
import {
  CHANNEL_TOKEN,
  DEFAULT_CHANNEL,
  REAL_CHANNEL,
  NICK_EVERY,
  calledBy,
  channelTag,
  emotePrefix,
  fillChannel,
  hasChannel,
  localChannel,
  localNicks,
} from './channel'
import { SITE_NAME } from '../content/login'
import XQC_LINES from './xqc-lines.json'

const ci = (s: string): string => s.toLocaleLowerCase('en')

describe('localNicks: what chat types for a name, with no server', () => {
  const NAMES = [
    'xQc',
    'Pokimane',
    'summit1g',
    'shroud',
    'xX_Dark_Slayer_69_Xx',
    'Z',
    '1234567',
    'ゆうき',
    'Влад',
    '🔥',
    '👨‍👩‍👧 dad',
    'abcdefghijklmnopqrstuvwxy',
    'Pizza',
    'the',
    'Dark Slayer',
  ]

  it.each(NAMES)('gives two to four for %s: none empty, none the name, none twice, each a nickname length', (name) => {
    expect('name' in cleanName(name) && cleanName(name)).toEqual({ name }) // each is a name the login takes
    const nicks = localNicks(name)
    expect(nicks.length).toBeGreaterThanOrEqual(2)
    expect(nicks.length).toBeLessThanOrEqual(4)
    for (const n of nicks) {
      expect(n.trim()).toBe(n)
      expect(graphemes(n).length).toBeGreaterThanOrEqual(1)
      expect(graphemes(n).length).toBeLessThanOrEqual(16)
      expect(ci(n)).not.toBe(ci(name))
    }
    expect(new Set(nicks.map(ci)).size).toBe(nicks.length)
  })

  it('reads a gamer tag as chat does: the words without the digits, underscores and x wrapping, and its capitals', () => {
    expect(localNicks('xX_Dark_Slayer_69_Xx')).toEqual(['DarkSlayer', 'DS', 'Slayer', 'Dark'])
    expect(localNicks('Dark Slayer')).toEqual(['DarkSlayer', 'DS', 'Slayer', 'Dark'])
  })

  it('shortens one long word, and holds the last letter of a short one', () => {
    expect(localNicks('Pokimane')).toEqual(['Poki', 'Pokimaneee', 'big Pokimane'])
    expect(localNicks('Pizza')).toEqual(['Pizzaaa', 'big Pizza', 'lil Pizza'])
    expect(localNicks('Z')).toEqual(['Zzz', 'big Z', 'lil Z'])
    expect(localNicks('🔥')).toEqual(['🔥🔥🔥', 'big 🔥', 'lil 🔥'])
  })

  // verify-name-w3r-r1: 'S1mple' gave 'mple' (its S dropped as a one-letter crumb), 'Scripted_Player' gave 'Scr' (a cut
  // meant for one long word), and 'Poki' only 'Pokiii' and 'big Poki'.
  it('reads a digit standing for a letter as part of its word, cuts no name of words, and gives a short name three', () => {
    expect(localNicks('S1mple')).toEqual(['S1mpleee', 'big S1mple', 'lil S1mple'])
    expect(localNicks('n0thing')).not.toContain('thing')
    expect(localNicks('summit1g')).toEqual(['summit', 'summit1ggg', 'big summit1g'])
    expect(localNicks('Scripted_Player')).toEqual(['ScriptedPlayer', 'SP', 'Scripted', 'Player'])
    expect(localNicks('Poki')).toEqual(['Pokiii', 'big Poki', 'lil Poki'])
    expect(localNicks('Ninja')).toEqual(['Ninjaaa', 'big Ninja', 'lil Ninja'])
    expect(localNicks('a b')).toEqual(['ab', 'a bbb', 'big a b'])
    expect(localNicks('abcdefghijklmnopqrstuvwxy')).toEqual(['abcd', 'abcddd', 'big abcd'])
  })

  it('cuts an all-digit name as chat shortens a number', () => {
    expect(localNicks('1234567')[0]).toBe('123')
  })

  // verify-name-w3r-r1: a name with no letter, 15 to 25 characters long, got one nickname ('9'.repeat(25) -> ['999'],
  // fifteen emoji -> ['😂😂😂']): too long to be held or called big, it had only its start to go on.
  it('gives a long name with no letter its start, held and called big', () => {
    expect(localNicks('9'.repeat(25))).toEqual(['999', '99999', 'big 999'])
    expect(localNicks('123456789012345')).toEqual(['123', '12333', 'big 123'])
    expect(localNicks('😂'.repeat(15))).toEqual(['😂😂😂', '😂😂😂😂😂', 'big 😂😂😂'])
    expect(localNicks('_-'.repeat(12) + '_')).toHaveLength(3)
  })

  it('gives two to four for any name the login takes, of any characters and length', () => {
    const PARTS = ['a', 'Z', 'x', 'X', 'q', '1', '9', '0', '_', '-', '.', ' ', '!', '😂', '👨‍👩‍👧', 'ж', 'ゆ', 'é', 'Ä', '小']
    let seed = 7
    const dice = (n: number): number => ((seed = (Math.imul(seed, 1103515245) + 12345) >>> 0) >>> 8) % n
    for (let i = 0; i < 3000; i++) {
      const pool = PARTS.slice(0, 2 + dice(PARTS.length - 1)) // some names from a few kinds of character, some from all
      const raw = Array.from({ length: 1 + dice(25) }, () => pool[dice(pool.length)]!).join('')
      const c = cleanName(raw)
      if (!('name' in c) || c.name === '') continue
      const nicks = localNicks(c.name)
      expect(nicks.length, `${c.name} -> ${JSON.stringify(nicks)}`).toBeGreaterThanOrEqual(2)
      expect(nicks.length).toBeLessThanOrEqual(4)
      for (const n of nicks) {
        expect(n.trim()).toBe(n)
        expect(graphemes(n).length).toBeGreaterThanOrEqual(1)
        expect(graphemes(n).length).toBeLessThanOrEqual(16)
        expect(ci(n)).not.toBe(ci(c.name))
      }
      expect(new Set(nicks.map(ci)).size).toBe(nicks.length)
    }
  })
})

describe("the channel's forms", () => {
  it('writes the name as a handle and an emote prefix', () => {
    expect(channelTag('xQc')).toBe('xqc')
    expect(channelTag('Dark Slayer')).toBe('dark_slayer')
    expect(channelTag('xX_Dark_Slayer_69_Xx')).toBe('xx_dark_slayer_69_xx')
    expect(emotePrefix('xQc')).toBe('xqc')
    expect(emotePrefix('xX_Dark_Slayer_69_Xx')).toBe('slayer')
    expect(emotePrefix('🔥')).toBe('🔥')
  })

  // verify-name-w3r-r1: the test named 'streamr', so renaming the site (SITE_NAME, its one place) broke it.
  it("gives a name with no letter or digit the site's handle, whatever the site is called", () => {
    const tag = channelTag('🔥')
    expect(tag).toMatch(/^[\p{Ll}\p{Lo}\p{N}]+(_[\p{Ll}\p{Lo}\p{N}]+)*$/u)
    expect(ci(SITE_NAME).replace(/[^\p{L}\p{N}]+/gu, '')).toContain(tag.replace(/_/g, ''))
    expect(channelTag('...')).toBe(tag)
  })

  it('fills each token: lowercased, as written, in capitals, the handle, the emote', () => {
    const c = localChannel('DarkSlayer')
    expect(fillChannel('@{ch} hi {Ch} {CH} {chtag}watcher {chemote}L', c)).toBe(
      '@darkslayer hi DarkSlayer DARKSLAYER darkslayerwatcher slayerL',
    )
    expect(fillChannel('{name} and {pay} stay for their own fill', c)).toBe('{name} and {pay} stay for their own fill')
  })
})

describe('how a line calls the channel', () => {
  const c = { name: 'xX_Dark_Slayer_69_Xx', nicks: ['Slayer', 'dark slayer', 'DS'], from: 'server' as const }
  const keys = Array.from({ length: 4000 }, (_, id) => ({ seed: 4101, id }))

  it('uses the name most of the time and a nickname in a quarter of the lines, the same line the same way', () => {
    const said = keys.map((k) => calledBy(c, k, false))
    const share = said.filter((x) => x !== c.name).length / said.length
    expect(share).toBeGreaterThan(1 / 5)
    expect(share).toBeLessThan(1 / 3)
    expect(Math.abs(share - 1 / NICK_EVERY)).toBeLessThan(0.03)
    expect(new Set(said.filter((x) => x !== c.name))).toEqual(new Set(c.nicks))
    expect(keys.map((k) => calledBy(c, k, false))).toEqual(said)
    // Another run calls other lines by a nickname.
    const other = keys.map((k) => calledBy(c, { ...k, seed: 4102 }, false))
    expect(other).not.toEqual(said)
  })

  // (user, 2026-12-21) "Empty name should be Claudeus Maximus": the default has a space, and a mention is one word
  // (verify-name-w3r-r2: '@captain lagspike one more').
  it('mentions a name with a space as one word', () => {
    const d = localChannel(DEFAULT_CHANNEL)
    expect(DEFAULT_CHANNEL).toBe('Claudeus Maximus')
    expect(fillChannel('@{ch} hi {Ch}', d)).toBe('@claudeusmaximus hi Claudeus Maximus')
    for (const k of keys.slice(0, 400)) expect(calledBy(d, k, true)).not.toMatch(/\s/)
  })

  it('mentions with @ only by a nickname with no space in it', () => {
    for (const k of keys) expect(calledBy(c, k, true)).not.toBe('dark slayer')
    expect(fillChannel('@{ch} hello', { ...c, nicks: ['dark slayer'] }, keys.find((k) => calledBy(c, k, false) !== c.name)))
      .toBe('@xx_dark_slayer_69_xx hello')
  })

  it('never calls xQc, the real channel, anything else, and mail and screens by the name', () => {
    const x = localChannel(REAL_CHANNEL)
    for (const k of keys.slice(0, 400)) expect(calledBy(x, k, false)).toBe('xQc')
    expect(calledBy(c, undefined, false)).toBe(c.name)
  })

  // verify-name-w3r-r1: 'xqc' or 'XQC' typed in took nicknames on a quarter of the lines ('xqccc', 'big XQC'), which
  // read as typos for the real channel's name.
  it('takes xQc typed in any case for the real channel', () => {
    for (const name of ['xqc', 'XQC', 'Xqc']) {
      const x = localChannel(name)
      for (const k of keys.slice(0, 400)) {
        expect(calledBy(x, k, false)).toBe(name)
        expect(fillChannel('@{ch} hi {Ch}', x, k)).toBe(`@xqc hi ${name}`)
      }
    }
  })
})

/** Every string the content modules export, keys included. */
function strings(v: unknown, out: string[] = [], seen = new Set<unknown>()): string[] {
  if (typeof v === 'string') out.push(v)
  else if (v && typeof v === 'object' && !seen.has(v)) {
    seen.add(v)
    for (const [k, x] of Object.entries(v)) {
      if (!Array.isArray(v)) out.push(k)
      strings(x, out, seen)
    }
  }
  return out
}

describe('the game as xQc reads as it did before the name was chosen', () => {
  const all = strings([chat, mail, screens, titles, coding])
  const xqc = localChannel(REAL_CHANNEL)

  it('fills every token in the chat, mail, title and screen texts', () => {
    for (const t of all) expect(fillChannel(t, xqc, { seed: 1, id: 7 })).not.toMatch(CHANNEL_TOKEN)
  })

  // xqc-lines.json: every string of these modules that named the channel at cd71ef46, as it read there.
  it('gives back, word for word, each line that named xQc at cd71ef46', () => {
    const filled = new Map<string, number>()
    for (const t of all.filter(hasChannel)) {
      for (const key of [undefined, { seed: 4101, id: 3 }, { seed: 9, id: 12 }]) {
        const f = fillChannel(t, xqc, key)
        if (key) expect(f).toBe(fillChannel(t, xqc))
      }
      const f = fillChannel(t, xqc)
      filled.set(f, (filled.get(f) ?? 0) + 1)
    }
    const want = new Map<string, number>()
    for (const t of XQC_LINES) want.set(t, (want.get(t) ?? 0) + 1)
    for (const [t, n] of want) expect(filled.get(t) ?? 0, t).toBeGreaterThanOrEqual(n)
  })

  it('leaves no xqc in a string but the real person, in the lines his own words fill', () => {
    // A string left with xqc in it would reach the screen whatever the name. What refers to the real person stays in
    // comments, which are not strings. Listed with why in the builder's notes: none left.
    expect(all.filter((t) => /xqc/i.test(t))).toEqual([])
  })
})
