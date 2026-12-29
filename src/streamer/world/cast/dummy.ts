import { at, atIn, block, box, gold, piece, halfPi, ink, lathe, line, puff, sides, tau, tri, white,
  type Frame, type Sink, type View } from './paint'

const target = piece((s, f) => {
  lathe(s, at(f, [0, 0, 0], 0, halfPi), [[0, 0.185], [0.051, 0.185]], white, 12)
  const point = (a: number) => atIn(f, [0.184 * Math.cos(a), 0.184 * Math.sin(a), 0.056])
  for (const i of [0, 1, 2, 6, 7, 8])
    tri(s, point(i * tau / 12), point((i + 1) * tau / 12), atIn(f, [0, 0, 0.056]), f.z, ink)
})
export function dummy(s: Sink, f: Frame, p: View & { slide?: number, spin?: number, bonk?: number } = {}) {
  const { slide = 0, bonk = 0, spin = 0, far } = p
  const g = at(f, [slide * 1.69, 0, 0], spin * tau)
  const head = at(g, [0.034, 2.196, 0], bonk * Math.PI, 0, -0.39 * bonk)
  puff(s, head, [0.353, 0.433, 0.368], gold, far ? 7 : 12, 1)
  if (far) {
    box(s, at(g, [0, 1.317, 0]), [0.238, 0.471, 0.359], gold)
    box(s, at(g, [0.238, 1.357, 0]), [0.023, 0.161, 0.161], ink)
  } else {
    block(s, at(g, [0, 1.36, 0]), [0.226, 0.368, 0.359], gold, 0.127, 1)
    lathe(s, g, [[1.681, 0.169], [1.904, 0.151]], ink, 8)
    lathe(s, g, [[0.756, 0.287], [1.182, 0.217]], ink, 9)
    block(s, at(g, [0, 0.871, 0]), [0.212, 0.131, 0.341], gold)
    target(s, at(g, [0.221, 1.395, 0], halfPi))
  }
  for (const k of sides) {
    if (far) {
      box(s, at(g, [0, 1.539, k * 0.892]), [0.124, 0.147, 0.641], gold)
      box(s, at(g, [0, 0.436, k * 0.193]), [0.123, 0.431, 0.138], gold)
      continue
    }
    target(s, at(head, [0, 0, k * 0.321], k < 0 ? Math.PI : 0))
    puff(s, at(head, [0.319, 0.006, k * 0.128]), [0.041, 0.084, 0.052], ink, 6)
    const arm = at(g, [0, 1.539, k * 0.308], 0, k * halfPi)
    line(s, arm, [0, 0, 0], [0, 1.181, 0], 0.103, ink)
    for (const a of [0.089, 0.672]) lathe(s, arm, [[a, 0.148], [a + 0.462, 0.123]], gold, 8, 1)
    block(s, at(arm, [0, 1.294, 0]), [0.084, 0.149, 0.119], gold)
    const leg = at(g, [0, 0, k * 0.196])
    lathe(s, leg, [[0.09, 0.117], [0.392, 0.139, ink], [0.487, 0.133], [0.806, 0.163]], gold, 8, 1)
    block(s, at(leg, [0.057, 0.082, 0]), [0.231, 0.082, 0.146], ink)
  }
}
