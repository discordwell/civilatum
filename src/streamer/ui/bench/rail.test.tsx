// The bench's rail (play-w3f): after the Gear check or Shop tab, "Go live with" and "Terminals" were scrolled out of
// view with no tab back. Every section of the rail now has a tab in the jump bar, the rail's own top included.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { newGame } from '../../sim/testkit'
import { Rail } from './Panels'
import { SECTIONS } from './sections'

describe('the rail', () => {
  it('has a tab for every section in it, the layout and the terminals included', () => {
    const html = renderToStaticMarkup(<Rail s={newGame(2)} sections={SECTIONS} />)
    const scroll = html.slice(0, html.indexOf('bn-rail-jump'))
    // A section's own body may carry its name again (the shop's does): each name counts once.
    const sections = [...new Set([...scroll.matchAll(/data-section="([^"]+)"/g)].map((m) => m[1]))]
    const tabs = [...html.matchAll(/data-jump="([^"]+)"/g)].map((m) => m[1])
    expect(tabs).toEqual(sections)
    // The layout and the terminals sit in the first section, whose tab is the first.
    const top = scroll.slice(scroll.indexOf(`data-section="${tabs[0]}"`), scroll.indexOf(`data-section="${tabs[1]}"`))
    expect(top).toContain('Go live with')
    expect(top).toContain('Terminals')
    // Named by the panel the player comes back for, never as the red Go live button above it (verify-teach-w3g-r1).
    expect(html).toMatch(/data-jump="live">Terminals</)
    expect(html).not.toMatch(/data-jump="[^"]+">Go live</)
  })
})
