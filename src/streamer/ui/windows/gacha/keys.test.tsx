// Gacha Gamblor's buttons wear the keys that press them while the window has the keys (play-first10: Space and X
// appeared nowhere, so a keys player clicked).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { act, goLive, newGame } from '../../../sim/testkit'
import { loadState } from '../../store'
import GachaBody from './body'

describe('Gacha Gamblor window', () => {
  it('shows Space on Spin and X on ×10 while it has the keys, and no caps while it does not', () => {
    const s = newGame(5)
    act(s, { type: 'desk/show', pane: 'gacha' })
    goLive(s)
    loadState(s)
    const draw = (focused: boolean): string =>
      renderToStaticMarkup(<GachaBody pane="gacha" cells={{ w: 3, h: 8 }} onAir focused={focused} />)
    const keyed = draw(true)
    expect(keyed).toMatch(/class="gg-spin[^"]*"[^>]*>Spin .*?<kbd class="gg-cap">Space<\/kbd><\/button>/)
    expect(keyed).toMatch(/class="gg-ten[^"]*"[^>]*>×10 .*?<kbd class="gg-cap">X<\/kbd><\/button>/)
    expect(draw(false)).not.toContain('gg-cap')
  })
})
