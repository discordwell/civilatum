import { box, hex, Sink, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { island } from '../land/island'
import { TOP } from '../places/plate/ground'
import { write } from '../signs/hand'
import { lying, onStuds, smalls } from '../things/small'
import { STUFF, type Eye, type MapDef, type Place, type Put, type Site, type Spot } from '../types'

// The small things on the real island: in a row to roll past, one alone beside him, and lying about as if a drawer had been emptied there.

/** One of them, in metres from the middle of its scene: x east, z south. Its height is the ground's, and `y` more. */
export type Lying = readonly [name: string, x: number, z: number, yaw?: number, how?: Put]
export interface Scene {
  /** Whose ground it lies on, and its middle on the map. */
  of: 'plate' | 'ring'
  x: number
  z: number
  things: readonly Lying[]
  /** Where he stands, from the middle, and which way. */
  him: readonly [x: number, z: number, yaw: number]
  /** The eye, and what it looks at: from the middle, and above the ground there. */
  from: V3
  to: V3
  wide?: number
}
export const MIDDLE = { plate: { of: 'plate', x: 20.5, z: 262.5 }, grass: { of: 'ring', x: 72, z: 146 }, road: { of: 'ring', x: 74, z: 158 } } as const

/** They hang down where nothing is under them, or something small lies beside them: they lie on the road, not across the studs of the plate. */
const FLAT = new Set(['elasticBand', 'priceTag', 'noteFix', 'noteClaude', 'noteEggs', 'noteWhy', 'crayon', 'rubber', 'crumbs', 'memoryStick'])
/** How high he is on his cheese, with his helmet on. */
const HIGH = 3.6
/** Each beside him: it lies two metres before the eye, more if it is large, and he stands behind it, all of him in the picture. */
export function alone(name: string, on: keyof typeof MIDDLE = FLAT.has(name) ? 'road' : 'plate', round = 0.3, back = 0): Scene {
  const { half } = smalls[name]!, big = Math.max(...half), far = back || 1.9 + big * 1.5, high = half[1] > 0.5 ? half[1] * 2 + 0.5 : 0.75 + big * 0.5, behind = 1.9 + half[2]
  // On the plate it lies where the studs hold it, and there everybody looks.
  const { x: mx, z: mz } = MIDDLE[on], [x, z] = on === 'plate' ? onStuds(smalls[name]!, mx, mz, 0.45, TOP) : [mx, mz]
  const turned = (x: number, z: number) => [x * Math.cos(round) + z * Math.sin(round), z * Math.cos(round) - x * Math.sin(round)] as const
  // So far to the side that it does not stand before him: what does, one sees through (draw/surface.ts).
  const beside = ((half[0] * 0.9 + half[2] * 0.44) + 0.12) * (far + behind) / far + 0.6
  const [hx, hz] = turned(-beside, -behind), [ex, ez] = turned(0, far), [ax, az] = turned(-0.06 - beside * 0.5 * far / (far + behind), 0)
  // From the foot of the thing to the top of his helmet.
  const down = Math.atan2(high, far - half[2] - 0.1) + 0.06, up = Math.atan2(HIGH - high, far + behind) + 0.05
  return { of: MIDDLE[on].of, x, z, things: [[name, 0, 0, 0.45]], him: [hx, hz, -0.7], from: [ex, high, ez], to: [ax, high + Math.tan((up - down) / 2) * Math.hypot(ax - ex, az - ez), az], wide: up + down }
}

const card = hex(0xc49a68)
function put(site: Site, { of, x, z, things }: Scene, far: boolean): void {
  for (const [name, dx, dz, yaw = 0, how = {}] of things) {
    const t = smalls[name]!, [px, pz, lies] = of === 'plate' ? onStuds(t, x + dx, z + dz, yaw, TOP) : lying(site, t, x + dx, z + dz, yaw, how)
    site.put(far ? { ...t, draw: t.far } : t, px, pz, lies)
  }
}
/** All of them on low stands of card with their names, three rows across the plate. */
function row(site: Site): void {
  Object.entries(smalls).forEach(([name, t], i) => {
    const x = 5 + Math.floor(i / 3) * 2.75, z = 269 + (i % 3) * 3.6, w = Math.max(0.7, Math.max(...t.half) + 0.25), high = 0.28
    site.draw((s) => {
      box(s, { ...WORLD, o: [x, TOP + high / 2, z] }, [w, high / 2, w], card, STUFF.card)
      write(s, { o: [x, TOP + high / 2, z + w], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, name, { high: 0.13, wide: w * 1.8, lines: 1, middle: true })
    }, { solid: true, floor: 'card' })
    site.put(t, x, z, { abs: true, y: TOP + high, yaw: 0.4 })
    site.spot(`plate.${name}`, x, z + w + 1.2, Math.PI / 2, TOP)
  })
}
/** Every one of them a metre large, on a sheet of card. */
const SHEET = { x: 22, z: 263, cols: 10, gap: 1.6 }
function sheet(site: Site, far: boolean): void {
  const all = Object.values(smalls), rows = Math.ceil(all.length / SHEET.cols), y = TOP + 0.1
  site.draw((s) => box(s, { ...WORLD, o: [SHEET.x, TOP, SHEET.z] }, [SHEET.cols * SHEET.gap / 2 + 0.4, 0.1, rows * SHEET.gap / 2 + 0.6], hex(0xb9a586), STUFF.paper), { solid: true })
  all.forEach((t, i) => site.put(far ? { ...t, draw: t.far } : t, SHEET.x + (i % SHEET.cols - (SHEET.cols - 1) / 2) * SHEET.gap, SHEET.z + (Math.floor(i / SHEET.cols) - (rows - 1) / 2) * SHEET.gap, { abs: true, y, yaw: 0.3, size: 0.62 / Math.max(...t.half) }))
}

export interface Laid { scenes?: readonly Scene[]; row?: boolean; sheet?: boolean; far?: boolean }
/** The island with small things on it. */
export function laidOut({ scenes = [], row: stands = false, sheet: all = false, far = false }: Laid): MapDef {
  const more = (p: Place, add: (site: Site) => void): Place => ({ ...p, *build(site) {
    const work = p.build(site)
    if (work) yield* work
    add(site)
  } })
  const things = (of: string) => (site: Site): void => {
    for (const s of scenes) if (s.of === of) put(site, s, far)
    if (of === 'plate' && stands) row(site)
    if (of === 'plate' && all) sheet(site, far)
  }
  return { ...island, id: 'small', ...(stands ? { start: { at: [1, TOP, 270.8], yaw: 0 } } : {}), places: island.places.map((p) => (p.id === 'plate' || p.id === 'ring' ? more(p, things(p.id)) : p)) }
}
export const spotOf = (s: Scene, land: (x: number, z: number) => number): Spot => ({ at: [s.x + s.him[0], land(s.x + s.him[0], s.z + s.him[1]), s.z + s.him[1]], yaw: s.him[2] })
export const eyeOf = ({ x, z, from, to, wide = 0.8 }: Scene, land: (x: number, z: number) => number): Eye => {
  const y = land(x, z)
  return { at: [x + from[0], Math.max(y + from[1], land(x + from[0], z + from[2]) + 0.35), z + from[2]], aim: [x + to[0], y + to[1], z + to[2]], up: [0, 1, 0], wide }
}
export const sheetEye: Eye = { at: [SHEET.x, TOP + 15, SHEET.z + 9], aim: [SHEET.x, TOP, SHEET.z], up: [0, 1, 0], wide: 0.86 }
/** How many triangles each has. */
export const triangles = () => Object.fromEntries(Object.entries(smalls).map(([name, t]) => [name, [t.draw, t.far].map((d) => {
  const s = new Sink()
  d(s)
  return s.n / 30
})]))
