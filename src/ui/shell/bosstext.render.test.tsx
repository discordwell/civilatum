// (user, 2026-11-29) "They get a text message from their boss at every threshold, with the final one being a
// notification that they've been put on a performance improvement plan." The text drawn as it lands, wherever you
// are, and kept in the phone.
import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BOSS } from '../../content/boss'
import { createGame, dispatch, step } from '../../sim/core'
import { JOB_TUNING } from '../../sim/systems/job'
import { TICK_SEC } from '../../sim/types'
import type { GameState, View } from '../../sim/types'
import { spot } from '../../sim/world'
import { HUD_H } from '../kit'
import { PHONE_TEXTS, PhonePanel } from '../world/WorldPanels'
import { loadState } from '../store'
import { SHOW_SEC, bossNotice } from './BossText'
import { DayScreen } from './DayScreen'

/** Day 2 (no floor) at `view`, nobody moving but the clock. */
function at(view: View, x?: number): GameState {
  const s = createGame(3)
  s.mods.workLoad = 0
  s.mods.probeRate = 0
  s.mods.dropInRate = 0
  s.neighbors.dropIns = []
  s.clock.day = 2
  dispatch(s, { type: 'clock/startDay' })
  Object.assign(s.player, { view, x: x ?? s.player.x })
  return s
}
/** Job security falls to `to` and the boss reads it on the next tick: the first text it sends lands now. */
function fallTo(s: GameState, to: number): void {
  s.job.security = to
  step(s, TICK_SEC)
}
/** Job security held at `to` until the boss has texted every rung it passes (each waits its turn). */
function settleAt(s: GameState, to: number): void {
  const waiting = () => s.job.boss.rung < JOB_TUNING.boss.rungs.length && to <= JOB_TUNING.boss.rungs[s.job.boss.rung]!.at
  let ticks = 0
  do {
    s.job.security = to
    step(s, TICK_SEC)
  } while (waiting() && ++ticks < 1000)
}
function play(s: GameState, sec: number): void {
  for (let i = 0; i < Math.round(sec / TICK_SEC); i++) step(s, TICK_SEC)
}
function draw(s: GameState): string {
  loadState(s)
  return renderToStaticMarkup(<DayScreen />)
}
const hudOf = (html: string) => html.slice(html.indexOf('<header class="hud"'), html.indexOf('</header>'))
const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/'/g, '&#x27;').replace(/"/g, '&quot;')
/** The banner sits in the HUD's band, outside the view: drawn after the HUD and before the view's own markup. */
function bannerOutsideView(html: string): boolean {
  const hud = html.indexOf('class="day-hud"')
  const banner = html.indexOf('class="bt')
  const view = html.indexOf('class="day-view"')
  return hud >= 0 && hud < banner && banner < view
}

