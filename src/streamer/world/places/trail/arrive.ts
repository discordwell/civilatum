import type { V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Site, State } from '../../types'
import { down, onStreet, STREET } from './ground'
import { TOWN, type TownMe } from './rise'
import { clamp, smooth, wrap } from './sums'

// Whoever comes in through the folder. His own eye would graze its edge, and look past what one has come for: this one goes through the
// middle of its door. There it stays behind for two seconds, so that the whole street stands up in one picture (rise.ts), from the saloon to the
// oxen in the river; and then it comes after him, turned a little to the right.

/** Through the folder's door, and the way it leads (places/ring/gates.ts). */
const DOOR = { x: STREET.x, z: STREET.z, yaw: 0.2 + Math.PI } as const
/** So far it turns to the right, and between which metres of the street. */
const TURN = 0.25
/** Where it stays: metres down the street and beside its middle, how high, and how wide it opens; and for how many ticks from the first house on. */
const STAYS = { u: 0.9, v: -1.2, high: 5, wide: 1.02, till: 190 } as const
const mix = (a: number, b: number, k: number): number => a + (b - a) * k

function eye(s: State, _shape: number, own: Eye): Eye | null {
  const r = s.ride
  if (s.fall || r.kind !== 'wheel') return null
  const his = onStreet(r.at[0], r.at[2])
  const comes = smooth((Math.cos(r.yaw - STREET.yaw + his.u * STREET.turns) - 0.2) / 0.5) * smooth((11 - Math.abs(his.v)) / 4)
  if (!comes) return null
  // How far before the door the eye is, and how far to its right.
  const [c, n] = [Math.cos(DOOR.yaw), -Math.sin(DOOR.yaw)], [dx, dz] = [own.at[0] - DOOR.x, own.at[2] - DOOR.z]
  const ahead = dx * c + dz * n, aside = dz * c - dx * n
  const door = comes * smooth((ahead + 10.5) / 6) * smooth((2 - ahead) / 5)
  const at: V3 = [own.at[0] + n * aside * door, own.at[1] - 0.5 * door, own.at[2] - c * aside * door]
  const [ax, ay, az] = [own.aim[0] - own.at[0], own.aim[1] - own.at[1], own.aim[2] - own.at[2]]
  const far = Math.hypot(ax, az), looks = Math.atan2(-az, ax)
  const turn = -TURN * comes * smooth((ahead + 2) / 7) * smooth((25 - his.u) / 8)
  const yaw = looks + wrap(DOOR.yaw + 0.06 - looks) * door * 0.8 + turn
  const his_ = { ...own, at, aim: [at[0] + Math.cos(yaw) * far, at[1] + ay, at[2] - Math.sin(yaw) * far] as V3, wide: mix(own.wide, 0.92, clamp(-turn / TURN)) }
  // Only while it is getting up: whoever rolls about in the street afterwards has his own eye.
  const town = s.cast[TOWN] as TownMe | undefined, since = town ? s.tick - town.all : 1e6
  const stays = comes * smooth((his.u - 5.5) / 6) * smooth((31 - his.u) / 9) * smooth((STAYS.till - since) / 50)
  if (!stays) return his_
  const from = down(STAYS.u + Math.max(0, his.u - 8) * 0.3, STAYS.v), y = r.at[1], way = STREET.yaw - 15 * STREET.turns - 0.07
  const there: V3 = [from.x, y + STAYS.high, from.z], to: V3 = [from.x + Math.cos(way) * 16, y + 2.7, from.z - Math.sin(way) * 16]
  const between = (a: V3, b: V3): V3 => [mix(a[0], b[0], stays), mix(a[1], b[1], stays), mix(a[2], b[2], stays)]
  return { ...his_, at: between(his_.at, there), aim: between(his_.aim, to), wide: mix(his_.wide, STAYS.wide, stays) }
}

export function arrives(site: Site): void {
  site.lens({ id: 'trail.arrive', at: [-170, site.land(-170, 86) + 2, 86], half: [22, 6, 18], blend: 0.5, eye })
}
