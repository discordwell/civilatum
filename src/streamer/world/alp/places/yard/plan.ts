// The measures of the cellar that the painter wants to know too, without all that is built with them.

export const FLOOR = 22.4
/** The way out: from where to where, how high at its sides and in its middle, and how deep the wall is. */
export const DOOR = { from: 9, to: 19, side: 36.6, top: 39.6, in: 41, out: 48.3 } as const
/** The cellar itself. */
export const ROOM = { x0: -18, x1: 38, z0: -40, z1: 41, spring: 30.4, crown: 41.4 } as const
/** The door that hangs in it (door.ts), and how far it stands ajar, in radians. */
export const DOOR_ID = 'yard.door', AJAR = 0.36
/** How wide its leaf is. It hangs on the west side. */
export const WIDE = DOOR.to - DOOR.from - 0.2
