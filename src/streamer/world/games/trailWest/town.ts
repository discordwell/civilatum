import { box, stamp, turned, WORLD, type Frame, type RGB, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, lathe, line } from '../../../roll/props/kit'
import { gate, gateSolid, porch, porchSolid, shed, shedSolid, sized } from '../../places/trail/things'
import { title } from '../../signs'
import { STUFF, type Prop, type Site } from '../../types'
import { anvil, barrel, piano } from './draw/goods'
import { letters, long } from './letters'
import { drift, TINT, GATE, land, PLATE, river, SHEDS, SIGN } from './course'
import type { Round } from './rounds'
import type { Goods } from './run'

// What stands along the trail. The sheds, the porch and the gate are the island's own (places/trail/), one size larger; what is
// written on them is in the letters of this machine.

/** Text in dots on the face of a frame (x out of it): its middle at the origin. */
export function dotted(s: Sink, f: Frame, text: string, dot: number, c: RGB): void {
  const wide = long(text)
  const rows = new Map<number, number[]>()
  letters(text, 0, 0, (x, y) => rows.set(y, [...(rows.get(y) ?? []), x]))
  for (const [y, xs] of rows) {
    xs.sort((a, b) => a - b)
    for (let i = 0; i < xs.length;) {
      let k = i
      while (xs[k + 1] === xs[k]! + 1) k++
      const n = k - i + 1
      box(s, at(f, [0, (3 - y) * dot, -(xs[i]! + n / 2 - wide / 2) * dot]), [0.03, dot / 2, (n * dot) / 2], c, STUFF.flat)
      i = k + 1
    }
  }
}
/** A board with lines of it, both sides alike, its lower edge `foot` above the frame. */
export function plate(s: Sink, f: Frame, lines: readonly string[], dot: number, o: { foot: number; c?: RGB; ink?: RGB; legs?: boolean }): void {
  const wide = (Math.max(...lines.map(long)) + 5) * dot, high = (lines.length * 9 + 3) * dot
  const mid = o.foot + high / 2
  // No light on it: one can read it in the evening as well.
  block(s, at(f, [0, mid, 0]), [0.12, high / 2, wide / 2], o.c ?? TINT.white, 0.02, STUFF.flat)
  for (const way of [0, Math.PI]) lines.forEach((text, i) => dotted(s, at(at(f, [0, mid, 0], way), [0.13, (((lines.length - 1) / 2 - i) * 9) * dot, 0]), text, dot, o.ink ?? TINT.black))
  if (o.legs !== false) for (const side of [-1, 1]) box(s, at(f, [-0.02, mid / 2, side * (wide / 2 - 0.5)]), [0.14, mid / 2 + 0.6, 0.16], TINT.brown)
}

const cactus: Prop = {
  id: 'cactus 1985', seen: 220,
  draw(s) {
    const c = TINT.lime
    lathe(s, WORLD, [[-0.3, 0.42], [2.9, 0.44], [3.3, 0.26], [3.42, 0.02]], c, 7)
    for (const [side, y, up] of [[1, 1.3, 1.1], [-1, 1.8, 0.8]] as const) {
      line(s, WORLD, [0, y, side * 0.3], [0, y, side * 1.05], 0.26, c, 6)
      lathe(s, at(WORLD, [0, y - 0.2, side * 1.05]), [[0, 0.24], [up, 0.26], [up + 0.25, 0.02]], c, 6)
    }
  },
}
/** A stool that is thirty metres high. */
const mesa = (s: Sink, f: Frame, wide: number, high: number): void => {
  lathe(s, f, [[-4, wide * 1.35, TINT.brown], [high * 0.32, wide * 1.02, TINT.red], [high * 0.62, wide * 0.94, TINT.rose], [high * 0.7, wide * 0.93, TINT.red], [high, wide * 0.86]], TINT.red, 9)
}

