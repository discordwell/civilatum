// Flat-top hexes in odd-q offset coordinates: odd columns sit half a row lower.
// Corner i is at 60*i degrees with y pointing down, so edge i (corners i and i+1) faces 30 + 60*i degrees.

export const SQRT3 = Math.sqrt(3)

/** The neighbour across edge i: 0 lower right, 1 below, 2 lower left, 3 upper left, 4 above, 5 upper right. */
export function neighborCR(c: number, r: number, i: number): [number, number] {
  const odd = c & 1
  switch (i) {
    case 0: return [c + 1, odd ? r + 1 : r]
    case 1: return [c, r + 1]
    case 2: return [c - 1, odd ? r + 1 : r]
    case 3: return [c - 1, odd ? r : r - 1]
    case 4: return [c, r - 1]
    default: return [c + 1, odd ? r : r - 1]
  }
}

export function hexDistance(c1: number, r1: number, c2: number, r2: number): number {
  const z1 = r1 - (c1 - (c1 & 1)) / 2
  const z2 = r2 - (c2 - (c2 & 1)) / 2
  const dx = c1 - c2
  const dz = z1 - z2
  return Math.max(Math.abs(dx), Math.abs(dz), Math.abs(dx + dz))
}

const COS = [0, 1, 2, 3, 4, 5].map((i) => Math.cos((Math.PI / 3) * i))
const SIN = [0, 1, 2, 3, 4, 5].map((i) => Math.sin((Math.PI / 3) * i))

/** Add a hexagon of radius R centred on (x, y) to the current path. */
export function hexPath(ctx: CanvasRenderingContext2D, x: number, y: number, R: number): void {
  ctx.moveTo(x + R, y)
  for (let i = 1; i < 6; i++) ctx.lineTo(x + R * COS[i]!, y + R * SIN[i]!)
  ctx.closePath()
}

/** Corner i of a hexagon of radius R centred on (x, y). */
export function corner(x: number, y: number, R: number, i: number): [number, number] {
  const k = ((i % 6) + 6) % 6
  return [x + R * COS[k]!, y + R * SIN[k]!]
}
