// Everything that is written on the island.
//   write(sink, frame, text, { high })                      the marker hand on any surface; measure(text, high): the room it takes
//   tar(sink, frame, text, { high })                        the same words' patch of fresh tar, for white ones on a floor in the sun
//   sign(site, 'MAX 5 m', 'red', x, z, { yaw })             a board that fits its text, and stands and falls over as it should
//   site.put(board('HATS', 'wood', { post: 0 }), x, z, {})  the same as a Prop; board(...).loose is one to knock over
//   title(site, ['BIG', 'CHEESE'], 'cheese', { x, z, yaw })  letters taller than he is, to go through; letter(...) is one of them
//   In a game's `Over`: <Shouts s shot /> BOING and THUNK where they happen; <Bubbles s shot talk /> who says what; <Arrived s w shot /> the
//   name of a place; <Ink text high /> the marker hand in HTML. Each has its own file, for they need React.
export { board, sign } from './boards'
export { barcode } from './kinds'
export type { Board, BoardLook } from './boards'
export type { BoardKind } from './kinds'
export { CHALK, INK, measure, RED, tar, write } from './hand'
export type { Hand, Written } from './hand'
export { letter } from './stand'
export type { Material } from './stand'
export { TEXTS } from './texts'
export { title } from './title'
export type { Stood, TitleAt, TitleKind } from './title'
