import { REVIEWS } from '../../content/steam'
import { launch } from '../timing'

// Seconds that the picture and the sound have to agree on, and that depend on how much there is of something.

/** Each of the first pieces of slop is found: the eye goes along with them (slop/). Then the list runs. */
export const FOUND = [0.35, 0.68, 1.0, 1.28, 1.5, 1.7, 1.88, 2.02, 2.12, 2.2].map((x) => launch.check + x)
/** Each of the reviews comes: one that can be read, another, and then they fall over each other. */
export const COMES = REVIEWS.map((_, i) => launch.rolls + (launch.halts - launch.rolls - 0.4) * (i / (REVIEWS.length - 1)) ** 0.62)
