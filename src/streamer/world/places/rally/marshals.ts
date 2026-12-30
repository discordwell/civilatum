import { atIn, hex, turned, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { line, white } from '../../../roll/props/kit'
import { lives } from '../../cast/craft/alive'
import { peg } from '../../cast/figures/peg'
import { clamp } from '../../land/noise'
import { lastSaid, say } from '../../ride/moments'
import { STUFF, type Actor, type RGB, type Site } from '../../types'
import { trackAt } from './line'
import { frameOf, racersOf } from './racers'

// The marshals: clothes pegs with a scrap of cloth on a toothpick. Whoever comes by is waved past, as if he could go anywhere else; when somebody falls it is the other flag.

const POSTS: readonly (readonly [s: number, side: number, coat: number])[] = [[66, -11.2, 0xff5d86], [118, 10.6, 0x35a9f0], [232, -9.6, 0xffc21a], [326, -9.8, 0x2fcf7a], [398, -8.4, 0xff5d86], [498, 8.4, 0x35a9f0], [560, 9.8, 0xffc21a], [640, 10.4, 0x2fcf7a], [690, -9.6, 0xff5d86]]
interface Marshal { wave: number; bad: number; hop: number }

export function marshals(site: Site): void {
  const at = POSTS.map(([s, side]): V3 => { const [x, , z] = trackAt(s, side).at; return [x, site.land(x, z), z] })
  // One actor for each: they are far apart.
  for (const [i, [s0, side, coat]] of POSTS.entries()) {
    const yaw = trackAt(s0).yaw + (side > 0 ? 1 : -1) * Math.PI / 2, o = at[i]!
    const one: Actor<Marshal> = {
      id: `rally.marshal.${i}`, at: o, wakes: 90, seen: 110,
      begin: () => ({ wave: 0, bad: 0, hop: 0 }),
      step(me, s) {
        const near = Math.hypot(s.ride.at[0] - o[0], s.ride.at[2] - o[2]), fell = lastSaid(s, 'fall')
        const comes = (near < 26 && Math.abs(s.ride.v) > 2) || (racersOf(s)?.all ?? []).some((r) => { const f = frameOf(r).o; return Math.hypot(f[0] - o[0], f[2] - o[2]) < 20 })
        if (fell?.tick === s.tick && near < 40) { me.bad = 200; say(s, 'peep', 1, o, 0.6) }
        me.bad = Math.max(0, me.bad - 1)
        me.wave += ((comes || me.bad ? 1 : 0) - me.wave) * 0.07
        me.hop = near < 14 && Math.abs(s.ride.v) > 6 ? 1 : me.hop * 0.95
      },
      draw(me, sink, s, shot) {
        const far = Math.hypot(shot.at[0] - o[0], shot.at[2] - o[2]), t = s.tick / 60 + i * 1.3, up = Math.abs(Math.sin(t * 7)) * 0.32 * clamp(me.hop)
        const f = turned([o[0], o[1] + up, o[2]], yaw, 0.09 * Math.sin(t * 6) * me.wave)
        peg(sink, f, { colour: hex(coat), hat: i % 3 ? 'none' : 'beanie', live: lives(s, me, i + 40) })
        if (far < 90) flag(sink, f, me.wave, t, me.bad ? hex(0xffd21a) : null)
      },
    }
    site.actor(one)
  }
}
/** Chequered; or yellow, when it is serious. */
function flag(s: Sink, f: ReturnType<typeof turned>, wave: number, t: number, bad: RGB | null): void {
  const a = 0.35 + wave * (0.55 + 0.75 * Math.sin(t * 8)), foot: V3 = [0.12, 0.5, 0.42], tip: V3 = [0.12 + 0.25, 0.5 + Math.cos(a) * 1.75, 0.42 + Math.sin(a) * 1.75]
  line(s, f, foot, tip, 0.03, [0.9, 0.72, 0.47], 5, STUFF.wood)
  const n = 4, m = 3, w = 1.15, h = 0.78, dir = [0, Math.cos(a), Math.sin(a)] as const
  const p = (i: number, j: number): V3 => {
    const u = i / n, v = j / m, k = 0.16 * Math.sin(u * 5 - t * 11) * u * (0.4 + wave)
    return atIn(f, [tip[0] + k, tip[1] - dir[1] * v * h - u * w * (0.35 - 0.2 * wave) * 0.6, tip[2] - dir[2] * v * h + u * w * 0.95])
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) s.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), f.x, bad ?? ((i + j) % 2 ? hex(0x23202e) : white), STUFF.cloth)
}
