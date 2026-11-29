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
