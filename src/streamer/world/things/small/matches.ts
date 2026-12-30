import { hex, Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, drawnAlong, moved, paint, ring, rounded, smoothLine, turnedOn, worn } from './form'
import { small } from './made'

const matchWood = worn(hex(0xc48d51), { under: hex(0xe6ba78), dirt: hex(0x5b3d2c), dirty: 0.6, rubbed: 0.65, size: 0.08 })
const matchRed = worn(hex(0x8e352b), { under: hex(0xc85b40), dirt: hex(0x40211e), dirty: 0.8, size: 0.035 })
const char = worn(hex(0x262725), { under: hex(0x62544a), dirt: hex(0x171817), dirty: 0.9, size: 0.025 })
const ash = worn(hex(0x8d8a7e), { under: hex(0xc2bca8), dirt: hex(0x4d4942), dirty: 0.7, size: 0.02 })

function head(s: Sink, far: boolean, x: number, burnt: boolean): void {
  const n = about(far, 15, 6), c = burnt ? char : matchRed
  const line: V3[] = [[x - 0.034, 0.047, 0], [x - 0.014, 0.05, 0], [x + 0.014, 0.051, 0], [x + 0.035, 0.045, 0]]
  const form = drawnAlong(line, ring(0.047, n), { open: false, size: (u) => [0.8 + 0.25 * Math.sin(u * Math.PI), 0.8 + 0.25 * Math.sin(u * Math.PI)] })
  paint(s, form, c, { stuff: STUFF.matt, soft: 52 })
  if (!far) {
    const flecks = turnedOn([[0, 0.009], [0.006, 0.007], [0.012, 0]], 6)
    for (let i = 0; i < 5; i++) {
      const a = i * 1.7
      paint(s, moved(flecks, (p) => [p[0] + x + Math.cos(a) * 0.02, p[1] + 0.09, p[2] + Math.sin(a) * 0.02]), burnt ? ash : char, { stuff: STUFF.matt })
    }
  }
}

function drawMatch(s: Sink, far: boolean, burnt: boolean): void {
  const n = about(far, 18, 7), end = burnt ? 0.39 : 0.67
  const line = burnt
    ? [[0, 0.018, 0], [0.22, 0.019, 0], [0.39, 0.023, 0], [0.52, 0.042, 0], [0.62, 0.045, 0]] as const
    : [[0, 0.019, 0], [0.2, 0.019, 0], [0.43, 0.019, 0], [0.67, 0.02, 0]] as const
  const stick = drawnAlong(smoothLine(line, far ? 8 : n), rounded(0.019, 0.019, 0.004, far ? 1 : 2), { open: false })
  paint(s, stick, burnt ? char : matchWood, { stuff: burnt ? STUFF.matt : STUFF.wood, soft: 45 })
  if (burnt) {
    const clean = drawnAlong([[0, 0.019, 0], [0.31, 0.02, 0]], rounded(0.019, 0.019, 0.004, 2), { open: false })
    paint(s, clean, matchWood, { stuff: STUFF.wood, soft: 45 })
    const ashEdge = drawnAlong([[0.29, 0.021, -0.018], [0.34, 0.028, 0.018]], ring(0.004, 4), { open: true })
    paint(s, ashEdge, ash, { stuff: STUFF.matt })
    head(s, far, 0.57, true)
  } else {
    head(s, far, 0.69, false)
    if (!far) {
      // Splinters at the sawn end catch a little light.
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * 0.006
        paint(s, drawnAlong([[0.005, 0.02, z], [-0.022, 0.027 + Math.abs(z) * 0.5, z * 1.5]], ring(0.0018, 3), { open: true }), matchWood, { stuff: STUFF.wood })
      }
    }
  }
}

export const match = small('match', [0.75, 0.095, 0.095], (s, far) => drawMatch(s, far, false), { floor: 'wood' })
export const burntMatch = small('burntMatch', [0.75, 0.12, 0.12], (s, far) => drawMatch(s, far, true), { floor: 'wood' })
