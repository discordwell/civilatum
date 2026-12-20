import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUG_IDS } from './bugs'
import { botInput } from './bot'
import { bugsOnScreen } from './core'
import { step } from './engine'
import { Hud } from './Hud'
import { READOUTS, clockText } from './hudText'
import { TIERS, buildOfTier } from './ladder'
import { reportBug, startPlaytest } from './playtest'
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
    expect(/bv-faces|bv-exit-family/.test(html), 'family').toBe(has.includes('family'))
    s.toasts.push({ t: s.t, text: 'Frontflip  +500', trick: { name: 'Frontflip', points: 500 } })
    const trick = draw(s)
    expect(trick.includes('bv-trick'), 'trick popup').toBe(has.includes('trickPopup'))
    expect(trick.includes('Frontflip  +500'), 'trick toast').toBe(!has.includes('trickPopup'))
  })
})

// builds-open-defects: the HUD's opaque panels over the picture were not cover: a bug showing only under the gauges,
// the family row or a toast still counted. Each is marked for the view to pass as a cover.
describe('the panels the HUD draws over the picture', () => {
  const covered = (html: string) => [...html.matchAll(/class="([^"]*)"[^>]*data-cover/g)].map((m) => m[1]!.split(' ')[0] || 'span')
  it('mark the gauges, the family row and the toasts of Last Exit as cover', () => {
    const s = play(6, [], 20)
    s.toasts.push({ t: s.t, text: 'CRUNCH' })
    const marks = covered(draw(s))
    for (const panel of ['bv-exit-dist', 'bv-exit-gauges', 'span']) expect(marks).toContain(panel)
    expect(draw(s)).toMatch(/data-cover[^>]*>CRUNCH</)
  })
  it("mark Trail West's road card and supplies, and the rally panel", () => {
    expect(covered(draw(play(4, [], 8)))).toEqual(expect.arrayContaining(['bv-trail', 'bv-trail-supplies']))
    expect(covered(draw(play(2, [], 8)))).toContain('bv-rally')
  })
})

