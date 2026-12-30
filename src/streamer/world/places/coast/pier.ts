import { box, hex, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, Distant, lathe, line } from '../../../roll/props/kit'
import { gulls } from '../../isle/gulls'
import { Brush, quarter } from '../../things/kit'
import { STUFF, type Prop, type Site } from '../../types'
import { DOCK, HOLES, ON, WAY, dockY, wideAt } from './plan'

// The boards through the sand and the pier at their end: faded wood, and here and there some of it is missing.

const WOOD = hex(0xcf9f78), OLD = hex(0xb98a69), PALE = hex(0xe6c39c), DARK = hex(0x8a5f4e), NAIL = hex(0x695358)
const FLAT = turned([0, 0, 0], 0)

/** A steel head sunk a little into the board, rust following the grain away from it. */
function nail(s: Sink, f: Frame, x: number, y: number, z: number, stain: number) {
  const b = new Brush(s, at(f, [x, y, z], 0, -quarter))
  const rust = hex(0xb47750)
  if (stain) b.cut([[-0.041, 0], [0.026, 0], [0.009, stain], [-0.018, stain * 0.44]],
    0.003, rust, 0, rust, STUFF.wood)
  b.dot([0, 0, 0.005], 0.056, 0.054, hex(0x9f715a), 10, STUFF.wood)
  b.dot([0, 0, 0.009], 0.042, 0.042, hex(0x827273), 10, STUFF.metal)
  b.dot([0.009, -0.006, 0.011], 0.026, 0.025, NAIL, 8, STUFF.metal)
}

/** One board, 3 m across the way, its foot 4 cm in the sand. */
const BOARD: Prop = {
  id: 'coast-board', solid: (s) => box(s, { ...FLAT, o: [0, 0, 0] }, [0.41, 0.1, 1.5], WOOD), floor: 'wood', seen: 260,
  draw(s) {
    block(s, FLAT, [0.41, 0.1, 1.5], WOOD, 0.035, STUFF.wood)
    for (const z of [-1.22, 1.22]) for (const x of [-0.2, 0.2]) nail(s, FLAT, x, 0.1, z, x > 0 ? 0.15 : 0)
  },
  far: (s) => box(s, FLAT, [0.41, 0.1, 1.5], WOOD, STUFF.wood),
}
const TINTS: readonly RGB[] = [[1, 1, 1], [1.06, 1.04, 1], [0.93, 0.93, 0.96], [1.02, 0.97, 0.92], [0.97, 1, 1.03]]

export function boards(site: Site): void {
  let n = 0
  for (let s = ON.boards; s < ON.sand; s += 0.9, n++) {
    // One only hears it.
    if (n > 8 && n % 17 === 11) {
      s -= 0.35
      continue
    }
    const { x, z, yaw } = WAY.at(s)
    const [a, b] = [site.dice() - 0.5, site.dice() - 0.5]
    site.put(BOARD, x + Math.sin(yaw) * a * 0.25, z + Math.cos(yaw) * a * 0.25, { y: 0, yaw: yaw + b * 0.07, tint: TINTS[Math.floor(site.dice() * TINTS.length)] })
  }
}

/**
 * The same as one stands on it and knocks one's head on it: from hole to hole one piece, as thick as a plank. The planks themselves have gaps, and
 * whoever went along the water under the ramp got his helmet between two of them.
 */
