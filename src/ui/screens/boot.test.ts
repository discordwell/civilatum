import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Regression: on a slow link the page was blank for 7 s (an empty #root), then every label was invisible while
// the display font loaded (font-display: block), then the fonts reflowed.
describe('first load', () => {
  it("shows the site's name in #root until React replaces it, with its styles inline", () => {
    const html = readFileSync(new URL('../../../index.html', import.meta.url), 'utf8')
    const root = html.match(/<div id="root">([\s\S]*?)<\/div>\s*<script/)?.[1] ?? ''
    expect(root).toMatch(/Legends of Vibe Coding/)
    expect(html).not.toMatch(/<link[^>]+stylesheet/)
  })

  it('never hides text while a font loads', () => {
    const css = readFileSync(new URL('../theme/tokens.css', import.meta.url), 'utf8')
    expect(css).not.toMatch(/font-display:\s*(block|auto)/)
  })
})
