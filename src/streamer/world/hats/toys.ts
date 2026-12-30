import { along, atIn, box, clamp, hex, mix3, mul, smooth, tube, turned, WORLD, type V3 } from '../../deadwatch/ending/mesh'
import { at, blue, gold, green, honey, ink, lathe, line, metal, oak, orange, pink, puff, red, sides, tau,
  tri, violet, white } from '../../roll/props/kit'
import { cherry, hat, lemon, mint, navy, pos, star } from './millinery'

export const spinner = hat('propeller', 0.995, 0.56, s => {
  lathe(s, WORLD, [[0, 0.543, cherry], [0.048, 0.631], [0.149, 0.611]], red, 16)
  const pt = (i: number, y: number, r: number): V3 => [r * Math.sin(i * tau / 16), y, r * Math.cos(i * tau / 16)]
  for (let i = 0; i < 16; i++) {
    const c = [blue, gold, green, red][(i >> 1) % 4]
    for (const [y, r, h, d] of [[0.149, 0.599, 0.427, 0.471], [0.427, 0.471, 0.573, 0.104]]) {
      s.quad(pt(i, y, r), pt(i + 1, y, r), pt(i + 1, h, d), pt(i, h, d),
        pt(i + 0.5, y * 2, 1 - y), c, 0)
    }
  }
  lathe(s, WORLD, [[0.56, 0.114, gold], [0.615, 0.08], [0.848, 0.063, red], [0.89, 0.126],
    [0.995, 0.089]], navy, 9, 1)
}, (s, t, m) => {
  // At work it is so quick that one sees through it.
  const angle = 1.34 + (m.works ? t * 31 * Math.min(1, m.works * 2) : m.turn !== undefined ? m.turn * 3 : t * (m.speed ?? 0) * 3)
  for (let i = 0; i < 3; i++) {
    const arm = turned([0, 0.841, 0], angle + i * tau / 3)
    puff(s, at(arm, [0.486, 0, 0], 0, 0.32), [0.51, 0.044, 0.166], i === 0 ? gold : red, 9, 1, 4)
  }
})

export const wind = hat('windsock', 1.249, 0.73, s => {
  lathe(s, WORLD, [[0, 0.339, navy], [0.093, 0.369, orange], [0.16, 0.189],
    [0.219, 0.044], [1.194, 0.044]], metal, 10)
  puff(s, pos(0, 1.164, 0), [0.097, 0.085, 0.097], gold, 6)
  for (const k of sides) line(s, WORLD, [0, 0.991, 0], [-0.244, 0.96, k * 0.212], 0.019, ink, 4)
}, (s, t, { speed = 0, lean = 0, works = 0 }) => {
  const out = clamp(Math.abs(speed) / 7 + works)
  const points: V3[] = []
  for (let i = 0; i <= 5; i++) {
    const u = i / 5, wave = Math.sin(t * (5 + 4 * out) - u * 6)
    points.push([-0.244 - (0.84 + 0.64 * out) * u, 0.96 - (0.678 - 0.626 * out) * u ** 2 + 0.12 * u * wave,
      -lean * 0.55 * u + 0.055 * wave * u])
  }
  const sock = along(points, u => 0.232 - u * 0.122, WORLD.z)
  sock[0].x = WORLD.z
  sock[0].z = [0, -1, 0]
  sock.forEach((r, i) => { r.c = i % 2 ? white : hex(0xff430b) })
  tube(s, sock, { c: orange, segs: 10, caps: false })
})

const yellow = hex(0xffcc19)
export const duck = hat('duck', 1.138, 0.49, s => {
  lathe(s, WORLD, [[0, 0.251], [0.084, 0.262]], gold, 10)
  puff(s, pos(-0.162, 0.321, 0), [0.653, 0.321, 0.469], yellow, 10, 1)
  puff(s, turned([-0.672, 0.456, 0], 0, 0, -0.47), [0.286, 0.123, 0.231], yellow, 7, 1)
  const head = pos(0, 0.728, 0)
  puff(s, head, [0.416, 0.41, 0.399], yellow, 10, 1)
  for (const k of sides) {
    const eye = at(head, [0.281, 0.085, 0.272 * k], -0.73 * k)
    puff(s, eye, [0.052, 0.084, 0.067], ink, 8)
    puff(s, at(eye, [0.041, 0.029, 0.007]), [0.021, 0.026, 0.022], white, 5, 3, 2)
  }
}, (s, _t, { squeak = 0 }) => {
  const q = clamp(squeak)
  for (const k of sides) {
    const wing = turned([-0.261, 0.342 + q * 0.103, k * (0.389 + q * 0.092)], 0, k * q * 0.81, -q * 0.63)
    puff(s, wing, [0.342, 0.159, 0.119], gold, 7, 0, 3)
    const bill = turned([0.441, 0.626 + k * (0.042 + q * 0.075), 0], 0, 0, k * q * 0.417)
    puff(s, bill, [0.287, 0.074, 0.242], k > 0 ? orange : red, 7, 1, 3)
  }
})

