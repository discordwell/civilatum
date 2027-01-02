import { add, dot, FLOATS, len, smooth, sub, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { cheeseOf, framesOf } from '../hero/bones'
import { heart } from '../ride/fall'
import { along, topOfAll } from '../ride/frame'
import type { Eye, State } from '../types'
import type { View } from './eye'

// What the lens holds sharp: his near eye, and with it all of him, from whatever of him is nearest to it, his nose, a hand, to whatever is farthest. It had been his middle and a fifth of the way round it: in a portrait his face is a metre nearer than that, and was soft while his ears and the grass
// beside him were sharp ("the nearest portrait of the film, and the face is not sharp", two art directors, 2027-01-02).

/** How wide the lens is open: pixels a far light is blurred by, of 1080 rows, for a thing one metre away that is sharp, at a usual angle; and the most. While he rides it
 * is nearly closed, for one reads what stands on the boards; only close to him it opens. */
const OPEN = 34, MOST = 15
/** Where he takes less of the picture's height than the first it opens, and all the way at the second, so that he is found in all that lies about: twice as far off as he is it is soft by two pixels then,
 * and nothing nearer than that. More of it looked like a fault. He is so many metres high with his wheel. */
const FINDS = { from: 0.36, to: 0.24, by: 5, tall: 4 }

/** Metres along the way one looks: to his near eye, and from where to where all is sharp. */
export interface Focus { to: number; near: number; far: number }
/** So much more to both sides, in metres: 0.08 of his wheel. */
const MORE = 0.16
/** His eyes, in the frame of his head (hero/seen.ts). */
const EYES = [[0.55, 0.004, 0.36], [0.55, 0.004, -0.36]] as const
/** So large the parts of him are, in metres: his head, his helmet, his ears, his chest, his paws and his soles; the tip of whatever sits on him; and how far he is all round where nobody has drawn him. And half of how broad his cheese is. */
const HIS = { head: 0.62, helmet: 0.64, ear: 0.44, chest: 0.5, paw: 0.16, sole: 0.2, tip: 0.1, all: 1.2 } as const, BROAD = 0.45
/** His helmet may leave him: farther than that from his head it is somebody else. And his cheese rolls off without him: farther off than that nobody looks at it. */
const LOST = 0.9, ALONE = 2.6

/** Balls round the parts of him as he is drawn in that sink, `hero`: at which of its corners he begins (land/stage.ts); and his cheese. */
export function partsOf(s: State, drawn: Sink, hero = 0): { balls: (readonly [middle: V3, r: number])[]; cheese: Frame | null; head?: Frame } {
  const from = hero * FLOATS, bones = framesOf(drawn, from), him = s.fall ? heart(s) : along(s, 2.85)
  const balls: (readonly [middle: V3, r: number])[] = bones ? [HIS.head, HIS.helmet, HIS.ear, HIS.ear, HIS.chest, HIS.paw, HIS.paw, HIS.sole, HIS.sole].map((r, i) => [bones[i]!.o, r] as const).filter((_, i) => i !== 1 || len(sub(bones[1]!.o, bones[0]!.o)) < LOST) : [[him, HIS.all]]
  if (!s.fall) balls.push([topOfAll(s), HIS.tip])
  return { balls, cheese: cheeseOf(drawn, from) ?? null, head: bones?.[0] }
}
/** What is sharp in that picture. Null: it is not about him. */
export function focusOf({ at, ahead }: Pick<View, 'at' | 'ahead'>, { on }: Eye, s: State, drawn: Sink, hero = 0): Focus | null {
  if (!on) return null
  const { balls, cheese, head } = partsOf(s, drawn, hero), him = s.fall ? heart(s) : along(s, 2.85), deep = (p: V3): number => dot(sub(p, at), ahead)
  if (cheese && (!s.fall || len(sub(cheese.o, him)) < ALONE)) balls.push(...rim(cheese))
  const to = head ? Math.min(...EYES.map(([x, y, z]) => deep(add(add(add(head.o, head.x, x), head.y, y), head.z, z)))) : deep(him)
  return { to, near: Math.max(0, Math.min(to, ...balls.map(([m, r]) => deep(m) - r)) - MORE), far: Math.max(to, ...balls.map(([m, r]) => deep(m) + r)) + MORE }
}
/** Points all round his cheese, on both sides. */
const rim = ({ o, x, y, z }: Frame): (readonly [V3, number])[] => Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; return [add(add(add(o, x, Math.cos(a)), y, Math.sin(a)), z, i % 2 ? BROAD : -BROAD), 0] as const })
/** What lies nearer than he is, is soft by so much less than what lies as far beyond him: of the grass right before the lens there had been a green smear over the lower quarter of the picture (two art directors, 2027-01-02). */
const NEARLY = 0.4
/** What the card is told of a picture `h` points high, `high` the tangent of half its angle: how wide the lens is open for each metre to what is sharp, metres from where on it is soft, the most it blurs, and up to where before him it is soft, 0 if it is not. `sharp`: metres to him. Where somebody has drawn him (`focus`) all of him is sharp, from his nose on; and
 * the wider it is open the sooner it is soft behind him. */
export function opened(h: number, high: number, sharp: number, soft: number | undefined, finds: boolean, focus: Focus | null): [open: number, far: number, most: number, near: number] {
  const small = finds && soft === undefined ? smooth((FINDS.from - FINDS.tall / (2 * sharp * high)) / (FINDS.from - FINDS.to)) : 0, open = OPEN * Math.min(1.7, Math.max(0.6, 0.52 / high)) * (soft ?? 0.3 + 0.7 * smooth((5.6 - sharp) / 2.6)), far = sharp * 1.15 + 0.4
  return [(Math.max(open / sharp, FINDS.by * small) * h) / 1080, focus ? Math.max(focus.far, far * (1 - smooth(((soft ?? 0) - 0.5) / 0.7))) : far, (MOST * h) / 1080, soft ? Math.min(sharp * 0.8, focus?.near ?? Infinity) : 0]
}
/** By how many points it blurs what is so far away on the alp: the same is in `SOFTLY` (film.ts). */
export const softly = ([open, far, most, near]: readonly [number, number, number, number], deep: number): number => Math.min(most, Math.max(0, (open * Math.max(deep - far, (near - deep) * NEARLY)) / deep))
export const LESS_BEFORE = NEARLY
