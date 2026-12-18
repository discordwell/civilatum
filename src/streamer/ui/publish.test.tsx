// Publish has a key (play-w3f: with every feature stamped the Roblox window's Publish was mouse-only). P in the Roblox
// window asks once, since publishing ends the run, and a second P while its toast shows publishes.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { FEATURE_IDS } from '../builds'
import { dispatch } from '../sim/core'
import { buildTo, stamp } from '../sim/systems/build'
import { goLive, newGame } from '../sim/testkit'
import type { GameState } from '../sim/types'
import { PUBLISH_BUTTON, publishKey } from './keys'
import type { KeyPress } from './keys'
import { loadState } from './store'
import { TOAST_MS, onToast } from './toasts'
import type { Toast } from './toasts'
import RobloxBody from './windows/roblox/body'

const P: KeyPress = { code: 'KeyP', key: 'p' }

function built(stamped: boolean): GameState {
  const s = newGame(9)
  buildTo(s, 10_000)
  if (stamped) stamp(s, FEATURE_IDS)
  goLive(s)
  dispatch(s, { type: 'desk/focus', pane: 'roblox' })
  return s
}

describe('P publishes from the Roblox window', () => {
  it('asks first, and publishes on a second P while the question shows', () => {
    const s = built(true)
    expect(publishKey(P, s, 1_000)).toEqual([])
    expect(publishKey(P, s, 1_000 + TOAST_MS - 1)).toEqual([{ type: 'build/publish' }])
  })

  // verify-teach-w3g-r2: the question showed at the top of chat, about 700 px from the Publish button the player was
  // looking at. It names the button, and the desk draws a toast that names an element just above it (desk/Toasts.tsx).
  it('asks by the Publish button: the question names the button the Roblox window draws', () => {
    const s = built(true)
    const shown: Toast[] = []
    const off = onToast((t) => shown.push(t))
    publishKey(P, s, 200_000)
    off()
    expect(shown).toHaveLength(1)
    expect(shown[0]!.title).toBe('Publish VIBESLOP now?')
    expect(shown[0]!.near).toBe(PUBLISH_BUTTON)
    loadState(s)
    const html = renderToStaticMarkup(<RobloxBody pane="roblox" cells={{ w: 6, h: 8 }} onAir focused />)
    expect(html).toMatch(new RegExp(`class="${PUBLISH_BUTTON.slice(1)}[ "]`))
    expect(publishKey(P, s, 200_001)).toEqual([{ type: 'build/publish' }]) // answered: the next test asks afresh
  })

  it('asks again when the second P comes after the question has gone', () => {
    const s = built(true)
    expect(publishKey(P, s, 50_000)).toEqual([])
    expect(publishKey(P, s, 50_000 + TOAST_MS + 1)).toEqual([])
  })

  it('with a stamp missing, sends it at once so the sim says what is missing, and ends nothing', () => {
    const s = built(false)
    expect(publishKey(P, s, 90_000)).toEqual([{ type: 'build/publish' }])
    dispatch(s, { type: 'build/publish' })
    expect(s.build.published).toBe(false)
  })

  it('is no key anywhere else: another window, a playtest, a build not yet whole, a chord', () => {
    const s = built(true)
    expect(publishKey({ ...P, alt: true }, s)).toBeNull()
    dispatch(s, { type: 'desk/focus', pane: 'chat' })
    expect(publishKey(P, s)).toBeNull()
    const early = newGame(9)
    buildTo(early, 9_000)
    goLive(early)
    dispatch(early, { type: 'desk/focus', pane: 'roblox' })
    expect(publishKey(P, early)).toBeNull()
  })
})
