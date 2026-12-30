import { hex, Sink, stamp, turned } from '../../../../deadwatch/ending/mesh'
import { oldCar } from '../../../cast'
import { delight } from '../../../ride/body'
import { flow } from '../../../ride/flow'
import { say } from '../../../ride/moments'
import { at, lathe, line } from '../../../../roll/props/kit'
import type { ComerKind } from '../comers'
import { byHim, flat, isFree } from '../feet'
import { behind, now, rolls, roomFor, secs, seenBy, sideFor } from './move'

// The old car once more, as a toy that somebody has wound up. It draws level with him, honks, wants to race, is off like a shot, and has run down before one has got anywhere.

const SIZE = 0.36, WIDE = 3
const part = new Sink(), key = hex(0xd8dee8)
export const car: ComerKind = {
  can: (s, w) => s.ride.v > 3.5 && roomFor(s, w, 14, WIDE),
  begin(c, s, w) {
    c.side = sideFor(s, w, 14, WIDE) || c.side
    behind(c, s, w, 15, WIDE)
    Object.assign(c, { v: s.ride.v + 6, does: 'comes' })
    say(s, 'honk', 2, c.at, 0.8, 'toy')
  },
  step(c, s, w) {
    const r = s.ride, t = secs(c, s), { ahead } = seenBy(s, c.at)
    if (!isFree(s) && c.does !== 'stops') now(c, s, 'stops')
    switch (c.does) {
      case 'comes':
        rolls(c, byHim(s, 10, WIDE * c.side), r.v + Math.min(7, 2 + (3 - ahead) * 0.8), w)
        if (ahead > 1.8) now(c, s, 'dares')
        return t < 8
      case 'dares':
        // Beside him, to and fro, and it honks: twice, and then the long one.
        rolls(c, byHim(s, 10, WIDE * c.side), Math.max(1, r.v + (2 + Math.sin(t * 7) * 0.7 - ahead) * 3), w)
        if ([20, 45, 80].includes(s.tick - c.since)) say(s, 'honk', s.tick - c.since === 80 ? 2 : 1, c.at, 0.8, 'toy')
        if (t > 1.45) {
          now(c, s, 'races')
          say(s, 'brrrm', 2, c.at, 1, 'toy')
        }
        return true
      case 'races': {
        // It is wound up for so many seconds.
        const left = Math.max(0, 1 - Math.max(0, t - 1.6) / 1.9)
        rolls(c, byHim(s, 34, WIDE * c.side), left ? Math.max(1.5, (r.v + 7.5) * left) : 0, w, 0.06)
        if (left && t < 1.9 || c.v > 0.2) return true
        now(c, s, 'stops')
        say(s, 'creak', 1, c.at, 0.6)
        return true
      }
      default:
        c.v *= 0.9
        // He has won.
        if (!c.m && ahead < -0.5 && t < 6 && isFree(s) && r.kind === 'wheel') {
          c.m = s.tick
          delight(r, 1)
          flow(s, r)
          say(s, 'honk', 2, c.at, 0.6, 'toy')
        }
        return t < 9 && flat(c.at, r.at) < 70
    }
  },
  draw(c, sink, s, shot) {
    const t = secs(c, s), far = Math.hypot(c.at[0] - shot.at[0], c.at[2] - shot.at[2])
    if (far > 120) return
    const fast = c.does === 'races' ? Math.max(0, 1 - t / 0.5) : 0, honks = c.does === 'dares' ? [20, 45, 80].reduce((k, h) => Math.max(k, 1 - Math.abs(s.tick - c.since - h - 5) / 9), 0) : 0
    part.clear()
    oldCar(part, turned([0, 0, 0], 0), { turn: c.hop / (0.67 * SIZE), honk: Math.max(0, honks), hit: 0, far: 0 })
    // The key in its back goes round, slower and slower.
    const k = at(turned([0, 0, 0], 0), [-3.1, 1.5, 0], 0, 0, 0), spin = c.does === 'stops' ? c.hop * 0.4 : c.hop * 0.4 + s.tick * 0.05
    line(part, k, [0.3, 0, 0], [-0.7, 0, 0], 0.14, key, 8)
    for (const side of [-1, 1]) lathe(part, at(k, [-0.95, Math.cos(spin) * 0.52 * side, Math.sin(spin) * 0.52 * side], 0, spin, Math.PI / 2), [[-0.07, 0.42], [0.07, 0.42]], key, 14, 1)
    // It puts its nose up as it is off, and shakes while it waits.
    const shake = c.does === 'dares' ? Math.sin(s.tick * 1.7) * 0.03 : 0
    stamp(sink, part, turned([c.at[0], c.at[1] + shake * 0.6, c.at[2]], c.yaw, 0, 0.32 * fast), SIZE)
  },
}
