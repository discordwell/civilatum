import { along, at, atIn, gold, hex, ink, line, orange, pink, puff, sides, tube, white,
  type Frame, type Sink, type View } from './paint'

const candy = hex(0xff2980)
interface Plastic extends View { turn?: number, nod?: number, wobble?: number }
export function flamingo(s: Sink, f: Frame, p: Plastic = {}) {
  const { turn = 0, nod = 0, wobble = 0, far } = p
  for (const k of sides) line(s, f, [0.17 * k - 0.18, 0, 0.09 * k], [-0.19 + 0.11 * k, 1.15, 0.09 * k],
    0.044, ink, 4)
  const body = at(f, [-0.21, 1.204, 0], 0, wobble, -0.083)
  puff(s, body, [0.93, 0.476, 0.491], candy, far ? 7 : 12, 1)
  if (!far) for (const k of sides)
    puff(s, at(body, [-0.112, 0.031, k * 0.368], 0, 0, -0.211), [0.61, 0.262, 0.153], pink, 9, 1)
  const neck = at(body, [0.457, 0, 0], turn)
  const path = [[0, 0, 0], [0.422, 0.294, 0], [0.464, 0.464, 0], [0.186, 0.906, 0],
    [0.207, 1.221, 0], [0.517, 1.352, 0]].map(([x, y, z]) => atIn(neck, [x, y, z]))
  tube(s, along(path, u => 0.227 - u * 0.093, neck.z), { c: candy, segs: far ? 4 : 9, caps: false, stuff: 1 })
  const head = at(neck, [0.609, 1.362, 0], 0, 0, nod)
  puff(s, head, [0.39, 0.361, 0.345], pink, far ? 6 : 11, 1)
  const beak = along([[0.164, -0.046], [0.523, -0.132], [0.58, -0.479]].map(([x, y]) =>
    atIn(head, [x, y, 0])), u => 0.196 - u * u * 0.176, head.z)
  beak[1].c = ink
  tube(s, beak, { c: orange, segs: far ? 4 : 9, caps: false })
  for (const k of sides) {
    const eye = at(head, [0.138, 0.071, k * 0.288], -k * 1.141)
    if (!far) puff(s, eye, [0.074, 0.132, 0.124], gold, 8)
    puff(s, at(eye, [0.053, 0.014, 0]), [0.055, 0.091, 0.079], ink, far ? 4 : 7)
    if (!far) puff(s, at(eye, [0.092, 0.048, 0]), [0.024, 0.033, 0.033], white, 5, 3)
  }
  return { crown: at(head, [0, 0.34, 0]) }
}
export function flock(s: Sink, f: Frame, p: Plastic = {}) {
  return [-2, -1, 0, 1, 2].map(i => flamingo(s, at(f, [0, 0, i * 1.794]), p))
}
