import { expect, it, vi } from 'vitest'
import { Sink } from '../../deadwatch/ending/mesh'
import { game } from '../games/alp'
import { buildNow } from '../land/build'
import { create } from '../ride'
import type { V3 } from '../types'

/** A card that there is not: it has nothing against anything, and draws nothing. What it was asked for is counted all the same. */
const card = new Proxy({
  FRAMEBUFFER_COMPLETE: 1, getExtension: () => null, getParameter: () => 16384, getError: () => 0, getProgramParameter: () => true, getUniformBlockIndex: () => 0, isContextLost: () => false, checkFramebufferStatus: () => 1,
} as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : /^[A-Z\d_]+$/.test(String(k)) ? 0 : () => ({})) })
// Its strokes are drawn with a pen, and there is none either.
vi.mock('./marks', async (real) => ({ ...await real<object>(), marks: function* () { return {} } }))

vi.mock('./alp/print', () => ({ printedLabel: () => ({}) }))

// The apple tree was in no film: its leaves were made by nobody but `warm`, and the page that makes the films asks the painter for its pictures only (2027-01-01).
it('whoever asks for one picture has all of the world in it, also where nobody has warmed the painter', async () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('location', { search: '' })
  vi.stubGlobal('window', {})
  const { painter } = await import('./index')
  const canvas = Object.assign(new EventTarget(), { width: 192, height: 108, clientWidth: 192, clientHeight: 108, getContext: () => card }) as unknown as HTMLCanvasElement
  // The tree alone is enough, and quick to build.
  const w = buildNow({ ...game.map, places: game.map.places.filter((p) => p.id === 'tree') }), s = create(w, { seed: 3, ride: 'wheel' }), p = painter(canvas), [x, y, z] = w.spots['tree.climb']!.at
  const at: V3 = [x + 30, y + 30, z + 30]
  p.draw(w, s, { at, aim: [x, y + 15, z], up: [0, 1, 0], wide: 1, talk: 0 }, new Sink(), 0, { style: 'alp', fine: true })
  expect(Object.entries(p.cost.parts).filter(([, n]) => n > 0).map(([what]) => what)).toEqual(expect.arrayContaining(['what stands', 'what stands: tree', 'what stands: land']))
})