const SELLS: Record<Goods, { text: string; dot: number; roof: RGB; draw(): Sink }> = {
  piano: { text: 'PIANO', dot: 0.25, roof: TINT.red, draw: piano },
  barrels: { text: 'BARRELS', dot: 0.2, roof: TINT.sky, draw: barrel },
  anvil: { text: 'ANVIL', dot: 0.25, roof: TINT.purple, draw: anvil },
}

export function* town(site: Site, round: Round, level: number): Generator<void, void, void> {
  title(site, 'TRAIL WEST', 'dots', { x: 254, z: 0, yaw: -0.24, high: 5.2 })
  // Rounds are updates, and an update is announced.
  if (level) site.draw((s) => plate(s, turned([247, land(247, -1), -1], -0.24), [`UPDATE ${level + 1}.`, `${round.update}.`], 0.3, { foot: 6.6, c: TINT.white }), { seen: 500 })
  yield
  // Two sheds, and between them the porch.
  for (const [i, z] of SHEDS.z.entries()) {
    const f = sized(turned([SHEDS.x, land(SHEDS.x, z), z], 0), 1.3)
    const sells = SELLS[round.sheds[i]!]
    site.draw((s) => {
      shed(s, f, ' ', sells.roof)
      const board = turned([f.o[0], f.o[1], f.o[2]], 0)
      for (const way of [-1, 1]) plate(s, at(board, [way * 5.85, 0, 0]), [sells.text], sells.dot, { foot: 7.1, c: TINT.yellow, legs: false })
      // What one gets stands on the roof, twice as big as it is.
      stamp(s, sells.draw(), at(board, [0, 10.2, 0], Math.PI), 2)
    }, { seen: 500 })
    site.draw((s) => shedSolid(s, f), { solid: 'only', floor: 'wood' })
  }
  const p = turned([SHEDS.x, land(SHEDS.x, 1), 1], 0)
  site.draw((s) => porch(s, p), { seen: 260 })
  site.draw((s) => porchSolid(s, p), { solid: 'only', floor: 'wood' })
  yield
  const g = turned([GATE.x, land(GATE.x, GATE.z), GATE.z], 0)
  site.draw((s) => {
    gate(s, g)
    // It is what one has driven towards: over the beam, wider than the gate, and nobody's head is before it.
    plate(s, at(g, [0.3, 0, 0]), ['FORT', 'SUNDOWN'], 0.29, { foot: 9.5, c: TINT.yellow, legs: false })
  }, { seen: 900 })
  site.draw((s) => gateSolid(s, g), { solid: 'only', floor: 'wood' })
  site.draw((s) => plate(s, turned([SIGN.x, PLATE.y, SIGN.z], -0.95), ['THE WEST'], 0.26, { foot: 3.6 }), { seen: 500 })
  const bank = river.at(river.near(56, -4).d, -17)
  site.draw((s) => plate(s, turned([bank.x + 2, land(bank.x + 2, bank.z), bank.z], 0.35), ['OXEN DO', 'NOT SWIM.'], 0.13, { foot: 1.5 }), { seen: 260 })
  yield
  for (const [x, z, wide, high] of [[150, -190, 34, 32], [20, -230, 46, 40], [-150, -170, 30, 28], [-60, 215, 52, 34], [190, 180, 38, 30], [-210, 170, 26, 24]] as const)
    site.draw((s) => mesa(s, turned([x, land(x, z), z], x), wide, high), { seen: 900 })
  yield
  for (let i = 0, n = 0; i < 400 && n < 46; i++) {
    const [x, z] = [-240 + site.dice() * 500, -70 + site.dice() * 150]
    if (site.road(x, z) < 8 || Math.abs(river.near(x, z).u) < 24 || Math.abs(drift.near(x, z).u) < 24) continue
    site.put(cactus, x, z, { yaw: site.dice() * 6, size: 0.8 + site.dice() * 0.5 })
    n++
  }
}
