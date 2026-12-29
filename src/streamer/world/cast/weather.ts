import { at, atIn, bend, box, clamp, face, gold, halfPi, hex, ink, line, mix3, orange, puff, sides, smooth, stamp,
  tau, white, WORLD, type Frame, type Sink, type V3, type View } from './paint'
import { Sink as Buffer } from '../../deadwatch/ending/mesh'
import { aim, localPoint, mounted } from './pose'

export interface Storm extends View {
  flash?: number
  chase?: number
  glare?: number
  shut?: number
  peek?: number
  target?: V3
  wire?: V3
  suck?: number
  sneeze?: number
  belch?: number
  sleep?: number
  small?: number
  time?: number
}

const violet = hex(0x686299), thunder = hex(0x434375), edge = hex(0x9890cb), hot = hex(0xffedab)
const gum = hex(0x482948), tongue = hex(0xe24965)
const mist = new Buffer()

function eyes(s: Sink, g: Frame, p: Storm, size: number) {
  const { flash = 0, shut = 0, peek = 0, glare = 0, sleep, sneeze = 0, far } = p
  for (const k of sides) {
    const r = size
    const eye = at(g, [k * 1.34 * r, 0, 0], k * 0.12)
    const look = aim(at(eye, [0, 0, 0], -halfPi), { target: p.target })
    const closed = sleep ? k === 1 ? 1 - peek : 1 : Math.max(shut, sneeze)
    if (closed < 0.85) {
      puff(s, eye, [r * 0.94, r * (0.98 - 0.76 * closed), r * 0.397],
        mix3(white, orange, flash), far ? 7 : 12, 3)
      const dx = p.target ? Math.sin(look.yaw) * 0.47 : glare * 0.43 - k * 0.227
      const dy = p.target ? Math.sin(look.pitch) * 0.51 : -0.18
      const pupil = at(eye, [dx * r, dy * r * (1 - closed), 0.315 * r])
      puff(s, pupil, [r * 0.38, r * 0.481 * (1 - closed), r * 0.203], ink, far ? 5 : 9)
      if (!far) puff(s, at(pupil, [0.1 * r, 0.16 * r, 0.171 * r]), [r * 0.109, r * 0.13, r * 0.074], white, 6, 3)
    }
    if (closed > 0.4) {
      for (const j of sides) {
        const v = sleep ? 0.282 : k * j * 0.468
        const lid = at(eye, [-k * 0.283 * r, sleep ? -0.138 * r : 0, 0.311 * r])
        const x = sleep ? j * 0.92 : k * 1.22
        line(s, lid, [0, 0, 0], [r * x, v * r, -0.042 * r], r * 0.124, ink)
      }
    }
    if (!sleep) {
      const brow = at(eye, [0, (0.659 + closed * 0.16) * r, 0.389 * r], 0, 0, k * (0.37 + 0.19 * flash))
      box(s, brow, [1.215 * r, 0.223 * r, 0.132 * r], ink)
    }
  }
}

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
    puff(s, g, [r * 1.67, r, r], belch ? i % 2 ? gold : orange : white, 8, belch ? 3 : 0)
    if (belch) puff(s, at(g, [0, 0.19 * r, 0.559 * r]), [1.24 * r, 0.621 * r, 0.67 * r], hot, 7, 3)
  }
}

