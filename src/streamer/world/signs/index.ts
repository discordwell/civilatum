// Everything that is written on the island.
//   write(sink, frame, text, { high })                      the marker hand on any surface; measure(text, high): the room it takes
//   sign(site, 'MAX 5 m', 'red', x, z, { yaw })             a board that fits its text, and stands and falls over as it should
//   site.put(board('HATS', 'wood', { post: 0 }), x, z, {})  the same as a Prop; board(...).loose is one to knock over
//   title(site, ['BIG', 'CHEESE'], 'cheese', { x, z, yaw })  letters taller than he is, to go through; letter(...) is one of them
export { barcode, board, sign } from './boards'
export type { Board, BoardKind, BoardLook } from './boards'
export { CHALK, INK, measure, RED, write } from './hand'
export type { Hand, Written } from './hand'
export { letter } from './stand'
export type { Material } from './stand'
export { TEXTS } from './texts'
export { title } from './title'
export type { Stood, TitleAt, TitleKind } from './title'
