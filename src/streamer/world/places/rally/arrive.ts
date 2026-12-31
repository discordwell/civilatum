import type { V3 } from '../../../deadwatch/ending/mesh'
import { clamp, mix, rise } from '../../land/noise'
import type { Eye, Site, State } from '../../types'

// Whoever comes in through the folder. His own eye would graze its edge: this one goes through the middle of its door, and then turns a little to the left, and up, until all
// of it is in one picture: the crowd, the giant cone with the sun behind it and somebody's shadow in it, the gap, and the way that leads there.

/** The folder's door, 8 m wide, and the way in through it (places/ring/gates.ts); it is looked through this way. */
const DOOR = { x: 161, z: 82, yaw: Math.atan2(82, -161) - Math.PI } as const
/** The way it looks then: at the tip of the cone, over the crowd's heads; and how much farther it opens. */
const LOOKS = { yaw: 0.17, up: 1.9, wide: 1 } as const
/** In the door it looks past him, to the right: or he would stand right before all there is to see. */
const ASIDE = 0.2
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

function eye(s: State, _shape: number, own: Eye): Eye | null {
  const r = s.ride
  if (s.fall || r.kind !== 'wheel') return null
  const [c, n] = [Math.cos(DOOR.yaw), -Math.sin(DOOR.yaw)]
  const along = (p: V3): { ahead: number; aside: number } => { const [dx, dz] = [p[0] - DOOR.x, p[2] - DOOR.z]; return { ahead: dx * c + dz * n, aside: dz * c - dx * n } }
  const his = along(r.at), it = along(own.at)
  const comes = rise(0.1, 0.6, Math.cos(r.yaw - DOOR.yaw)) * rise(8, 5, Math.abs(his.aside)) * rise(-17, -13, his.ahead)
  if (!comes) return null
  // Through the middle of the door, and not so high that the lintel is in the way.
  const door = comes * rise(-11, -4, it.ahead) * rise(4, 0.5, it.ahead)
  const at: V3 = [own.at[0] + n * it.aside * door * 0.85, own.at[1] - 0.6 * door, own.at[2] - c * it.aside * door * 0.85]
  const [ax, ay, az] = [own.aim[0] - own.at[0], own.aim[1] - own.at[1], own.aim[2] - own.at[2]], far = Math.hypot(ax, az), looks = Math.atan2(-az, ax)
  // Once it is through, for two seconds, all of it.
  const all = comes * rise(-3, 2.5, it.ahead) * rise(24, 15, his.ahead)
  const yaw = looks + wrap(DOOR.yaw - ASIDE - looks) * door * 0.7 + wrap(LOOKS.yaw - looks) * all * 0.62
  return { ...own, at: [at[0], at[1] + all * 0.8, at[2]], aim: [at[0] + Math.cos(yaw) * far, at[1] + ay + all * LOOKS.up, at[2] - Math.sin(yaw) * far], wide: mix(own.wide, LOOKS.wide, clamp(Math.max(all, door * 0.4))) }
}
export function arrives(site: Site): void {
  site.lens({ id: 'rally.arrive', at: [164, site.land(164, 84) + 2, 84], half: [24, 6, 20], blend: 0.5, eye })
}