// The round of the cheese does one round of the clock. Its missing wedge is at the bottom on a whole turn.
const house = turned([0, 0, 0], 0.938)
export const cuckoo = hat('cuckoo', 1.456, 1.12, s => {
  box(s, at(house, [0, 0.578, 0]), [0.462, 0.533, 0.306], honey)
  box(s, at(house, [0, 0.072, 0]), [0.509, 0.072, 0.338], oak)
  for (const k of sides) {
    const p = (x: number, y: number) => atIn(house, [x, y, 0.306 * k])
    tri(s, p(-0.46, 1.103), p(0.46, 1.103), p(0, 1.392), house.z, honey)
    box(s, at(house, [k * 0.271, 1.216, 0], 0, 0, -k * 0.571), [0.358, 0.051, 0.404], red)
  }
  box(s, at(house, [0, 1.406, 0]), [0.063, 0.05, 0.402], cherry)
  lathe(s, at(house, [0, 0.434, 0.306], 0, tau / 4),
    [[0, 0.311, oak], [0.054, 0.3, gold], [0.078, 0.248, white]], white, 12, 0, 'top')
  lathe(s, at(house, [0, 0.963, 0.307], 0, tau / 4), [[0, 0.219], [0.026, 0.187, ink]], oak, 10)
  box(s, at(house, [0, 0.751, 0.44]), [0.267, 0.036, 0.189], oak)
}, (s, t, { turn, thunk }) => {
  const phase = turn ?? t * 3.4
  const pop = smooth(thunk ?? 1 - 3 * Math.abs(Math.sin(phase / 2)))
  const axis = at(house, [0, 0.434, 0.399])
  for (const k of [1, -1]) {
    const hand = at(axis, [0, 0, 0], 0, 0, k === 1 ? phase : phase / 12 - 1.3)
    box(s, at(hand, [0, 0.074, 0]), [0.024, k === 1 ? 0.123 : 0.077, 0.012], navy)
  }
  const bird = at(house, [0, 0.971, -0.036 + 0.661 * pop], 0, -0.23 * pop)
  puff(s, bird, [0.162, 0.163, 0.225], yellow, 8)
  for (const k of sides) {
    puff(s, at(bird, [k * 0.093, 0.033, 0.155]), [0.036, 0.045, 0.043], ink, 6)
    puff(s, at(bird, [0, -0.045 + k * 0.036 * pop, 0.24], 0, -k * pop * 0.327),
      [0.088, 0.039, 0.114], orange, 6)
  }
})

const facets = [hex(0x526cde), mint, hex(0xff5fa0), violet, hex(0xb1faff), pink, blue, white]
export const disco = hat('disco', 1.237, 1, s => {
  lathe(s, WORLD, [[0, 0.302, navy], [0.084, 0.285, metal], [0.154, 0.174]], metal, 12)
  lathe(s, WORLD, [[1.139, 0.16], [1.237, 0.122]], navy, 9)
}, (s, t) => {
  const tile = (j: number, i: number): V3 => {
    const a = (j - 4) * 0.354, b = i * tau / 16 + t * 1.54
    return [0.535 * Math.sin(b) * Math.cos(a), 0.636 + 0.535 * Math.sin(a), 0.535 * Math.cos(b) * Math.cos(a)]
  }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 16; i++) {
    const mid = tile(j + 0.5, i + 0.5)
    const light = Math.sin(t * 5 + i * 14.9 + j * 5.11)
    const color = facets[(j * 3 + i * (j * 2 + 1)) % facets.length]
    const c = mix3(color, white, smooth((light - 0.78) * 4.5))
    s.quad(tile(j, i), tile(j, i + 1), tile(j + 1, i + 1), tile(j + 1, i),
      [mid[0], mid[1] - 0.636, mid[2]], c, 0)
  }
  for (let i = 0; i < 4; i++) {
    const f = turned([0, 0.636, 0], i * tau / 4 + 0.18, (i % 2 ? 0.465 : -0.473))
    const k = 0.118 + 0.088 * Math.sin(t * 5 + 2.3 * i)
    star(s, at(f, [0, 0, 0.556]), k)
  }
})

