import { FLOWERS, type Flower } from '../../flora/sown'

/** These grow here, and none of the others: what a place does not name comes by itself, and in the joints of a yard nobody lets a yarrow get as high as a tree. */
export const only = (some: Partial<Record<Flower, number>>): Partial<Record<Flower, number>> => ({ ...Object.fromEntries(FLOWERS.map((f) => [f, 0])), ...some })
