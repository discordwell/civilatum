import { hex } from '../../deadwatch/ending/mesh'
import type { RGB } from '../types'

// Paint that is `flat` may say by the blue in it, where that is less than nothing, that it is something else: the paper on which somebody says or thinks something (isle/paper.ts), or a stroke of chalk on boards
// (places/flips/chalk). Both once began at 0: what anybody said out in the desert stood on a sheet of chalk, full of holes (an art director's pictures 17 and 19, 2026-12-31).

/** The blue of a stroke of chalk: far below that of any paper. */
export const CHALK = -2
/** Paper of whoever speaks or thinks, in this colour. */
export const spoken = (c: number): RGB => { const [r, g, b] = hex(c); return [r, g, -Math.max(b, 0.02)] }
/** What the painter asks of a corner's colour `C`, for the one and for the other. */
export const IS = { paper: `C.b<0.&&C.b>${(CHALK / 2).toFixed(1)}`, chalk: `C.b<=${(CHALK / 2).toFixed(1)}` } as const
