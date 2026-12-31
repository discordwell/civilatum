// A mouse's face in one line, for whoever has a marker and a meadow (marker.ts). It begins at one corner of his grin; out of the other it goes up into an eye and round it, down to his nose, up into the other eye, out to his
// cheek, under his chin, and on the other side out into an ear and round and round in it, over his crown into the second ear, and home. Nowhere is there a corner in it.

type P = readonly [x: number, y: number]
const rad = (d: number): number => (d * Math.PI) / 180
/** From one direction to another round a middle, in degrees, and from one radius to another; the head has the radius 1, and up is up. */
const round = ([x, y]: P, [r, q]: readonly [number, number], from: number, to: number, late = 0, high = 1): P[] => Array.from({ length: 61 }, (_, i) => {
  const u = i / 60, a = rad(from + (to - from) * u), k = r + (q - r) * Math.max(0, (u - late) / (1 - late))
  return [x + k * Math.cos(a), (y + k * Math.sin(a)) * high]
})
const EYE = { x: 0.39, y: 0.29, r: 0.2 }, NOSE = { y: -0.07, r: 0.14 }, EAR: P = [1.0, 0.86], OUTER = 0.57, INNER = 0.3, HIGH = 0.92
const DRAWN: readonly P[] = ([
  ...round([0, 0.03], [0.58, 0.58], 206, 326), [0.57, -0.15], [0.61, 0.02],
  ...round([EYE.x, EYE.y], [EYE.r, EYE.r], 5, 460), [0.17, 0.2],
  ...round([0, NOSE.y], [NOSE.r, NOSE.r], 10, -550), [-0.17, 0.2],
  ...round([-EYE.x, EYE.y], [EYE.r, EYE.r], 0, 510), [-0.62, 0.16], [-0.8, 0], [-0.94, -0.18],
  ...round([0, 0], [1, 1], 200, 340, 0, HIGH), [1, -0.12], [1.14, 0.12], [1.33, 0.4], [1.5, 0.66],
  ...round(EAR, [OUTER, INNER], 0, 450, 0.45), [0.7, 1.12], [0.4, 1.01], [0, 0.95], [-0.36, 1.04], [-0.66, 1.25],
  ...round([-EAR[0], EAR[1]], [OUTER, INNER], 90, 540, 0.45), [-1.24, 0.58], [-1.12, 0.3], [-1.02, 0.06],
  ...round([0, 0], [1, 1], 184, 222, 0, HIGH),
] as readonly P[]).map(([x, y]) => [x * (1 + 0.2 * Math.min(0, y)), y])

/** On the map, a point each half metre: its middle, how large its head is, and which way its crown points, in degrees (0: east, 90: north). */
export function face(x: number, z: number, size: number, up: number): (readonly [x: number, z: number])[] {
  const a = rad(up - 90), all = DRAWN.map(([u, v]): P => [x + size * (u * Math.cos(a) - v * Math.sin(a)), z - size * (u * Math.sin(a) + v * Math.cos(a))])
  const even: P[] = [all[0]!]
  for (let i = 1, left = 0.5; i < all.length; i++) {
    let [px, pz] = all[i - 1]!
    const [qx, qz] = all[i]!
    for (let d = Math.hypot(qx - px, qz - pz); d >= left; d = Math.hypot(qx - px, qz - pz), left = 0.5) {
      px += ((qx - px) / d) * left
      pz += ((qz - pz) / d) * left
      even.push([px, pz])
    }
    left -= Math.hypot(qx - px, qz - pz)
  }
  // Drawn by a hand that is on its way already.
  return even.map((_, i) => {
    let [sx, sz, n] = [0, 0, 0]
    for (let k = -14; k <= 14; k++) { const p = even[Math.max(0, Math.min(even.length - 1, i + k))]!, w = Math.exp(-((k / 6.5) ** 2)); sx += p[0] * w; sz += p[1] * w; n += w }
    return [sx / n, sz / n] as const
  })
}
