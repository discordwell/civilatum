import { clamp, hex, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { STUFF, type Site, type State } from '../../types'
import { cursorOf, secs } from './state'

// Far out in the sea, before the edge of it, stands the scroll bar of the world. How high its handle is tells how high he is: at the bottom by the water, at the top with the
// basket on the Heap. When the hand pulls the page away under him it goes along. Whoever swims out there and squeaks wants to be chased again.

export const AT: V3 = [371, 0, -26]
const HIGH = 92, WIDE = 6, DEEP = 2.6, BUTTON = 11, HANDLE = 17
/** The height at which he is at the top of the page. */
const TOP = 76
const track: RGB = hex(0xe4e8f0), rim: RGB = hex(0x15131f), button: RGB = hex(0xfafbfd), handle: RGB = hex(0x8c96ab), held: RGB = hex(0x1b5cff)

/** A box that looks west, with a black rim: from y0 to y1, `w` to each side, its face at `x`. */
function slab(s: Sink, y0: number, y1: number, w: number, x: number, deep: number, c: RGB, edge = 0.5): void {
  const [cx, , cz] = AT
  const face = (a: number, b: number, h0: number, h1: number, at: number, tint: RGB): void =>
    s.quad([at, h0, cz + b], [at, h0, cz + a], [at, h1, cz + a], [at, h1, cz + b], [-1, 0, 0], tint, STUFF.flat)
  face(-w - edge, w + edge, y0 - edge, y1 + edge, cx + x + 0.15, rim)
  face(-w, w, y0, y1, cx + x, c)
  for (const k of [-1, 1]) s.quad([cx + x + 0.15, y0 - edge, cz + k * (w + edge)], [cx + deep, y0 - edge, cz + k * (w + edge)], [cx + deep, y1 + edge, cz + k * (w + edge)], [cx + x + 0.15, y1 + edge, cz + k * (w + edge)], [0, 0, k], rim, STUFF.flat)
  s.quad([cx + deep, y0 - edge, cz - w - edge], [cx + deep, y0 - edge, cz + w + edge], [cx + deep, y1 + edge, cz + w + edge], [cx + deep, y1 + edge, cz - w - edge], [1, 0, 0], rim, STUFF.flat)
  s.quad([cx + x, y1 + edge, cz - w - edge], [cx + deep, y1 + edge, cz - w - edge], [cx + deep, y1 + edge, cz + w + edge], [cx + x, y1 + edge, cz + w + edge], [0, 1, 0], rim, STUFF.flat)
}
function arrowhead(s: Sink, y: number, up: number): void {
  const [cx, , cz] = AT, x = cx - DEEP - 0.12
  s.room(3)
  for (const [z, h] of [[-3, -2 * up], [3, -2 * up], [0, 2.4 * up]] as const) s.corner(x, y + h, cz + z, -1, 0, 0, rim, STUFF.flat)
}

interface Bar { y: number }
export function scrollBar(site: Site): void {
  site.draw((s) => {
    slab(s, -4, HIGH, WIDE, -DEEP + 0.8, DEEP, track)
    slab(s, 1, 1 + BUTTON, WIDE - 0.6, -DEEP, DEEP, button)
    slab(s, HIGH - BUTTON - 1, HIGH - 1, WIDE - 0.6, -DEEP, DEEP, button)
    arrowhead(s, 1 + BUTTON / 2, -1)
    arrowhead(s, HIGH - 1 - BUTTON / 2, 1)
  }, { solid: true, floor: 'metal', seen: 900 })
  site.actor<Bar>({
    id: 'scrollbar', at: AT, wakes: 1e4, seen: 900, hears: 60,
    begin: () => ({ y: 0 }),
    step(me, s) {
      const pulls = cursorOf(s)?.scroll
      const to = clamp(s.ride.at[1] / TOP) + (pulls ? 0.16 * Math.sin(secs(s, pulls.since) * 7.3) : 0)
      me.y += (to - me.y) * (pulls ? 0.3 : 0.06)
    },
    where: () => AT,
    heard(_me, s) {
      const it = cursorOf(s)
      if (!it?.on || !it.won || it.again) return
      it.again = true
      say(s, 'startled', 2, s.ride.at)
      s.act = { kind: 'cheer', tick: s.tick }
    },
    draw(me, sink, s: State) {
      const [low, high] = [2.4 + BUTTON, HIGH - BUTTON - 2.4 - HANDLE], y = low + clamp(me.y, -0.02, 1.02) * (high - low)
      slab(sink, y, y + HANDLE, WIDE - 0.8, -DEEP - 0.6, DEEP, cursorOf(s)?.scroll ? held : handle)
    },
  })
}
