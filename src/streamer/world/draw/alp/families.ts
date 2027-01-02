// What stands still on the alp is drawn family by family, each with a program that knows nothing but the stuffs of that family (../surface.ts, OF; ../still.ts). One program that could do everything there is, the island's
// forty stuffs too, painted the very same roof in 19 milliseconds and not in 13 (2027-01-01): a card keeps room for the longest way through a program, whichever way a point goes.
import { ALP } from '../../alp/stuff'
import { STUFF } from '../../types'

/** In this order: 1 is the first. What is in none of them goes with the last. Whatever can be thin, has holes, or just goes from before him, is drawn with the program for everything (0), after the others. A new stuff may stay out
 * of here; it is only dearer then. Whoever puts one in looks for its name in alp/look.ts and ../surface.ts: there stands which family may ask for it. */
export const FAMILIES: readonly (readonly number[])[] = [
  [ALP.beam, ALP.board, ALP.cut, ALP.shingle, ALP.bark],
  [ALP.rock, ALP.wall, ALP.flag, ALP.lime, ALP.crust, ALP.cobble, ALP.wax],
  [ALP.soil, ALP.moss, ALP.straw],
  [ALP.petal, ALP.leaf, ALP.stalk, ALP.skin],
  [ALP.grown],
  [ALP.spruce, ALP.fungus, ALP.gill, ALP.rot, ALP.sawn, ALP.split, ALP.dust, ALP.resin, ALP.tuft, ALP.duff],
  // All others: the snow on the mountains, cans, lanterns, clods. They had gone with the rest, which may leave points of them out, and so the card could not ask first who is in front: among the rocks a tenth of a picture
  // (2027-01-02, 15.2 and 13.8 milliseconds).
  [],
]
/** The last of them: what is in no list and always whole. It is drawn with the program for the rest until its own has come (../paint.ts). */
export const OTHERS = FAMILIES.length - 1
/** The number of the rest in a list of all of them, the families before it. */
export const REST = FAMILIES.length
/** One sees through ice, and a cloth goes thin right before the lens (kin.ts). */
const THIN = [ALP.ice, STUFF.cloth]
/** Of these: that of the wood. What is of it stays as it is, also in something that just goes from before him: so the rest need not know how a trunk is painted, a fifth of all it had to know (still.ts, 2027-01-01). */
export const WOODS = FAMILIES.findIndex((f) => f.includes(ALP.spruce))
/** For each stuff the number of its family in such a list. */
export const familyOf = new Uint8Array(256).fill(OTHERS)
FAMILIES.forEach((f, i) => { for (const s of f) familyOf[s] = i })
for (const s of THIN) familyOf[s] = REST

/** One program draws the copies of a family and what of it stands there once: each more is half a second for whoever comes for the first time. From this number on `which` (../surface.ts) is no copy's; it says whose ground that is
 * on, one more for each place, and 0 is nobody's. */
export const NO_COPY = 0x80000000

/** For a shader: for which of them it is, and what it may ask for. A question that begins with one of these is none for a program of another family: the compiler leaves it out. */
export const OF = `
#ifndef OF
#define OF 0
#endif
#define ANY_OTHER (OF==0||OF==${OTHERS + 1})
`
export const MAY = `
const bool MAY_TIMBER=OF==0||OF==1, MAY_STONE=OF==0||OF==2, MAY_EARTH=OF==0||OF==3, MAY_LEAFY=OF==0||OF==4, MAY_GROWN=OF==0||OF==5, MAY_WOODS=OF==0||OF==6, MAY_OTHER=ANY_OTHER;
`