describe('a text from your boss, drawn where it lands', () => {
  const places: [string, () => GameState][] = [
    ['out in the hallway', () => at('hallway', 160)],
    ['on the street', () => at('street', spot('street/bodega').x)],
    ['at the work laptop', () => at('work')],
    ['at the home laptop', () => at('home', spot('room/bed').x)],
  ]
  for (const [where, make] of places) {
    it(`${where}: over the HUD, outside the view, with who sent it and the words, for ${SHOW_SEC} s`, () => {
      const s = make()
      expect(draw(s)).not.toContain('class="bt')
      fallTo(s, 59)
      const text = s.job.boss.texts.at(-1)!
      const html = draw(s)
      expect(html).toContain('class="bt"')
      expect(html).toContain(BOSS.name)
      expect(html).toContain(escape(text.text))
      expect(bannerOutsideView(html)).toBe(true)
      play(s, SHOW_SEC - 0.3)
      expect(draw(s)).toContain('class="bt bt-leaving"')
      play(s, 0.4)
      expect(bossNotice(s)).toBeNull()
      expect(draw(s)).not.toContain('class="bt')
    })
  }

  it('the PIP is drawn as it lands, and nothing is drawn as the job goes on to 0', () => {
    const s = at('hallway', 160)
    settleAt(s, 20)
    expect(s.job.boss.texts.at(-1)!.kind).toBe('pip')
    expect(draw(s)).toMatch(/performance improvement plan/i)
    play(s, SHOW_SEC)
    fallTo(s, 3)
    expect(draw(s)).not.toContain('class="bt')
  })

  it('a fall past several rungs draws each text in turn, the next only once the last has gone', () => {
    // Regression (check, 2026-11-29): a fall past two rungs texted only the deeper one.
    expect(SHOW_SEC).toBeLessThan(JOB_TUNING.boss.spacingSec)
    const s = at('hallway', 160)
    s.job.security = 25
    const shown: string[] = []
    for (let i = 0; i < (3 * JOB_TUNING.boss.spacingSec) / TICK_SEC; i++) {
      step(s, TICK_SEC)
      const t = bossNotice(s)
      if (t && shown.at(-1) !== t.kind) shown.push(t.kind)
      if (t) expect(s.clock.elapsedSec - t.sec).toBeLessThan(SHOW_SEC)
    }
    expect(shown).toEqual(['noticed', 'concerned', 'talk'])
  })

  it('a text from an earlier day is not drawn, nor on the night summary', () => {
    const s = at('hallway', 160)
    fallTo(s, 59)
    s.clock.day = 3
    expect(bossNotice(s)).toBeNull()
    s.clock.day = 2
    s.clock.phase = 'summary'
    expect(bossNotice(s)).toBeNull()
  })

  it('(user, 2026-11-29) covers the heat and Civilatum cells and nothing else, whatever widths the HUD columns take', () => {
    // Regression (check, 2026-12-06): the banner sat at a fixed 584 px worked out from the old columns, so when the
    // hunger cell joined the HUD it fell over the job security cell. It is drawn inside the HUD's grid now and placed
    // on its named lines, from heat to the buttons, and each named column is the cell of that name, in order.
    const s = at('hallway', 160)
    fallTo(s, 59)
    s.job.heatKnown = true // every cell drawn: the internet has noticed you
    const header = hudOf(draw(s))
    expect(header).toContain('class="bt"')

    const rule = readFileSync(new URL('./BossText.css', import.meta.url), 'utf8').match(/\.bt \{[^}]*\}/)?.[0] ?? ''
    expect(rule).toMatch(/\n\s*grid-column: heat \/ look;/)
    expect(rule).not.toMatch(/\n\s*(left|right|width): \d{2,}px/) // no offset worked out by hand

    const hudCss = readFileSync(new URL('./Hud.css', import.meta.url), 'utf8')
    const columns = hudCss.match(/\n\s*grid-template-columns: ([^;]*);/)?.[1] ?? ''
    const lines = [...columns.matchAll(/\[(\w+)\]/g)].map((m) => m[1]!)
    const cells: string[] = []
    for (const [, cls] of header.matchAll(/class="([^"]*)"/g)) {
      const cell = cls!.split(' ').find((c) => lines.includes(c.replace(/^hud-/, '')))?.replace(/^hud-/, '')
      if (cell && !cells.includes(cell)) cells.push(cell)
    }
    expect(cells).toEqual(lines)
    expect(lines.slice(lines.indexOf('heat'), lines.indexOf('look'))).toEqual(['heat', 'tier'])
    expect(lines.indexOf('security')).toBeLessThan(lines.indexOf('heat'))

    // (user, 2026-12-06) Before the internet notices you there is no heat cell: the tier takes the heat column too,
    // so the banner over them still covers only the Civilatum cell, and the buttons keep their own column.
    s.job.heatKnown = false
    const early = hudOf(draw(s))
    expect(early).toContain('class="bt"')
    expect(early).not.toContain('Public heat')
    expect(early).toMatch(/class="hud-cell hud-tier hud-tier-wide"/)
    expect(hudCss).toMatch(/\n\.hud-tier-wide \{ grid-column: heat \/ look; \}/)
  })

  it('stays inside the HUD band (clear of the knock band under it), takes no click, and hides while paused', () => {
    const css = readFileSync(new URL('./BossText.css', import.meta.url), 'utf8')
    const rule = css.match(/\.bt \{[^}]*\}/)?.[0] ?? ''
    expect(rule).toContain('pointer-events: none')
    const px = (prop: string) => Number(rule.match(new RegExp(`\\n\\s*${prop}: (\\d+)px`))?.[1])
    expect(px('top') + px('max-height')).toBeLessThanOrEqual(HUD_H)
    const day = readFileSync(new URL('./DayScreen.css', import.meta.url), 'utf8')
    expect(day.match(/([^{}]*)\{\s*visibility:\s*hidden;?\s*\}/)?.[1]).toContain('.day.is-paused .bt')
  })
})

describe('the phone keeps your boss texts', () => {
  const phone = (s: GameState) => renderToStaticMarkup(<PhonePanel s={s} onOrder={() => {}} onClose={() => {}} />)

  it('nothing until she has texted', () => {
    const s = at('room', 50)
    expect(phone(s)).not.toContain('rm-texts')
  })

  it(`the last ${PHONE_TEXTS}, oldest first, each with its day and time`, () => {
    const s = at('room', 50)
    for (const x of [59, 44, 29, 70, 58]) settleAt(s, x) // noticed, concerned, talk, noticed
    const texts = s.job.boss.texts
    expect(texts.map((t) => t.kind)).toEqual(['noticed', 'concerned', 'talk', 'noticed'])
    const html = phone(s)
    expect(html).toContain(BOSS.name)
    expect(html).not.toContain(escape(texts[0]!.text))
    const where = texts.slice(-PHONE_TEXTS).map((t) => html.indexOf(escape(t.text)))
    expect(where.every((i) => i > 0)).toBe(true)
    expect([...where].sort((a, b) => a - b)).toEqual(where)
    expect(html).toContain('Day 2, 9:')
  })

  it('sits under Hungr, so the food stays in view when the phone opens', () => {
    const s = at('room', 50)
    settleAt(s, 20)
    const html = phone(s)
    expect(html.indexOf('Hungr')).toBeGreaterThan(0)
    expect(html.indexOf('rm-texts')).toBeGreaterThan(html.lastIndexOf('rm-hungr'))
    expect(html).not.toContain('Groceries') // the phone sells none (user, 2026-12-06)
  })
})
