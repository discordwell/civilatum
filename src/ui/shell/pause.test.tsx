import { readFileSync } from 'node:fs'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch } from '../../sim/core'
import { loadState } from '../store'
import { DayScreen } from './DayScreen'

// Regression: the pause screen was a see-through overlay, so Esc gave free time to read an email or a decision
// card with the clock stopped. The balance bot shipped two days sooner that way.
describe('pause', () => {
  it('marks the day as paused, and the stylesheet hides both laptops, the toasts and the door while it is', () => {
    const s = createGame(5)
    dispatch(s, { type: 'clock/startDay' })
    loadState(s)
    expect(renderToStaticMarkup(<DayScreen />)).toContain('class="day"')
    dispatch(s, { type: 'clock/pause', paused: true })
    const html = renderToStaticMarkup(<DayScreen />)
    expect(html).toContain('class="day is-paused"')
    expect(html).toContain('aria-label="Paused"')

    const css = readFileSync(new URL('./DayScreen.css', import.meta.url), 'utf8')
    const rule = css.match(/([^{}]*)\{\s*visibility:\s*hidden;?\s*\}/)?.[1] ?? ''
    for (const part of ['.day-view', '.day-toasts', '.day-demand']) expect(rule).toContain(`.day.is-paused ${part}`)
    const overlay = readFileSync(new URL('./Overlays.css', import.meta.url), 'utf8').match(/\.ov-pause \{[^}]*\}/)?.[0] ?? ''
    expect(overlay).toMatch(/background: rgb\(/) // opaque: no alpha, no blur to see through
  })
})

// (user, 2026-11-30) "type the words instead of keyboard mashing": the pause screen's controls say the run's mode.
describe('the controls on the pause screen', () => {
  it('say how the run types', () => {
    const s = createGame(5)
    dispatch(s, { type: 'clock/startDay' })
    dispatch(s, { type: 'clock/pause', paused: true })
    loadState(s, 'mash')
    const mash = renderToStaticMarkup(<DayScreen />)
    expect(mash).toContain('Type (mash)')
    expect(mash).toContain('hold-to-type')
    expect(mash).toContain('Allow, deny<')
    loadState(s, 'type')
    const typed = renderToStaticMarkup(<DayScreen />)
    expect(typed).not.toContain('Type (mash)')
    expect(typed).toContain('Type the words. Case and punctuation are free')
    expect(typed).toContain('Clear a typo')
    expect(typed).toMatch(/the day runs [\d.]+ times slower/)
    expect(typed).toContain('Allow, deny a command')
    loadState(s, 'mash')
  })
})
