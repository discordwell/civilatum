import type { Frame } from '../deadwatch/ending/mesh'
import { local } from './head'
import type { Pose } from './pose'

// Where his body and his head are. By itself, for the island's mouse needs no more of this one, and Big Cheese's page would wait for all of the climb with it (roll/mouse.ts).

export const bodyOf = (foot: Frame, p: Pose) => local(foot, [p.fore, p.up - p.coil * 0.21, 0], p.yaw, p.side, p.roll)
/** Where his head is, and which way it looks. */
export const headOf = (foot: Frame, p: Pose) => local(bodyOf(foot, p), [0.142, 0.582 - 0.334 * p.coil, 0], p.turn, p.cock, p.nod)
