import type { V3 } from '../../../deadwatch/ending/mesh'
import type { Eye, Site, State } from '../../types'
import { onStreet, STREET } from './ground'
import { clamp, smooth, wrap } from './sums'

// Whoever comes in through the folder. His own eye would graze its edge, and look past what one has come for: this one goes through the
// middle of its door, and then turns a little to the right, so that he has the houses on his left and the river with the oxen on his right.

/** Through the folder's door, and the way it leads (places/ring/gates.ts). */
const DOOR = { x: STREET.x, z: STREET.z, yaw: 0.2 + Math.PI } as const
/** So far it turns to the right, and between which metres of the street. */
const TURN = 0.25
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
  return { ...own, at, aim: [at[0] + Math.cos(yaw) * far, at[1] + ay, at[2] - Math.sin(yaw) * far], wide: mix(own.wide, 0.92, clamp(-turn / TURN)) }
}

export function arrives(site: Site): void {
  site.lens({ id: 'trail.arrive', at: [-170, site.land(-170, 86) + 2, 86], half: [22, 6, 18], blend: 0.5, eye })
}
