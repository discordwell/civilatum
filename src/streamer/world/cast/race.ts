import { at, box, clamp, gold, halfPi, ink, lathe, metal, piece, sides, smooth, tau, tyreBlack, white,
  type Frame, type Sink, type View } from './paint'
import { duck } from './duck'

export interface RacePose extends View {
  turn?: number
  steer?: number
  drive?: number
  win?: number
  lose?: number
  eject?: number
  look?: number
  part?: number
}

const roller = piece((s, f) => {
  lathe(s, at(f, [0, 0, 0], 0, halfPi), [[-0.44, 0.89], [-0.34, 1], [0.37, 1], [0.5, 0.88, white],
    [0.5, 0.637], [0.56, 0.56, metal]], tyreBlack, 14)
  lathe(s, at(f, [0, 0, 0], 0, halfPi), [[0.55, 0.4], [0.68, 0.314, gold]], ink, 8, 1, 'top')
  box(s, at(f, [-0.58, 0, 0.56]), [0.2, 0.087, 0.038], gold)
})

export function race(s: Sink, f: Frame, pose: RacePose, style: number, [x, z, r, seat]: number[],
  body: (s: Sink, f: Frame, p: RacePose) => void) {
  const { far, drive = 0, steer = 0, turn = 0, win = 0, lose = 0, eject = 0, look = 0, part = 0 } = pose
  const t = drive * tau, kick = Math.sin(t), wag = Math.sin(t * 2)
  const cheer = Math.sin(t * (style === 3 ? 3 : 2))
  const hop = win * (0.5 + 0.5 * cheer)
  const lean = steer * [0, 0.35, -0.25, 0.52, -0.55, 0.12][style]
  const cart = at(f, [0, r, 0], 0, lean * 0.26, hop * 0.08)
  const g = at(cart, [0, -r, 0])
  if (part !== 2) {
    for (const i of sides) for (const k of sides) {
      const shimmy = style === 3 && k > 0 && i > 0 ? Math.sin(3 * t) * 0.7 : 0
      const tire = at(f, [i * x, r, z * k], (i > 0 ? steer * 0.56 : 0) + shimmy, 0, -turn)
      if (far) lathe(s, at(tire, [0, 0, 0], 0, halfPi), [[-r * 0.5, r], [r * 0.5, r]], tyreBlack, 6)
      else roller(s, at(tire, [0, 0, 0], k < 0 ? Math.PI : 0), r)
    }
    body(s, g, pose)
  }
  if (part === 1) return
  const out = clamp(eject)
  const fly = Math.sin(out * Math.PI)
  const drop = smooth((out - 0.67) * 3)
  const bob = [0, 0.074, 0.052, 0.132, 0.032, 0.017][style] * kick
  // Foam ducks sink. The skater pulls his visor down. Shades refuses to watch the finish.
  const sulk = lose * (1 - out)
  const h = seat + bob + hop * (style === 2 ? 0.92 : 0.41) - (style === 1 ? 0.816 * sulk : 0)
  const mount = at(g, [-0.098 + out * 2.96, h * (1 - drop) + fly * 3.4 + drop * 1.87, 0],
    (style === 3 ? tau * out + Math.PI * sulk : 0), lean + (style === 4 ? tau * out + 0.61 * sulk : 0),
    -(style === 2 ? 5 : 3) * Math.PI * out + (0.06 * wag - lose * 0.23 + win * 0.21) * (1 - out))
  duck(s, mount, {
    style, far, look: look + (style === 3 ? 0.39 * kick : -steer * 0.67) + (style === 1 ? win * 0.89 : 0),
    bank: (style === 4 ? 0.19 : 0.08) * kick,
    nod: [0, 0.09, -0.13, 0.025, 0.19, -0.17][style] + win * 0.45 - sulk * (style === 5 ? 1.119 : 0.33),
    flap: clamp(0.067 + win * (0.73 + kick * 0.192) + fly * (0.63 + wag * 0.25) - lose * 0.061),
    quack: clamp(win + fly + (style === 4 ? 0.38 : 0)), sleep: lose,
  })
}