function shell(s: Sink): void {
  const slab = (zs: readonly number[], x: number, half: (z: number) => number): void => {
    const at = (k: number, side: number, low: number): V3 => [x + side * half(zs[k]!), dockY(zs[k]!)! - low, zs[k]!]
    const face = (n: V3, ...p: [V3, V3, V3, V3]): void => s.quad(...p, n, WOOD, STUFF.wood)
    const thick = 0.18, end = zs.length - 1
    for (let k = 0; k < end; k++) {
      face([0, 1, 0], at(k, -1, 0), at(k, 1, 0), at(k + 1, 1, 0), at(k + 1, -1, 0))
      face([0, -1, 0], at(k + 1, -1, thick), at(k + 1, 1, thick), at(k, 1, thick), at(k, -1, thick))
      face([1, 0, 0], at(k, 1, thick), at(k + 1, 1, thick), at(k + 1, 1, 0), at(k, 1, 0))
      face([-1, 0, 0], at(k + 1, -1, thick), at(k, -1, thick), at(k, -1, 0), at(k + 1, -1, 0))
    }
    face([0, 0, 1], at(0, -1, thick), at(0, 1, thick), at(0, 1, 0), at(0, -1, 0))
    face([0, 0, -1], at(end, 1, thick), at(end, -1, thick), at(end, -1, 0), at(end, 1, 0))
  }
  // The foot of it is a funnel, and at the end of the ramp there is a bend but no seam.
  const [first, second, third] = HOLES as readonly [readonly [number, number], readonly [number, number], readonly [number, number]]
  const foot = Array.from({ length: 9 }, (_, i) => DOCK.foot + ((-261 - DOCK.foot) * i) / 8)
  slab([...foot, DOCK.top, first[0]], DOCK.x, wideAt)
  slab([first[1], second[0]], DOCK.x, wideAt)
  slab([second[1], third[0]], DOCK.x, wideAt)
  slab([third[1], DOCK.end], DOCK.x, () => DOCK.wide)
  slab([third[0] + 0.5, third[1] - 0.5], DOCK.x - DOCK.half + 0.45, () => 0.45)
}

const inHole = (z: number): boolean => HOLES.some(([from, to]) => z < from && z > to)

