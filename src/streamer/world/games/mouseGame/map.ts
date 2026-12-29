import { box, hex, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { bricks, slope } from '../../places/plate/bricks'
import { slab, TOP } from '../../places/plate/ground'
import type { MapDef, Place, Site } from '../../types'
import { letter, title } from '../carGame/boxes'
import { plankActor } from './course'
import { drag } from './drag'
import { paste } from './paste'
import { BLUE, CAR, EDGE, GAP, kindOf, MID, RAMP, STEPS, TITLE, type Kind } from './plan'
import type { Round } from './round'
import { select } from './select'
import { titled } from './titled'

// The grey building plan it is played on. Nothing is round it.

const pale: RGB = hex(0xc9cfd8)

/** The car's course: up, down, blue, and the edge of a gap. */
function course(site: Site): void {
  slab(site, { x0: EDGE.west, x1: GAP.from, z0: EDGE.north, z1: EDGE.south }, TOP, pale)
  slab(site, { x0: GAP.to, x1: EDGE.east, z0: EDGE.north, z1: EDGE.south }, TOP, pale)
  const [l, r] = [MID - RAMP.wide / 2, MID + RAMP.wide / 2]
  slope(site, 'x', MID, RAMP.wide, [RAMP.from, TOP], [RAMP.to, TOP + RAMP.high], TOP, pale)
  STEPS.forEach((x, i) => bricks(site, [i ? STEPS[i - 1] : RAMP.to, TOP, l], [x, TOP + RAMP.high - 0.3 * i, r], pale))
  title(site, { at: TITLE, yaw: CAR.yaw }, ['CAR', 'GAME (1)'])
  // Not there yet: the arrow puts them where three others were.
  for (const [i, c] of [...'MOUSE'].entries()) site.loose(letter(c, 20 + i), TITLE[0], TITLE[2] + i, { abs: true, y: -300 })
  // What lies in the shark's strip: only that it is blue.
  site.draw((s) => box(s, turned([(BLUE.x0 + BLUE.x1) / 2, TOP + 0.02, MID], 0), [(BLUE.x1 - BLUE.x0) / 2, 0.02, 7], hex(0x3f8fe6), 10), { solid: false })
  site.actor(plankActor)
  site.way({ id: 'course', points: [[CAR.x, TOP, MID], [RAMP.from, TOP, MID], [RAMP.to, TOP + RAMP.high, MID], [GAP.from, TOP, MID], [GAP.to, TOP, MID], [EDGE.east - 6, TOP, MID]] as V3[] })
  site.spot('course', -52, MID, 0, TOP)
  site.spot('gap', 0, MID, 0, TOP)
}

export const ROUNDS: Record<Exclude<Kind, 'delete'>, Round> = { paste, select, drag }
const maps = new Map<Kind, MapDef>()
export function mapOf(level: number): MapDef {
  const kind = kindOf(level)
  let m = maps.get(kind)
  if (m) return m
  const [x, z, half] = (kind !== 'delete' && ROUNDS[kind].field) || [0, MID, 200]
  const place: Place = { id: 'plate', file: 'MOUSE GAME (1)', x, z, rx: half, rz: half, build(site) {
    if (kind === 'delete') return course(site)
    ROUNDS[kind].lay(site)
    titled(site, ROUNDS[kind])
  } }
  m = {
    id: `mouseGame.${kind}`, half: 300, cell: 4, sea: null, land: () => NaN, paint: () => ({ floor: 'plate' }), places: [place],
    weather: { top: hex(0xe3e7ec), low: hex(0xf3f5f7), sun: [-0.42, 0.8, 0.42], glow: [1.04, 1.03, 1.02], shade: [0.82, 0.84, 0.9], haze: [60, 320], clouds: 0, rain: 0 },
    start: kind === 'delete' ? { at: [CAR.x, TOP, CAR.z], yaw: CAR.yaw } : ROUNDS[kind].start,
  }
  maps.set(kind, m)
  return m
}
