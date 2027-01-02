// The land as the painter has it (draw/ground.ts): a point every two metres, and straight between them. What the formula says is somewhere else by up to eighty centimetres, and whatever has to lie on what one sees, or stand right before it, asks here:
// the lip of the old snow (places/rocks/snow.ts) had stood off its bed with a dark gap under it, and the cliff (places/alp/cliff.ts) has to hide all of what is behind it.

export type Ground = (x: number, z: number) => number
/** Metres from one point of it to the next, and to its edge (`MapDef.cell`, `half` of alp/map.ts). */
export const CELL = 2, HALF = 384
/** Where there is none it is far down. `node` is one of its points, by its numbers. */
export function drawn(ground: Ground): { node(i: number, j: number): number; land: Ground } {
  const had = new Map<number, number>(), node = (i: number, j: number): number => {
    const k = j * 1000 + i
    let y = had.get(k)
    if (y === undefined) { y = ground(i * CELL - HALF, j * CELL - HALF); had.set(k, (y = y === y ? y : -60)) }
    return y
  }
  return {
    node,
    land(x, z) {
      const gx = (x + HALF) / CELL, gz = (z + HALF) / CELL, i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, a = node(i, j), c = node(i + 1, j + 1)
      return v > u ? a + v * (node(i, j + 1) - a) + u * (c - node(i, j + 1)) : a + u * (node(i + 1, j) - a) + v * (c - node(i + 1, j))
    },
  }
}
