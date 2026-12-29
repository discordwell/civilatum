import { clamp, mix } from '../../land/noise'
import { rounded } from '../../land/roads'
import type { Paint, Road, V3 } from '../../types'

// The road of Cone Rally: units/world/sheets/rally.md, part 3. `s` is metres along it from the gate, the way cup 1 is driven.
// It is laid in three pieces, because it crosses itself where the bridge is missing.

const LINE = rounded([[211, 22, 27], [252, 25, 22], [238, 196, 24], [295, 195, 24], [295, 80, 19], [199, 133, 15], [219, 166, 17], [195, 200, 25], [131, 180, 27]])
/** Where the first corner begins. */
const FIRST = 67
export const LONG = 726

const HEIGHT = [[0, 6], [40, 6.5], [67, 8], [100, 11], [136, 14.4], [176, 11], [204, 10], [230, 5.6], [257, 5.2], [342, 5.8], [401, 6.2], [440, 4.6], [465, 3.2],
  [502, 3.6], [540, 4.6], [570, 5.4], [620, 6.2], [665, 6], [LONG, 6]] as const
const BANK = [[0, 0], [60, 0], [74, 6], [128, 6], [142, 0], [560, 0], [578, 12], [658, 12], [676, 0], [LONG, 0]] as const
const WIDE = [[0, 14], [130, 14], [136, 12], [176, 7], [186, 8], [204, 16], [230, 16], [240, 13], [396, 13], [406, 11], [452, 11], [458, 9], [474, 9], [480, 11],
  [535, 11], [545, 14], [LONG, 14]] as const

const at = (table: readonly (readonly [number, number])[], s: number): number => {
  const q = ((s % LONG) + LONG) % LONG
  const i = Math.max(1, table.findIndex(([x]) => x >= q))
  const [[a, p], [b, r]] = [table[i - 1], table[i]]
  return mix(p, r, clamp((q - a) / (b - a || 1)))
}

const piece = (id: string, from: number, to: number): Road => {
  const all = LINE.map((p) => ({ ...p, s: p.s + FIRST }))
  const on = [...all, ...all.map((p) => ({ ...p, s: p.s + LONG }))].filter((p) => p.s >= from && p.s <= to)
  return { id, wide: 13, paint, wides: on.map((p) => at(WIDE, p.s)), banks: on.map((p) => at(BANK, p.s)), points: on.map((p): V3 => [p.x, at(HEIGHT, p.s), p.z]) }
}
const paint: Paint = { floor: 'road', tint: [0.36, 0.38, 0.5] }

export const TRACK: readonly Road[] = [piece('rally.out', 204, 401), piece('rally.under', 398, 543), piece('rally.home', 540, LONG + 186)]
