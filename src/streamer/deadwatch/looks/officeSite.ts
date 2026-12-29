// The citizens' office in Codex's paint.
import { BOARDS, BOARD_W, COUNTER, HEAD, OFFICE } from '../office'
import { FLAPS, FLIP_SEC } from '../queue'
import type { Frame } from '../look'
import {
  X, Y, add, alloy, brass, builder, glyph, green, ink, iron, ivory, mul, red, rgb, sides, tar, v, wood,
  type Parts, type RGB, type V,
} from './kit'
import type { Quads } from './gl'
import type { Site } from './site'

const lamps = [
  [4, 4, 0], [11.5, 3, 0], [19, 4, 0], [4, 9, 0], [11.5, 9, 0], [19, 9, 0], [6, 15, 1], [17, 15, 1],
] as const

function station(q: Quads) {
  const { box } = builder(q)
  const { cols, rows, ceiling, solids } = OFFICE
  box(cols / 2, -.05, rows / 2, cols + 6, .1, rows + 6, rgb(0x8d9070), 1)
  box(cols / 2, ceiling + .05, rows / 2, cols, .1, rows, rgb(0x59604f), 0)
  for (const b of solids) {
    if (b.y1 <= b.y0) continue
    const c = b.kind === 'bench' ? wood : b.kind === 'counter' ? rgb(0x7a4f30) : b.kind === 'desk' ? rgb(0x9a7b4f) : b.kind === 'cabinet' ? rgb(0x5d6b5a)
      : b.kind === 'shutter' ? iron : rgb(0xb9b48f)
    q.box(b, c, b.kind === 'bench' || b.kind === 'counter' || b.kind === 'desk' ? 5 : b.kind === 'wall' || b.kind === 'lintel' ? 0 : 2)
  }
  box(11.5, COUNTER + .02, 12.7, 5.1, .05, .72, rgb(0xa9713f), 5)
  // The two boards' frames, and what they hang from.
  for (const [at, w] of [[BOARDS.hall, BOARD_W], [BOARDS.desk, 2.9]] as const) {
    box(at.x, at.y, at.z, w + .16, w * .3 + .16, .2, tar, 2)
    if (at === BOARDS.hall) for (const s of sides) box(at.x + s * 1.4, (at.y + ceiling) / 2 + .3, at.z, .05, ceiling - at.y - .3, .05, iron)
  }
  box(11.5, HEAD + .1, 12.7, 5.1, .2, .75, wood, 5)
}

/** The flaps: each tile runs through the letters and stops, one after the other. */
function board(b: Parts, f: Frame, at: V, w: number, back: boolean) {
  const { board: say } = f.s.queue!
  const s = back ? -1 : 1
  const n = v(0, 0, s)
  const cell = w / FLAPS
  const pad = (t: string) => ' '.repeat(Math.floor((FLAPS - t.length) / 2)) + t
  const [now, was] = [pad(say.text), pad(say.was)]
  for (let i = 0; i < FLAPS; i++) {
    const end = FLIP_SEC * (.35 + .65 * (i + 1) / FLAPS)
    const t = f.now - say.at
    const [to, from] = [now[i] ?? ' ', was[i] ?? ' ']
    const runs = t < end && (to !== from || to !== ' ')
    const ch = runs ? String.fromCharCode(65 + Math.floor(t * 34 + i * 7) % 26) : to
    const o = v(at.x + s * (i - (FLAPS - 1) / 2) * cell, at.y, at.z + s * .11)
    const fold = runs ? .5 + .5 * Math.abs(Math.cos(t * 100 + i)) : 1
    b.card.push(mul(X, s * cell * .93), mul(Y, cell * 1.8 * fold), n, o, tar, glyph(ch))
  }
}

function moving(b: Parts, f: Frame) {
  if (!f.s.queue) return
  board(b, f, BOARDS.hall, BOARD_W, false)
  board(b, f, BOARDS.hall, BOARD_W, true)
  board(b, f, BOARDS.desk, 2.9, true)
}

export const officeSite: Site = {
  ground: OFFICE,
  lamps,
  lampY: 3.9,
  hues: [[1.5, 1.75, 1.15], [2.45, 1.17, .48]],
  fails: 3,
  signs: [],
  wall: `      if(an.y<.5) bounce=.8;`,
  floor: `      vec2 grid=uv;
      vec2 cell=floor(grid);
      base*=.82+.3*mod(cell.x+cell.y,2.);
      shine=.3;`,
  station,
  air() {},
  moving,
  others: (f) => f.s.queue?.waiting ?? [],
}
