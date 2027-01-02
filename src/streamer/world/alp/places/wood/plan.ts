// The wood as somebody has composed it: where each trunk stands, where the sun comes down between them and what it falls on, where one rides. Everything else in this folder, and the painter of the wood (draw/alp/grove/), goes by these
// numbers. Whoever moves something looks at the postcard afterwards: `wood.view`, from the round into the wood.

export const WOOD = { x: -204, z: -216, rx: 84, rz: 84 } as const

/** A spruce: where it stands, how thick it is as high as he is (half of it), how high; which way it leans, in metres at a height of a hundred; how many roots go out from it; and how far its boughs reach, for those of one of the wood. */
export interface Trunk { x: number; z: number; r: number; high: number; lean: readonly [x: number, z: number]; roots: number; broad?: number }
const spruce = (x: number, z: number, r: number, high: number, lx = 0, lz = 0, roots = 6): Trunk => ({ x, z, r, high, lean: [lx, lz], roots })
// (Its roots reach three and a half times as far as it is thick: from the middle of the round, and of any other way, keep twenty-two metres. places/alp/way.check.ts says who falls over one.)
export const TRUNKS: readonly Trunk[] = [
  // No wood is a colonnade: every other one leans, a few of them six degrees, north or south, for one looks at them from the east; and of those at the edge the near ones are the high ones, or the eye makes all of them alike (an art director, 2027-01-01).
  // Before the postcard's eye: one beside the round on the left, one near on the right, and then paler and paler into the depth.
  spruce(-182, -136, 5, 252, -3, 7), spruce(-175, -192, 5.5, 268, 1, -5, 7), spruce(-221, -169, 3.9, 190, 3, 8, 5), spruce(-240, -196, 5.3, 256, -1, -5, 7), spruce(-199, -226, 5.7, 292, 2, 1), spruce(-254, -218, 5.9, 290, 0, 5),
  spruce(-266, -184, 4.8, 240, -2, -8), spruce(-280, -206, 4.2, 214, 1, 7), spruce(-286, -170, 4.6, 204, -4, -8, 5),
  // Up on the bank and behind it.
  spruce(-166, -234, 4.6, 205, 3, 9), spruce(-210, -251, 5.5, 262, -2, 0, 7), spruce(-256, -248, 5.9, 300, 1, -1, 7), spruce(-186, -262, 5.4, 290, 0, -5), spruce(-280, -246, 5.6, 266, -1, 0), spruce(-148, -212, 5.1, 270, 2, -11, 7),
  // Round the wood cutter's place, and on towards the wall.
  spruce(-256, -309, 5.5, 262, 0, -6), spruce(-162, -303, 4.6, 205, 1, 4), spruce(-272, -284, 5.8, 272, -2, 1), spruce(-200, -322, 5.6, 288, 3, 4), spruce(-128, -304, 5.2, 286, 2, 9, 7), spruce(-292, -312, 5.7, 270, 1, 0),
  spruce(-300, -238, 5.4, 240, -3, 6), spruce(-168, -332, 5.3, 240, 0, -7),
]

/** So far their crowns keep the sun and most of the sky away: rounds that run into one another, soft at their edges. */
export const ROOFS: readonly (readonly [x: number, z: number, r: number])[] = [[-206, -188, 46], [-246, -196, 50], [-210, -232, 44], [-262, -240, 46], [-172, -222, 34], [-276, -190, 36]]
/** Metres over which the shade of the crowns begins. */
export const SOFT = 26

/** Where the sun comes down between the crowns: what it falls on, and how wide it is there. Its foot stays where it is at every hour of the day; it only comes from somewhere else. */
export const SHAFTS: readonly (readonly [x: number, y: number, z: number, r: number])[] = [
  // The fly agaric; beside the log; through the hole in it; the depth.
  [-182, 73, -173.5, 4.6], [-216, 71.5, -186, 5.2], [-207.8, 73.19, -195.95, 1.25], [-262, 70, -196, 6],
  // Where the ride goes into the log; the bank; under the roots, where somebody is at home; the ring.
  [-223, 75, -216, 4.6], [-196, 84, -240, 5], [-247, 72, -189, 3.6], [-241, 72, -162, 5.4],
  // Behind the web; two far ones that only give the wood its depth.
  // And one that lies across his way where he has just come in: he rides through it (an art director, 2027-01-01).
  [-193, 70.4, -169.4, 4.4],
  [-172.8, 77.5, -210.7, 6], [-232, 84, -246, 5.5], [-276, 72, -226, 6.5], [-184, 80, -218, 3.6],
]
/** The one of them that lies across his way: one sees more of it, for he looks at it from the side and against the dark. */
export const CROSSES = SHAFTS.findIndex(([x, , z]) => x === -193 && z === -169.4)
/** The one that comes through the knot-hole of the fallen trunk. It has a way of its own, at every hour the same: nearly along the trunk, where the sun of the morning and the moon stand, and half steep, so that it meets him in the middle. Along the sun's it lay on the wall, and the trunk's own
 * shadow was over it: nobody had ever seen it (2027-01-02). */
export const KNOT = { nth: SHAFTS.findIndex(([x, , z]) => x === -207.8 && z === -195.95), from: [0.5, Math.SQRT1_2, 0.5] } as const
/** The tangent of the height from which it comes down in here, at the least: through the gaps of the crowns the light of a low sun falls steeper than the sun stands. */
export const STEEP = 0.66

/** The fallen trunk: he rolls in at `from` and comes out at `to`, where the sun is. Its middle over the ground, how thick it is outside and how wide inside; and so many metres along it is a knot-hole in its back. */
export const LOG = { from: [-216.6, -208] as const, to: [-196, -181] as const, up: 3.55, out: 4.9, in: 3.75, hole: 22 } as const

/** The ground under it, from one end to the other: a little downhill. */
export const LOGBED = [74.6, 71.4] as const

export const AGARIC: readonly [x: number, z: number] = [-182, -173.5]
/** Where the wood cutter works: level ground, open to the west. */
export const CLEARING = { x: -212, z: -287, y: 99.6, r: 31 } as const
/** Under the roots of a spruce, by the bilberries: there the hedgehog's child wants to be. */
export const HEDGEHOG = { x: -247.5, z: -187, yaw: -0.9 } as const
/** A ring of small mushrooms, beside the path and in the light. */
export const RING = { x: -216, z: -187.5, r: 3.9 } as const
/** The hill the ants have made of needles. */
export const ANTHILL = { x: -241, z: -164.5, r: 11, high: 9 } as const

export const flat = (a: readonly [number, number], b: readonly [number, number]): number => Math.hypot(a[0] - b[0], a[1] - b[1])
const along = (() => { const [a, b] = [LOG.from, LOG.to], l = flat(a, b); return { x: a[0], z: a[1], dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l, l } })()
export const LOGWAY: { readonly dx: number; readonly dz: number; readonly l: number } = along
/** Metres along the fallen trunk, and beside its middle. */
export const inLog = (x: number, z: number): readonly [ahead: number, aside: number] => { const [p, q] = [x - along.x, z - along.z]; return [p * along.dx + q * along.dz, Math.abs(p * along.dz - q * along.dx)] }
export const inside = (x: number, z: number, wide: number): boolean => { const [ahead, aside] = inLog(x, z); return aside < wide && ahead > -wide * 0.6 && ahead < along.l + wide * 0.6 }
