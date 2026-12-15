import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUG_IDS } from './bugs'
import { botInput } from './bot'
import { bugsOnScreen } from './core'
import { step } from './engine'
import { Hud } from './Hud'
import { READOUTS, clockText } from './hudText'
import { TIERS } from './ladder'
import { startPlaytest } from './playtest'
import { play } from './testkit'
import type { BugId, DriveState, Tier } from './types'

// The HUD as React draws it, checked against what the engine counts as on screen: a bug the HUD gives away can be
// reported exactly while the player can read it.

const draw = (s: DriveState) => renderToStaticMarkup(<Hud s={s} camera={null} canvas={null} onChoice={() => {}} />)

describe('the HUD of each build', () => {
  it.each(TIERS.map((t) => t.tier))('of tier %i has exactly the readouts the engine counts on', (tier) => {
    const s = play(tier as Tier, [], tier <= 1 ? 3 : 8)
    expect(s.phase).toBe('drive')
    const html = draw(s)
    const has = READOUTS[s.build]
    expect(html.includes(`bv-clock">${clockText(s)}<`), 'clock').toBe(has.includes('clock'))
    expect(html.includes('>Gate<'), 'gate counter').toBe(has.includes('gates'))
    expect(html.includes('bv-stunt-score'), 'score').toBe(has.includes('score'))
    expect(html.includes('>Fuel<'), 'fuel').toBe(has.includes('fuel'))
    expect(/>(Behind|Ahead)</.test(html), 'storm').toBe(has.includes('storm'))
    s.toasts.push({ t: s.t, text: 'Frontflip  +500', trick: { name: 'Frontflip', points: 500 } })
    const trick = draw(s)
    expect(trick.includes('bv-trick'), 'trick popup').toBe(has.includes('trickPopup'))
    expect(trick.includes('Frontflip  +500'), 'trick toast').toBe(!has.includes('trickPopup'))
  })
})

/** What gives each bug away in the HUD's markup. `only`: the HUD is the only place it shows, so on screen means shown. */
const SIGNS: { bug: BugId; shown: (html: string) => boolean; only: boolean }[] = [
  { bug: 'timerHours', shown: (h) => /\d:\d\d:\d\d:\d\d h/.test(h), only: true },
  { bug: 'everythingKickflip', shown: (h) => h.includes('Kickflip'), only: true },
  { bug: 'scoreNegative', shown: (h) => /bv-stunt-score">-|bv-trick-neg| {2}-\d/.test(h), only: true },
  // After one gate the counter reads full: 3/3 on the lot, all ten checkpoints on the highway.
  { bug: 'gatesShuffled', shown: (h) => />3\/3<|GATE 3\/3|CHECKPOINT 10\/10/.test(h), only: true },
  { bug: 'stormAhead', shown: (h) => />Ahead</.test(h), only: true },
  { bug: 'fuelBackwards', shown: (h) => [...h.matchAll(/>(\d+)%</g)].some((m) => Number(m[1]) > 100), only: false },
  { bug: 'pauseSoftlock', shown: (h) => h.includes('bv-stuck'), only: true },
  { bug: 'stopEverySecond', shown: (h) => h.includes('bv-card-again'), only: true },
]

// verify-builds-r3 found Cone Rally's counter reading "Gate 3/3" for whole stretches in which B was refused, and Flip
// Lot's score negative for 25 s in which a report counted as a false alarm.
it('counts a bug the HUD gives away as on screen exactly while the HUD shows it', () => {
  const seen = new Set<BugId>()
  // All bugs, and the HUD's bugs with and without the two that stop the drive early, so it gets to the gates, the
  // stops and the cards.
  const hud = SIGNS.map((x) => x.bug)
  const early: BugId[] = ['stormAhead', 'pauseSoftlock']
  const sets = [BUG_IDS, hud.filter((b) => !early.includes(b)), ['pauseSoftlock', 'stopEverySecond', 'fuelBackwards'] as BugId[]]
  for (const tier of [2, 3, 4, 5, 6] as Tier[]) {
    for (const bugs of sets) {
      const s = startPlaytest({ tier, seed: 5, bugs })
      for (let i = 0; i < 60 * 70 && s.phase !== 'over'; i++) {
        step(s, botInput(s))
        if (i % 3 !== 0 || (s.phase as string) === 'over') continue
        const html = draw(s)
        const onScreen = bugsOnScreen(s)
        for (const sign of SIGNS.filter((x) => s.bugs.includes(x.bug))) {
          const shown = sign.shown(html)
          const at = `tier ${tier} t ${s.t.toFixed(2)}: ${sign.bug}`
          if (shown) seen.add(sign.bug)
          if (shown) expect(onScreen, `${at} shows`).toContain(sign.bug)
          if (sign.only && !shown && !s.paused) expect(onScreen, `${at} does not show`).not.toContain(sign.bug)
        }
      }
    }
  }
  expect([...seen].sort(), 'every sign showed at least once').toEqual(SIGNS.map((x) => x.bug).sort())
})
