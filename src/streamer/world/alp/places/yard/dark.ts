import type { V3, Weather } from '../../../types'

/** Towards the sun as it stands for whoever is in the cellar: low, and nearly straight before the door. */
export const LOW: V3 = [0.19, 0.212, 1]
/** The light in the cellar: what comes in at the door, and next to nothing else. Over the last metres to the door it is already that of the morning outside, brighter than it is: his eyes are used to the dark. */
export const DARK: Partial<Weather> = { sun: LOW, glow: [2.1, 1.78, 1.32], shade: [0.3, 0.33, 0.42] }
/** How much of that gets in, as a part of what comes through the open door: its leaf stands `a` radians away from shut (door.ts). */
export const letsIn = (a: number): number => (a > Math.PI / 2 ? 1 : Math.min(1, 1.06 - 0.96 * Math.cos(a)))
