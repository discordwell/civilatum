import { REVIEWS } from '../../content/steam'
import { launch } from '../timing'

// Seconds that the picture and the sound have to agree on, and that depend on how much there is of something.

/** Each of the first pieces of slop is found: the eye goes along with them (slop/). Then the list runs. */
export const FOUND = [0.35, 0.68, 1.0, 1.28, 1.5, 1.7, 1.88, 2.02, 2.12, 2.2].map((x) => launch.check + x)
/** Each of the reviews comes: the first is alone for a moment; then one that can be read, another, and then they fall over each other. */
const ALONE = 2.4
export const COMES = REVIEWS.map((_, i) => (i ? launch.rolls + ALONE + (launch.halts - launch.rolls - ALONE - 0.4) * ((i - 1) / (REVIEWS.length - 2)) ** 0.66 : launch.rolls + 0.15))