/** All of the pier that is wood. It stands in the axes of the map. */
export function pier(site: Site): void {
  const slope = Math.atan((DOCK.y - DOCK.low) / (DOCK.foot - DOCK.top))
  /** Lying across the way at this z: its x goes up the pier, its z across it. */
  const lies = (x: number, z: number, y: number, twist = 0): Frame => turned([x, y, z], Math.PI / 2 + twist, 0, z > DOCK.top ? slope : 0)
  const boards: [Frame, number, RGB][] = []
  const plank = (x: number, z: number, y: number, half: number, k: number): void => {
    const tint = mul([WOOD, PALE, OLD, WOOD][k % 4]!, 0.96 + 0.08 * ((k * 7) % 5) / 4)
    const f = lies(x, z, y - 0.09, (((k * 5) % 7) - 3) * 0.004)
    boards.push([f, half, tint])
  }
  {
    let k = 0
    for (let z = DOCK.foot - 0.4; z > DOCK.deck + 0.2; z -= 0.82, k++) {
      const y = dockY(z)!
      if (!inHole(z - 0.3) && !inHole(z + 0.3))
        plank(DOCK.x + (((k * 3) % 5) - 2) * 0.05, z, y, wideAt(z) + ((k * 7) % 4) * 0.05, k)
    }
    for (let z = DOCK.deck - 0.35; z > DOCK.end; z -= 0.82, k++)
      plank(DOCK.x + (((k * 3) % 5) - 2) * 0.06, z, DOCK.y, DOCK.wide + ((k * 7) % 4) * 0.08, k)
  }
  site.draw((s) => {
    for (const [f, half, tint] of boards) block(s, f, [0.39, 0.09, half], tint, 0.035, STUFF.wood)
    // Over the last hole one plank is left, along its left edge.
    const [from, to] = HOLES[2]!
    block(s, turned([DOCK.x - DOCK.half + 0.45, DOCK.y - 0.08, (from + to) / 2], Math.PI / 2), [(from - to) / 2 + 0.5, 0.08, 0.45], PALE, 0.035, STUFF.wood)
  }, { seen: 600 })
  site.draw(s => {
    boards.forEach(([f, half], i) => {
      for (const k of [-1, 1]) {
        const x = ((i * 5) % 7 - 3) * 0.022
        nail(s, f, x, 0.09, k * (half - 0.29 - (i % 3) * 0.027), i % 3 ? k * (0.18 + x) : 0)
      }
    })
  }, { seen: 48 })
  site.draw(shell, { solid: 'only', floor: 'wood' })
  // The rail, to the east: flat on top, because somebody has set flamingos on it.
  site.draw((s) => {
    const top = (z: number): V3 => [DOCK.x + DOCK.half + 0.12, dockY(z)! + DOCK.rail - 0.05, z]
    const beam = (a: V3, b: V3, half: number, thick: number, c: RGB): void => {
      const long = Math.hypot(b[1] - a[1], b[2] - a[2]) / 2
      block(s, turned([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], Math.PI / 2, 0, Math.atan2(b[1] - a[1], a[2] - b[2])), [long, thick, half], c, 0.03, STUFF.wood)
    }
    const parts = [DOCK.rails, DOCK.top, -275, -287, -298, DOCK.deck - 0.4]
    for (let i = 1; i < parts.length; i++) beam(top(parts[i - 1]!), top(parts[i]!), 0.2, 0.06, i % 2 ? PALE : WOOD)
    for (let z = DOCK.rails - 0.2; z > DOCK.deck; z -= 3.55) {
      const [x, y] = [DOCK.x + DOCK.half + 0.12, dockY(z)!]
      block(s, { ...FLAT, o: [x, y + 0.38, z] }, [0.1, 0.56, 0.1], OLD, 0.03, STUFF.wood)
    }
  }, { solid: true, floor: 'wood', seen: 500 })
  // What it stands on.
  const post = (x: number, z: number, y: number): void => {
    site.put({
      id: 'pier-post', seen: 500, plain: 20,
      draw(s) {
        const n = s instanceof Distant ? 12 : 28
        line(s, FLAT, [0, -7, 0], [0.05, 0.14, 0], 0.2, DARK, s instanceof Distant ? 7 : n, STUFF.wood)
        lathe(s, FLAT, [[0.12, 0.24], [0.18, 0.24], [0.2, 0.22]], PALE, n, STUFF.wood)
      },
    }, x, z, { y, abs: true })
  }
  for (const side of [-1, 1]) {
    for (let z = -260; z > DOCK.deck; z -= 6.1)
      post(DOCK.x + side * (DOCK.half + (side > 0 ? 0.42 : 0.14)), z, dockY(z)!)
    for (const z of [-310, -315.2, -320.5]) post(DOCK.x + side * (DOCK.wide - 0.1), z, DOCK.y)
  }
  site.draw((s) => {
    const beam = (x: number, a: number, b: number): void => {
      const mid = (a + b) / 2, y = (dockY(a)! + dockY(b)!) / 2 - 0.34
      box(s, turned([x, y, mid], Math.PI / 2, 0, a > DOCK.top + 0.1 ? slope : 0), [Math.hypot(a - b, dockY(a)! - dockY(b)!) / 2, 0.15, 0.1], DARK, STUFF.wood)
    }
    for (const side of [-1, 1]) {
      const x = DOCK.x + side * (DOCK.half - 0.35)
      beam(x, DOCK.foot, DOCK.top)
      beam(x, DOCK.top, DOCK.deck)
      beam(DOCK.x + side * 3.4, DOCK.deck, DOCK.end)
    }
    // Crossed under the deck, and one of them hangs down.
    for (const [z, k] of [[-266, 1], [-278.3, 1], [-296.6, 0.3]] as const)
      line(s, FLAT, [DOCK.x - DOCK.half, DOCK.y - 0.4, z], [DOCK.x + DOCK.half * k, 0.1, z], 0.09, OLD, 5)
    void at
  }, { solid: false, seen: 500 })
  // On the posts to the west; the others belong to the row.
  site.actor(gulls('coast.gulls', [[DOCK.x - DOCK.half - 0.12, -266.1, 0.3], [DOCK.x - DOCK.half - 0.12, -290.5, -0.5], [DOCK.x - DOCK.wide + 0.12, -315.2, 0.9]].map(([x, z, yaw]) => ({ at: [x!, dockY(z!)! + 0.2, z!], yaw: yaw! }))))
}