/** What gives each bug away in the HUD's markup. `only`: the HUD is the only place it shows, so on screen means shown. */
const SIGNS: { bug: BugId; shown: (html: string) => boolean; only: boolean }[] = [
  { bug: 'timerHours', shown: (h) => /\d:\d\d:\d\d:\d\d h/.test(h), only: true },
  { bug: 'everythingKickflip', shown: (h) => h.includes('Kickflip'), only: true },
  { bug: 'scoreNegative', shown: (h) => /bv-stunt-score"[^>]*>-|bv-trick-neg| {2}-\d/.test(h), only: true },
  // After one gate the counter reads full: 3/3 on the lot, all ten checkpoints on the highway.
  { bug: 'gatesShuffled', shown: (h) => />3\/3<|GATE 3\/3|CHECKPOINT 10\/10/.test(h), only: true },
  { bug: 'stormAhead', shown: (h) => />Ahead</.test(h), only: true },
  { bug: 'fuelBackwards', shown: (h) => [...h.matchAll(/>(\d+)%</g)].some((m) => Number(m[1]) > 100), only: false },
  { bug: 'pauseSoftlock', shown: (h) => h.includes('bv-stuck'), only: true },
  { bug: 'stopEverySecond', shown: (h) => h.includes('bv-card-again'), only: true },
  // Struck out on Last Exit's family row, greyed on Trail West's faces. She is also on the road behind, waving.
  { bug: 'grandmaRoof', shown: (h) => /class="bv-out">Grandma<|class="bv-face bv-out[^"]*" title="Grandma"/.test(h), only: false },
]

// verify-builds-r3 found Cone Rally's counter reading "Gate 3/3" for whole stretches in which B was refused, and Flip
// Lot's score negative for 25 s in which a report counted as a false alarm. verify-builds-w2-r1 found the same with
// Grandma struck out on the family row, 140 m after she fell off.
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

// verify-builds-w2-r1 found fuelBackwards counted the tick a full tank went past 1.0, while the gauge still rounded it
// to "100%" as a clean tank reads: B filed "Fuel goes up as you drive" 0.05 s into the drive.
it('counts fuelBackwards only once the fuel gauge reads differently from a clean tank', () => {
  const fuelText = (s: DriveState) => /bv-fuel[^"]*"[^>]*>.*?<b>(\d+)%<\/b>/.exec(draw(s))?.[1]
  for (const tier of [4, 5, 6] as Tier[]) {
    const on = startPlaytest({ tier, seed: 7, bugs: ['fuelBackwards'] })
    const off = startPlaytest({ tier, seed: 7, bugs: [] })
    let firstDiff: number | null = null
    for (let i = 0; i < 60 * 120 && firstDiff === null && on.phase !== 'over'; i++) {
      const input = botInput(on)
      step(on, input)
      step(off, { ...input })
      if (on.phase !== 'drive') continue
      const at = `tier ${tier} drive ${(on.t - on.driveStart).toFixed(2)} s`
      if (fuelText(on) !== fuelText(off)) {
        firstDiff = on.t
        // The tick the number first differs, B files it.
        expect(reportBug(structuredClone(on)), at).toEqual(['fuelBackwards'])
      } else expect(bugsOnScreen(on), `${at}: gauge ${fuelText(on)}% as a clean tank`).not.toContain('fuelBackwards')
    }
    expect(firstDiff, `tier ${tier}: the gauge never moved`).not.toBeNull()
  }
})

// verify-builds2-w3e-r1: Last Exit 1.0 reached its safe zone at 1,500 m, drove on, ran dry, and the end card said only
// "Out of gas".
it('leads the end card with the goal when the drive reached it and then ended another way', () => {
  const s = startPlaytest({ tier: 6, seed: 7, bugs: [] })
  while (s.phase !== 'drive') step(s, botInput(s))
  s.goalReached = true
  s.phase = 'over'
  s.endReason = 'fuel'
  const html = draw(s)
  expect(html).toMatch(/<h3>Goal reached<\/h3>/)
  expect(html).toContain('then out of gas')
  s.goalReached = false
  expect(draw(s)).toMatch(/<h3>Out of gas<\/h3>/)
})

// play3-first: a new player's first test ended on a 30 s cap he could not see. Every build shows the playtest's own
// clock while it drives, whatever its HUD is.
it.each(TIERS.map((t) => t.tier))('tier %i shows the seconds the playtest has left while it drives', (tier) => {
  const s = startPlaytest({ tier: tier as Tier, seed: 7, bugs: [] })
  while (s.phase !== 'drive') step(s, botInput(s))
  for (let i = 0; i < 60; i++) step(s, botInput(s))
  const cap = buildOfTier(tier as Tier).seconds
  expect(draw(s)).toMatch(new RegExp(`<div class="bv-left[ a-z-]*" data-cover=""><b>${cap - 1}</b> s left</div>`))
})

// play3-season: nothing said that a reached goal is safe, so a cleared test ran on to its cap on stream.
it('says on the clock, once the goal is reached, that the stamps are kept and what Esc does', () => {
  // A bug still hidden (the horn, never drawn here: no camera) leaves something to find: the test runs on.
  const s = startPlaytest({ tier: 3, seed: 7, bugs: ['hornStuck'] })
  while (!s.goalReached) step(s, botInput(s))
  expect(draw(s)).toContain(
    '<div class="bv-left bv-left-done" data-cover=""><b>Goal reached</b><span>Stamps kept. Esc ends the test</span></div>',
  )
  s.kept = []
  expect(draw(s)).toContain('<b>Goal reached</b><span>A bug showed: no stamp. Esc ends the test</span>')
  const clean = startPlaytest({ tier: 3, seed: 7, bugs: [] })
  while (!clean.goalReached) step(clean, botInput(clean))
  step(clean, botInput(clean))
  expect(draw(clean)).toContain('<b>Goal reached</b><span>Stamps kept. Ends in 3 s</span>')
})
