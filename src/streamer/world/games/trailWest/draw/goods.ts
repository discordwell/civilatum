import { box, Sink, stamp, WORLD, type Frame, type RGB } from '../../../../deadwatch/ending/mesh'
import { at, block, lathe, line, sides } from '../../../../roll/props/kit'
import { TINT } from '../course'
import type { Run } from '../run'

// What one buys on the way: a piano for the board behind the canvas, or four barrels for the sides.

/** The board at the back: where the piano stands. */
const BOARD = { x: -5.7, y: 2.62 }
const pianos = new Sink()
export function piano(): Sink {
  if (pianos.n) return pianos
  const s = pianos
  // Its keys look back at you.
  block(s, at(WORLD, [0.2, 1.05, 0]), [0.42, 1.05, 1.35], TINT.black, 0.05)
  block(s, at(WORLD, [-0.4, 0.95, 0]), [0.42, 0.12, 1.35], TINT.black, 0.04)
  box(s, at(WORLD, [-0.48, 1.09, 0]), [0.3, 0.05, 1.2], TINT.white)
  for (let i = 0; i < 6; i++) box(s, at(WORLD, [-0.4, 1.16, -0.95 + i * 0.38]), [0.2, 0.05, 0.08], TINT.black)
  box(s, at(WORLD, [-0.24, 1.6, 0]), [0.03, 0.28, 0.5], TINT.white)
  for (const side of sides) box(s, at(WORLD, [-0.55, 0.42, side * 1.15]), [0.1, 0.42, 0.1], TINT.brown)
  return s
}
const barrels = new Sink()
export function barrel(): Sink {
  if (barrels.n) return barrels
  const hoop: RGB = TINT.black
  lathe(barrels, WORLD, [[0, 0.62], [0.2, 0.7, hoop], [0.36, 0.76], [0.9, 0.84], [1.44, 0.76, hoop], [1.6, 0.7], [1.8, 0.62]], TINT.brown, 10)
  lathe(barrels, WORLD, [[1.8, 0.5], [1.84, 0.5]], TINT.yellow, 9, 0, 'top')
  return barrels
}

const anvils = new Sink()
export function anvil(): Sink {
  if (anvils.n) return anvils
  const s = anvils
  block(s, at(WORLD, [0, 0.2, 0]), [0.75, 0.2, 0.95], TINT.purple, 0.06)
  block(s, at(WORLD, [0, 0.62, 0]), [0.42, 0.3, 0.5], TINT.purple, 0.06)
  block(s, at(WORLD, [0, 1.15, 0]), [0.6, 0.28, 1.05], TINT.grey, 0.06)
  lathe(s, at(WORLD, [0, 1.2, 1], 0, Math.PI / 2), [[0, 0.27], [0.95, 0.05]], TINT.grey, 7)
  return s
}

/** The pile that has toppled: all of it hops off to both sides and rolls away. */
function spilt(s: Sink, f: Frame, r: Run, now: number): void {
  const u = (now - r.spilt!.tick) / 60
  if (u < 0 || u > 1.7) return
  const thing = r.goods!.what === 'piano' ? piano() : r.goods!.what === 'anvil' ? anvil() : barrel()
  const n = r.goods!.what === 'barrels' ? Math.min(24, r.spilt!.n * 4) : r.spilt!.n
  for (let i = 0; i < n; i++) {
    const side = i % 2 ? 1 : -1, high = 2.2 + Math.floor(i / 4) * 1.5, away = 2.6 + u * (5 + (i * 7) % 5)
    const y = high + 4.5 * u - 13 * u * u, floor = -0.6 + 1.2 * Math.abs(Math.sin(u * 7 + i)) * Math.exp(-u * 1.6)
    stamp(s, thing, at(f, [-3 + ((i * 13) % 7) * 0.9 - u * 6, Math.max(floor, y), side * away], i * 0.8, u * 7 * side, u * 5 + i))
  }
}

export function goods(s: Sink, f: Frame, r: Run, now: number): void {
  const g = r.goods
  if (!g) return
  if (r.spilt) spilt(s, f, r, now)
  const t = now - g.tick
  // It falls, it lands, it gives a little.
  const high = t >= 0 && t < 26 ? 7 * (1 - (t / 26) ** 2) : 0
  const flat = t >= 26 ? 0.35 * Math.exp(-(t - 26) / 7) * Math.cos((t - 26) / 3) : 0
  if (g.what !== 'barrels') {
    box(s, at(f, [BOARD.x + 0.1, BOARD.y - 0.12, 0]), [1.3, 0.1, 2.3], TINT.yellow)
    const [thing, tilt] = g.what === 'piano' ? [piano(), g.v * 0.08] : [anvil(), 0]
    // One on the other, as many as there are.
    for (let i = 0; i < g.n - 1; i++) stamp(s, thing, at(f, [BOARD.x, BOARD.y + i * 2.1, g.z + 0.18 * Math.sin(i * 2.4)], 0.12 * Math.sin(i * 1.7)))
    return stamp(s, thing, at(f, [BOARD.x, BOARD.y + high + (g.n - 1) * 2.1, g.z], 0, tilt), [1, 1 - flat, 1])
  }
  for (let row = 0; row < g.n; row++) for (const [i, [x, side]] of ([[-3.1, -1], [0.6, -1], [-3.1, 1], [0.6, 1]] as const).entries()) {
    const h = (row === g.n - 1 ? Math.max(0, high - i * 0.4) : 0) + row * 1.7
    const lies = at(f, [x, 1.35 + h, side * 2.75], 0, 0, Math.PI / 2)
    stamp(s, barrel(), at(lies, [0, -0.9, 0]), [1 - flat, 1, 1])
    line(s, f, [x, 2.3, side * 1.9], [x, 2.1 + h, side * 2.8], 0.06, TINT.white, 4)
  }
}