function wall(s: Sink, f: Frame, p: Storm) {
  const { flash = 0, chase = 0, far, suck = 0, belch = 0, sneeze = 0, small } = p
  const count = small ? 1 : 5
  const tint = mix3(violet, hot, flash)
  for (let i = -count; i <= count; i++) {
    const wave = 0.5 + 0.5 * Math.cos(2.57 * i + chase * 4)
    const bulge = Math.cos(i * 4.741 + 0.86)
    const bank = at(f, [-21 + wave * 3, 0, i * 23])
    const shade = mix3(thunder, tint, wave * 0.72)
    puff(s, at(bank, [0, 32, 0]), [18.2, 32, 22.41], shade, far ? 6 : 10)
    puff(s, at(bank, [-9, i ? 49 + wave * 16 : 65, 0]), [22.7, 25, 24.41], tint, far ? 6 : 10)
    puff(s, at(bank, [9.2, 43 + bulge * 10, 0]),
      [13.7, 16.4 + wave * 6, 18.71], shade, far ? 5 : 9)
    if (Math.abs(i) >= 2) {
      const y = 16.8 - bulge * 6.9
      puff(s, at(bank, [13.31, y, 0]), [14.1 + wave * 5, y, 18 + bulge * 3], tint, far ? 5 : 10)
      if (flash && i % 2) {
        const bolt = at(bank, [36, 29 + wave * 8, 0], halfPi)
        line(s, bolt, [0, 0, 0], [-7, -14, 0], flash * 1.9, gold, 4)
        line(s, bolt, [-7, -14, 0], [1, -12, 0], flash * 1.9, gold, 4)
        line(s, bolt, [1, -12, 0], [-3, -23, 0], flash * 1.9, gold, 4)
      }
    }
  }
  const g = at(f, [0, 26 + chase * 2, 0], halfPi)
  puff(s, g, [39, 26, 14.9], tint, far ? 8 : 16)
  for (const k of sides) {
    puff(s, at(g, [k * 30, -5, 1]), [14, 17, 12], tint, far ? 6 : 10)
    puff(s, at(g, [k * 18, 16, -2]), [18, 20, 13.7], tint, far ? 6 : 10)
  }
  eyes(s, at(g, [0, 8.31, 14.19]), p, 7.57)
  puff(s, at(g, [0, -1.45, 15.21]), [4.82, 3.13, 3.821], edge, 10)
  const mouth = at(g, [0, -13.69, 13.44], -halfPi)
  const width = 19.7 - 14.51 * suck + 3.481 * sneeze
  const high = 8.11 - 3.19 * suck + 2.701 * belch
  puff(s, mouth, [3.012, high + 1.3, width + 1.48], thunder, 16)
  puff(s, at(mouth, [1.071, 0, 0]), [3.41, high, width], ink, 16)
  if (!suck) {
    puff(s, at(mouth, [3.29, -high * 0.6, 0]), [0.91, high * 0.251, width * 0.58], tongue, 12)
    for (const k of sides) box(s, at(mouth, [3.174, high * 0.72, 2.49 * k]),
      [0.768, high * 0.201, 2.216], white)
  }
  const lip = at(mouth, [4.421, 0, 0])
  gulp(s, lip, p, 6.7)
  return { mouth: lip }
}

// A hollow half barrel. The entrance is at ground level, unobstructed to x=-3.
function sleeping(s: Sink, f: Frame, p: Storm) {
  const t = ((p.time ?? 0) % 7 + 7) % 7
  const breath = smooth(t / 2.5) - smooth((t - 3) / 1.5)
  const { far, flash = 0 } = p
  const tint = mix3(violet, hot, flash)
  const h = breath * 1.24
  puff(s, at(f, [-10, 11, 0]), [7, 11, 14], thunder, 12)
  puff(s, at(f, [0, 16.5 + h, 0]), [15.98, 11.5, 15.4], tint, far ? 8 : 16)
  puff(s, at(f, [10.1, 12.19 + h, 0]), [6.9, 6.69, 12.14], tint, 12)
  for (const k of sides) {
    puff(s, at(f, [0, 8.46 + h, k * 12.02]), [15.24, 8.46 + h, 7.98], tint, far ? 7 : 12)
    puff(s, at(f, [8.1, 6.85, k * 9.49]), [8.786, 6.85, 5.369], tint, far ? 7 : 12)
    puff(s, at(f, [-1, 14.82 + h, k * 9.62]), [12, 8.81, 8.885], tint, far ? 7 : 12)
  }
  for (const k of sides)
    puff(s, at(f, [2.75, 18.39 + h, k * 8.33]), [9.23, 7.93, 8.38], tint, far ? 6 : 12)
  const mouth = at(f, [17, 0, 0])
  const rings = [[-20, 4.5, 5.3], [-2, 4, 5], [0, 4, 5], [0.062, 4.58, 5.51], [-1, 6.21, 7], [-9, 7, 8]]
  const point = (i: number, j: number) => {
    const [x, w, y] = rings[i], a = j * Math.PI / 18
    return atIn(mouth, [x, Math.sin(a) * (y + h * 0.26), w * Math.cos(a)])
  }
  for (let i = 1; i < rings.length; i++) for (let j = 0; j < 18; j++)
    face(s, point(i - 1, j), point(i - 1, j + 1), point(i, j + 1), point(i, j),
      [ink, gum, thunder, violet, violet][i - 1])
  const mask = at(mouth, [-0.58, 11.83 + h, 0], halfPi)
  eyes(s, mask, p, 3.215)
  puff(s, at(mask, [0, -3.562, -0.571]), [2.661, 1.69, 1.62], edge, 10)
  gulp(s, at(mouth, [0, 2.7, 0]), p, 2.861)
  return { mouth }
}

export function stormWall(s: Sink, f: Frame, p: Storm = {}) {
  if (p.sleep) return sleeping(s, f, p)
  if (!p.small) return wall(s, f, p)
  mist.clear()
  const scale: V3 = [0.022, 0.022, 0.022]
  const local = (v?: V3) => v && localPoint(f, v, scale)
  const storm = wall(mist, WORLD, { ...p, target: local(p.target), wire: local(p.wire) })
  stamp(s, mist, f, scale)
  return { mouth: mounted(f, storm.mouth, scale) }
}
