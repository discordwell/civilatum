import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import type { FixtureName } from '../sim/fixtures'
import { TICK_SEC } from '../sim/types'
import { PhaseScreen } from './App'
import { LiveScreen } from './live/LiveScreen'
import { loadState } from './store'
import { BODIES, STRAY_BODIES, bodyFor } from './windows/registry'
import { Placeholder } from './windows/Placeholder'

const draw = (name: FixtureName, then?: (s: ReturnType<typeof fixtureState>) => void): string => {
  const s = fixtureState(name)
  then?.(s)
  loadState(s)
  return renderToStaticMarkup(<PhaseScreen />)
}

describe('one screen per phase', () => {
  it.each([
    ['fresh', 'Go live'],
    ['bench', 'Yesterday'],
    ['midRun', 'LIVE'],
    ['lateRun', 'LIVE'],
    ['summary', 'Next day'],
    ['won', 'Published.'],
    ['lost', 'Chat left.'],
  ] as const)('%s shows its screen and its way onward', (name, words) => {
    expect(draw(name)).toContain(words)
  })
})

describe('the live screen', () => {
  it('says "This is streaming." while nothing but the facecam is in the frame', () => {
    const html = draw('fresh', (s) => dispatch(s, { type: 'clock/goLive' }))
    expect(html).toContain('This is streaming.')
    const gacha = draw('fresh', (s) => {
      dispatch(s, { type: 'clock/goLive' })
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
    })
    expect(gacha).not.toContain('This is streaming.')
  })

  it('draws every window of the desk, minimized ones only in the strip', () => {
    const s = fixtureState('lateRun')
    loadState(s)
    const html = renderToStaticMarkup(<LiveScreen />)
    for (const w of s.desk.windows) {
      const drawn = html.includes(`data-window="${w.id}"`)
      expect(drawn).toBe(!w.minimized)
    }
  })

  it('shows the facecam with the expression the sim reports', () => {
    const face = (expr: 'happy' | 'frustrated'): string =>
      draw('fresh', (s) => {
        dispatch(s, { type: 'clock/goLive' })
        dispatch(s, { type: 'stream/emote', expr })
        step(s, TICK_SEC)
      })
    expect(face('happy')).toMatch(/data-expr="happy"[^>]*>Happy</)
    expect(face('frustrated')).toMatch(/data-expr="frustrated"[^>]*>Frustrated</)
  })
})

describe('the window bodies', () => {
  it('come from ui/windows/<kind>/body.tsx, each folder named for a kind of pane', () => {
    expect(STRAY_BODIES).toEqual([])
    expect(BODIES.facecam).toBeDefined()
    expect(bodyFor('facecam')).not.toBe(Placeholder)
  })

  it('are a labelled placeholder for a kind with no body yet', () => {
    const missing = (['chat', 'gacha', 'overlock', 'terminal', 'roblox', 'inbox'] as const).find((k) => !BODIES[k])
    if (!missing) return
    expect(bodyFor(missing)).toBe(Placeholder)
  })
})
