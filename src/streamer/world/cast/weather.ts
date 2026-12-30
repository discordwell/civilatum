import { bank, BROWS, frontFace, MAW, MAWS, tuft } from './figures'
import { at, bend, clamp, gold, halfPi, hex, ink, line, mix3, orange, puff, sides, stamp, white, WORLD, type Frame, type Sink, type V3 } from './paint'
import { Sink as Buffer } from '../../deadwatch/ending/mesh'
import { aim, localPoint, mounted } from './pose'

// What the storm on the road does, of which cast/figures/front.ts says of what it is.

export interface Storm {
  flash?: number
  chase?: number
  glare?: number
  shut?: number
  target?: V3
  wire?: V3
  suck?: number
  sneeze?: number
  belch?: number
  small?: number
  time?: number
}

const violet = hex(0x686299), thunder = hex(0x434375), hot = hex(0xffedab)
const mist = new Buffer()

function gulp(s: Sink, mouth: Frame, p: Storm, size: number) {
  const { belch = 0, sneeze = 0, suck = 0, time = 0, wire } = p
  if (suck || wire) {
    const end = wire ? localPoint(mouth, wire) : [size * (5 - 3 * suck), -size, 2.23 * size] as const
    const path = bend([0, 0, 0], [end[0] * 0.44, end[1] * 0.42 - size * 0.81,
      end[2] * 0.5 + Math.sin(time * 13) * 0.31 * size], end, 12, 1)
    for (let i = 1; i < path.length; i++) line(s, mouth, path[i - 1], path[i], 0.061 * size, ink, 5)
    if (!wire) {
      const pole = at(mouth, end, 0, 0.67 * suck, -suck * 0.66)
      line(s, pole, [0, -2.33 * size, 0], [0, 0.21 * size, 0], 0.149 * size, thunder)
      line(s, pole, [0, 0, -size], [0, 0, size], 0.096 * size, thunder)
      for (const k of sides) puff(s, at(pole, [0, 0.14 * size, k * size * 0.822]),
        [0.15 * size, 0.19 * size, 0.15 * size], white, 6)
    }
  }
  for (let i = 0; i < 9 && (belch || sneeze); i++) {
    const a = i * 2.4, d = (belch || sneeze) * size
    const g = at(mouth, [d * (0.9 + i * 0.62), d * (Math.sin(a) * 0.69 + 0.024 * i * i), d * Math.cos(a)])
    const r = d * (belch ? 1.14 - i * 0.095 : 0.31)
    // What it burps has the lamp of whatever it ate in it.
    tuft(s, g, [r * 1.67, r, r], belch ? i % 2 ? gold : orange : white, i, belch ? 1.4 : 0)
  }
}

function wall(s: Sink, f: Frame, p: Storm) {
  const { flash = 0, chase = 0, glare = 0, shut = 0, suck = 0, belch = 0, sneeze = 0, small, time = 0 } = p
  const count = small ? 1 : 5, lit = 0.34 + 1.7 * flash
  const tint = mix3(violet, hot, flash * 0.7)
  for (let i = -count; i <= count; i++) {
    const wave = 0.5 + 0.5 * Math.cos(2.57 * i + chase * 4), bulge = Math.cos(i * 4.741 + 0.86)
    const g = at(f, [-21 + wave * 3, 0, i * 23]), y = 16.8 - bulge * 6.9
    bank(s, {
      low: [at(g, [0, 32, 0], i), [1, 1, 1]], high: [at(g, [-9, i ? 49 + wave * 16 : 65, 0], 0.3 * i), [1, 1, 1]], mid: [at(g, [9.2, 43 + bulge * 10, 0], -0.4 * i), [1, (16.4 + wave * 6) / 19.4, 1]],
      ...(Math.abs(i) >= 2 && { fore: [at(g, [13.31, y, 0]), [(14.1 + wave * 5) / 16.6, y / 16.8, 1 + bulge / 6]] }),
    }, [mix3(thunder, tint, wave * 0.72), tint], i + 9, lit)
    if (flash && i % 2 && Math.abs(i) >= 2) {
      const bolt = at(g, [36, 29 + wave * 8, 0], halfPi)
      line(s, bolt, [0, 0, 0], [-7, -14, 0], flash * 1.9, gold, 4)
      line(s, bolt, [-7, -14, 0], [1, -12, 0], flash * 1.9, gold, 4)
      line(s, bolt, [1, -12, 0], [-3, -23, 0], flash * 1.9, gold, 4)
    }
  }
  const g = at(f, [0, chase * 2, 0]), closed = Math.max(shut, sneeze)
  // It looks at whoever it is after, with both eyes; the lids and the brows say the rest.
  const look = aim(at(g, [14, 34, 0]), { target: p.target }), gaze = p.target ? [clamp(look.yaw / 0.7, -1, 1), clamp(look.pitch / 0.6, -1, 1)] as const : [-glare, -0.25] as const
  const width = MAW.wide - 14.51 * suck + 3.481 * sneeze, high = MAW.high - 3.19 * suck + 2.701 * belch
  const maw = at(g, MAWS), brow = (k: number) => at(g, [BROWS[0], BROWS[1] - 1.2 * (1 - closed) + 0.4 * Math.sin(time * 1.3 + k), BROWS[2] * k], 0, -k * (0.37 + 0.19 * flash))
  frontFace(s, { face: g, mouth: { o: maw.o, x: maw.x, y: [maw.y[0] * high / MAW.high, maw.y[1] * high / MAW.high, maw.y[2] * high / MAW.high], z: [maw.z[0] * width / MAW.wide, maw.z[1] * width / MAW.wide, maw.z[2] * width / MAW.wide] }, browR: brow(1), browL: brow(-1) },
    { shut: closed, wide: 0.4 * flash, gaze, lit, paints: flash ? [tint] : undefined })
  const lip = at(maw, [4.3, 0, 0])
  gulp(s, lip, p, 6.7)
  return { mouth: lip }
}

export function stormWall(s: Sink, f: Frame, p: Storm = {}) {
  if (!p.small) return wall(s, f, p)
  mist.clear()
  const scale: V3 = [0.022, 0.022, 0.022]
  const local = (v?: V3) => v && localPoint(f, v, scale)
  const storm = wall(mist, WORLD, { ...p, target: local(p.target), wire: local(p.wire) })
  stamp(s, mist, f, scale)
  return { mouth: mounted(f, storm.mouth, scale) }
}