// The lid leans forward over the spring. It stays put when the little man dives back inside.
const chest = turned([0, 0, 0], 0.45)
export const jack = hat('jack', 1.47, 0.99, s => {
  box(s, at(chest, [0, 0.314, 0]), [0.48, 0.314, 0.44], blue)
  box(s, at(chest, [0, 0.063, 0]), [0.524, 0.063, 0.488], red)
  box(s, at(chest, [0, 0.596, 0]), [0.518, 0.05, 0.473], gold)
  box(s, at(chest, [0, 0.639, 0]), [0.436, 0.018, 0.388], navy)
  box(s, at(chest, [0, 1.032, -0.209], 0, 0.47), [0.499, 0.452, 0.055], cherry)
  box(s, at(chest, [0, 1.429, 0]), [0.498, 0.041, 0.068], gold)
  star(s, at(chest, [0, 0.336, 0.442]), 0.211, lemon, 5)
  for (const k of sides) star(s, at(chest, [0.483 * k, 0.334, 0], k * tau / 4), 0.211, lemon, 5)
}, (s, t, { works }) => {
  // On top of all he waits in there for the landing, and then he is out as far as his spring lets him, with both arms up.
  const a = works === undefined ? (t + 0.26) % 2.6 : 0.9
  const up = works ?? smooth(a / 0.204) * smooth((1.87 - a) / 0.629)
  const far = works ? works * (0.72 + 0.24 * Math.sin(t * 21) * works) : 0
  const y = 0.253 + up * (0.8 + 0.063 * Math.sin(16 * a)) + far
  // Clear the lip before leaning forward so his nose never sticks through the side.
  const lean = 0.058 + smooth((y - 0.669) / 0.35) * 0.216
  const sway = works ? 0.5 * works * Math.sin(t * 9) : 0
  const g = at(chest, [0.07 * Math.sin(t * 9) + sway * 0.8, y, lean], 0.519, 0, 0.2 * Math.cos(t * 14) - sway * 0.5), big = 1 + (works ?? 0) * 0.8
  const f = { o: g.o, x: mul(g.x, big), y: mul(g.y, big), z: mul(g.z, big) }
  if (y > 0.79) {
    const coil: V3[] = [], turns = 16 + far * 9, n = works ? 40 : 14
    for (let i = 0; i <= n; i++) {
      const u = i / n, wide = works ? 1 + 0.5 * works : 1
      const p = atIn(chest, [0.147 * wide * Math.sin(turns * u), 0.585, 0.094 + 0.128 * wide * Math.cos(turns * u)])
      coil.push(mix3(p, f.o, u * (works ? 0.94 : 0.81)))
    }
    tube(s, along(coil, () => works ? 0.05 : 0.037, chest.y), { c: works ? gold : metal, segs: works ? 5 : 4, caps: false })
  }
  if (works && works > 0.15) for (const k of sides) {
    // Two arms and a glove on each.
    const hand: V3 = [k * (0.5 + 0.08 * Math.sin(t * 23 + k)), 0.24 + 0.3 * works + 0.06 * Math.sin(t * 27), 0.02]
    line(s, f, [k * 0.2, -0.14, 0], hand, 0.055, red, 6)
    puff(s, at(f, hand), [0.1, 0.11, 0.09], white, 8)
  }
  puff(s, f, [0.258, 0.242, 0.222], white, 8)
  puff(s, at(f, [0, -0.004, 0.219]), [0.094, 0.095, 0.1], red, 7, 1)
  const smile = at(f, [0, -0.112, 0.197])
  puff(s, smile, [0.077, 0.044, 0.025], ink, 6)
  for (const k of sides) {
    puff(s, at(f, [k * 0.11, 0.068, 0.195]), [0.029, 0.049, 0.025], ink, 5)
    puff(s, at(f, [k * 0.236, 0.089, 0.005]), [0.104, 0.107, 0.101], pink, 6)
  }
  const crank = at(chest, [-0.62, 0.306, 0], 0, t * 4)
  box(s, crank, [0.143, 0.034, 0.036], metal)
  box(s, at(crank, [0, 0.088, 0]), [0.04, 0.117, 0.039], metal)
  box(s, at(crank, [-0.092, 0.182, 0]), [0.109, 0.059, 0.051], red)
})
