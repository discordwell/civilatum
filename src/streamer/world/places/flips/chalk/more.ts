import { arms, CORNERS, hill, soft, type Thing } from './course'
import type { Pen } from './hand'
import type { Doing } from './him'

// The other things on the boards (course.ts says how they are measured).

/** Pressed flat, and slowly itself again: `much` 1 to 0. */
function pressed(d: Doing, much: number): void { d.high = 1 - much * 0.72; d.wide = 1 + much * 0.7; if (much > 0.2) d.eye = 'gone' }

// ---- a cat, asleep. Over its back on tiptoe; and when it has got away with it one eye opens.
const cat: Thing = {
  id: 'cat', half: 4.6,
  draw(p, x, dir, t) {
    const past = x * dir > 2.4 && Math.abs(x) < 9, breath = 0.05 * Math.sin(t * 0.5)
    p.line([-3.1, 0, -3.2, 0.7, -2.4, 1.16 + breath, -1, 1.28 + breath, 0.6, 1.2 + breath, 1.5, 0.96], 2)
    p.line([-3.1, 0, -3.7, 0.1, -3.9, 0.44, -3.5, 0.66 + 0.1 * Math.sin(t * 0.9), -3.2, 0.5], 1.9)
    // Its head lies on its paws.
    p.line([1.5, 0.96, 1.36, 0.4, 1.7, 0.04, 2.7, 0, 3.24, 0.4, 3.14, 1, 2.9, 1.18], 2)
    p.line([1.5, 0.96, 1.52, 1.56, 1.98, 1.22, 2.5, 1.22, 2.9, 1.6, 3.06, 1.02], 2, 1, CORNERS)
    if (past) { p.bow(2.72, 0.76, 0.17, 0, 6.4, 1.3); p.line([2.72, 0.88, 2.72, 0.64], 1.6, 1, CORNERS); p.line([2.6, 1.02, 2.92, 0.98], 1.4) }
    else p.bow(2.74, 0.78, 0.17, 3.4, 6, 1.5)
    p.bow(2.02, 0.78, 0.17, 3.4, 6, 1.5)
    p.line([2.28, 0.56, 2.46, 0.56, 2.37, 0.46, 2.28, 0.56], 1.4, 1, CORNERS)
    p.line([2.14, 0.36, 2.26, 0.3, 2.37, 0.42, 2.48, 0.3, 2.6, 0.36], 1.2)
    for (const k of [-1, 1]) for (const i of [0, 1]) p.line([2.37 + k * 0.5, 0.44 - i * 0.12, 2.37 + k * 1.02, 0.5 - i * 0.2], 0.7, 0.7, CORNERS)
    for (const i of [0, 1, 2]) p.line([-2.2 + i * 0.6, 1.2 + breath, -2.1 + i * 0.6, 0.8], 1, 0.6)
    if (!past) for (const i of [0, 1, 2]) {
      const k = 0.16 + i * 0.07, [a, b] = [3.3 + i * 0.4, 1.7 + i * 0.52 + 0.06 * Math.sin(t * 0.5 + i)]
      p.line([a - k, b + k, a + k, b + k, a - k, b - k, a + k, b - k], 1.2, 0.8, CORNERS)
    }
  },
  rides(d, on, dir) {
    const x = on * dir, back = 1.32 * soft(x, -3.6, -2.4) * (1 - soft(x, 1.1, 3.6)) + 0.32 * hill(x, 1.4, 3.3)
    d.up = back
    if (back < 0.1) return
    d.legs = 'tiptoe'; d.eye = 'narrow'; d.mouth = 'flat'; d.ears = -0.4; d.tail = 0.8; d.nod = 0.16; d.bend = 0.1 * Math.sin(on * 5)
    // Sh.
    arms(d, [0.2, 1.1], [0.5, 0.5], 1.1)
  },
}

// ---- a trampoline. The wall is not as high as it had thought.
const canvas: Thing = {
  id: 'canvas', half: 4.4,
  draw(p, x) {
    const on = x > -2.6 && x < -0.4 ? Math.sin(((x + 2.6) / 2.2) * Math.PI) : 0, sag = 0.12 + 0.6 * on
    p.line([-3, 0.9, -2.3, 0.9 - sag * 0.8, -1.5, 0.9 - sag, -0.7, 0.9 - sag * 0.8, 0, 0.9], 2.4)
    for (const [a, b] of [[-3, -3.3], [-3, -2.6], [0, 0.3], [0, -0.4]] as const) p.line([a, 0.9, b, 0], 1.6, 1, CORNERS)
    // Where it always hits its head.
    for (const i of [-2, -1, 0, 1, 2]) p.line([1 + i * 0.3, 5.1 - Math.abs(i) * 0.1, 1 + i * 0.52, 4.72 + Math.abs(i) * 0.12], 1.2, 0.7, CORNERS)
  },
  rides(d, on, dir) {
    const x = on * dir
    // Onto it, off it to the very top, and down on the other side; whoever comes from there has it the other way about.
    const [a, b, c, e] = dir > 0 ? [-3.7, -2.6, -0.4, 3] : [-0.9, -0.4, 1.8, 4.2], hops = hill(on, a, b), flies = dir > 0 ? hill(on, c, e) : hill(on, c, e)
    d.up = 0.8 * soft(on, a, b) * (1 - soft(on, c, c + 0.2)) + hops * 0.5 + flies * 3.6
    if (on > b && on < c) { const sinks = Math.sin(((on - b) / (c - b)) * Math.PI); d.up -= sinks * 0.66; d.crouch = sinks }
    if (flies > 0 && x > -99) { d.legs = 'hangs'; d.eye = flies > 0.72 ? 'gone' : 'wide'; d.mouth = flies > 0.72 ? 'grit' : 'open'; d.ears = on < (c + e) / 2 ? -1 : 1; arms(d, [2.2, 0.3], [0.9, 0.3], 1.3) }
    const lands = hill(on, e - 0.2, e + 1.4)
    if (lands > 0) pressed(d, lands * 0.7)
  },
}

// ---- a wall of bricks. Straight through it, and what is left is a hole that looks like it.
const bricks: Thing = {
  id: 'bricks', half: 3.4, once: true,
  draw(p, x, dir, t, done) {
    const broken = done || (x * dir > -0.5 && Math.abs(x) < 9)
    if (broken) { p.wipe(0, 1, 1.12); p.wipe(0.06 * dir, 2.6, 0.62); p.wipe(0.1 * dir, 3.5, 0.72); p.wipe(-0.4 * dir, 4, 0.5) }
    for (let i = 0; i <= 7; i++) p.line([-1.5, i * 0.66, -0.7, i * 0.66, -0.3, i * 0.66 + 0.01, 0.1, i * 0.66, 0.5, i * 0.66, 0.9, i * 0.66, 1.5, i * 0.66], 1.4, 0.9, CORNERS)
    for (let i = 0; i < 7; i++) for (let k = 0; k < 4 + (i % 2 ? 0 : -1); k++) { const at = -1.5 + (i % 2 ? 0 : 0.5) + k; p.line([at, i * 0.66, at, i * 0.66 + 0.33, at, i * 0.66 + 0.66], 1.4, 0.9, CORNERS) }
    if (!broken) return
    p.wiped -= 12
    // The edge of the hole, as soon as it is out of it; and what flies.
    if (done || Math.abs(x) > 1.3) {
    p.bow(0, 1, 1.12, -1.2, 4.3, 1.8)
    p.line([-0.5, 2.1, -0.64, 2.5, -0.5, 2.9, -0.66, 3.4, -0.9, 3.9, -0.6, 4.4, -0.2, 4.36, 0, 4.2, 0.5, 4.14, 0.74, 3.7, 1.02, 3.4, 0.66, 3.1, 0.6, 2.5, 0.52, 2.1].map((v, i) => (i % 2 ? v : v * dir)), 1.8)
    }
    const flies = Math.abs(x) < 4 ? Math.abs(x + 0.5 * dir) : 0
    for (let i = 0; i < 6 && flies; i++) {
      const [a, b] = [dir * (0.7 + flies * (0.6 + 0.22 * i)), 3.8 - i * 0.55 + flies * (1.1 - i * 0.1) - flies * flies * 0.45]
      if (b > 0.1) { p.push(a, b, flies * 2 + i + t * 0.1); p.line([-0.34, -0.16, 0.34, -0.16, 0.34, 0.16, -0.34, 0.16, -0.34, -0.16], 1.3, 1, CORNERS); p.pop() }
    }
  },
  rides(d, on) {
    if (on < 0) { d.bend = 0.5 * soft(on, -2.6, -0.8); d.eye = on > -2 ? 'shut' : 'narrow'; d.mouth = 'grit'; arms(d, [-0.2, 0.3], [0.1, 0.2], 1.3); return }
    d.eye = on < 2 ? 'gone' : 'open'
    d.nod = 0.3 * Math.sin(on * 5) * (1 - soft(on, 1, 3))
  },
}

// ---- a pipe that gets thin. In as large as life, out as small as a pea, and with a plop it is itself again.
const pipe: Thing = {
  id: 'pipe', half: 4.6,
  draw(p, x) {
    const much = x > -2.6 && x < 1.9 ? 0.4 * Math.exp(-((x + 0.4) ** 2)) : 0
    p.line([-2.9, 4.7, -2, 4.66 + much, -1, 4.2 + much, 0, 2.7 + much, 1, 1.66, 2, 1.44], 2)
    p.line([-2.9, 0.06, -1, 0.1, 0.6, 0.06, 2, 0.08], 1.8)
    p.bow(-2.9, 2.4, 0.56, 0, 6.4, 2, 1, 2.34)
    p.bow(-2.9, 2.4, 0.38, 0.4, 6, 1, 0.5, 2.06)
    p.bow(2, 0.76, 0.2, 0, 6.4, 1.8, 1, 0.68)
    p.line([-1.6, 4.5, -1.44, 2.4, -1.6, 0.1], 1.1, 0.6)
    p.line([0.3, 2.4, 0.44, 1.2, 0.3, 0.1], 1.1, 0.6)
    if (Math.abs(x) < 2.4) for (const k of [-1, 0, 1]) p.line([-0.2 + k * 0.5, 3.4 + much, -0.2 + k * 0.72, 3.9 + much], 1, 0.7, CORNERS)
  },
  rides(d, on, dir) {
    const small = 0.27, x = on * dir
    if (x > -2.7 && x < 2.1) return void (d.only = 'none')
    if (dir > 0 && x > 0) {
      const grows = soft(x, 3.2, 3.8)
      d.wide = d.high = small + (1 - small) * grows + 0.25 * hill(x, 3.4, 4.3)
      d.eye = grows < 1 ? 'wide' : 'open'; d.mouth = grows < 1 ? 'flat' : 'smile'; d.legs = 'blurs'
    } else if (dir < 0 && x > 0) {
      // In at the thin end: it draws in its belly.
      const thin = soft(-x, -4, -2.3)
      d.high = 1 - thin * 0.72; d.wide = 1 + thin * 0.2; d.eye = 'shut'; d.mouth = 'grit'; arms(d, [0.1, 0], [0.1, 0], 1 + thin)
    } else if (dir < 0) { const fat = 1 - soft(-x, 3.2, 4.4); d.wide = 1 + 0.35 * fat; d.high = 1 + 0.12 * fat; d.eye = 'wide' }
  },
}

// ---- washing on a line: out of it comes a ghost.
const washing: Thing = {
  id: 'washing', half: 4.6, once: true,
  draw(p, x, dir, t, done) {
    const gone = done || x * dir > -0.2, w = 0.1 * Math.sin(t * 0.6)
    for (const k of [-1, 1]) { p.line([k * 3, 0, k * 2.96, 2.4, k * 3, 4.9], 1.9); p.line([k * 2.5, 4.8, k * 3.5, 4.86], 1.6, 1, CORNERS) }
    p.line([-3, 4.8, -1.4, 4.44, 0, 4.36 + (gone ? 0.14 : 0), 1.4, 4.44, 3, 4.8], 1.1)
    // Socks, one of them with a hole; and between them a sheet.
    for (const [a, n] of [[-2.2, 0], [2, 1]] as const) {
      p.push(a, 4.5, w * (n ? 1 : -1))
      p.line([-0.18, 0, -0.16, -0.8, -0.3, -1.1, -0.02, -1.24, 0.5, -1.16, 0.46, -0.86, 0.2, -0.72, 0.2, 0, -0.18, 0], 1.6)
      p.line([-0.18, -0.2, 0.2, -0.22], 1.2)
      if (n) p.bow(0.28, -1, 0.1, 0, 6.3, 1)
      p.pop()
    }
    if (gone) return void p.line([-0.9, 4.42, -0.86, 4.7], 1.8, 1, CORNERS)
    p.line([-1.1, 4.4, -1.14 + w, 2.6, -1.06 + w * 2, 0.9, -0.6, 1.06, -0.2 + w, 0.86, 0.3, 1.06, 0.7 + w, 0.88, 1.12 + w * 2, 1, 1.1 + w, 2.6, 1.06, 4.4], 1.9)
    p.line([-0.4, 3.9, -0.46 + w, 1.4], 1, 0.5)
    p.line([0.4, 3.9, 0.46 + w, 1.4], 1, 0.5)
  },
  rides(d, on) {
    if (on < -0.2) { d.eye = on > -1.6 ? 'shut' : 'open'; return }
    d.sheet = 1 - soft(on, 3.7, 4.6)
    if (d.sheet > 0) { d.legs = 'blurs'; return }
    d.sheet = 0
  },
}

// ---- a piano on a rope. It comes out from under it with other teeth.
const piano: Thing = {
  id: 'piano', half: 4.4, once: true,
  draw(p, x, dir, t, done) {
    const on = x * dir, near = Math.abs(x) < 9, falls = done ? 1 : near ? soft(on, -1.7, -0.5) ** 2 : 0, y = 3.3 * (1 - falls)
    if (falls < 1) { p.line([0, 5.2, 0, y + 1.86], 1.2, 0.9, CORNERS); p.line([-1.1, y + 1.5, 0, y + 1.9, 1.1, y + 1.5], 1.1, 0.9, CORNERS) }
    else for (const k of [-1, 0, 1]) p.line([0, 5.2, 0.03, 4.7, k * 0.12, 4.45, k * 0.3, 4.3], 1.2, 0.9)
    p.push(0, y, falls === 1 ? -0.13 : 0.05 * Math.sin(t * 0.5))
    p.line([-1.3, 0, 1.3, 0, 1.3, 1.6, 0.3, 1.6, -1.3, 1.6, -1.3, 0], 2, 1, CORNERS)
    p.line([-1.3, 0.78, 1.42, 0.78, 1.42, 0.52, -1.3, 0.52], 1.6, 1, CORNERS)
    for (let i = 0; i < 9; i++) p.line([-1.1 + i * 0.28, 0.76, -1.1 + i * 0.28, 0.54], i % 3 ? 2 : 1, 1, CORNERS)
    p.pop()
    if (falls < 1) return
    p.line([-1.7, 0.02, -1.4, 0.3, -1.5, 0.5], 1.2, 0.8); p.line([1.7, 0.02, 1.5, 0.36, 1.66, 0.56], 1.2, 0.8)
    if (near && !done) for (let i = 0; i < 4; i++) {
      const [a, b] = [-1.6 + i * 1.1, 2 + 0.5 * Math.max(0, on + 0.5) + 0.3 * (i % 2)]
      p.dot(a, b, 0.13); p.line([a + 0.12, b, a + 0.12, b + 0.6, a + 0.36, b + 0.44], 1.2, 1, CORNERS)
    }
  },
  rides(d, on) {
    if (on < -0.6) { d.eye = 'shut'; d.nod = -0.15; arms(d, [-0.6, 1.2], [-0.4, 1], 1); return }
    if (on < 1) return void (d.only = 'none')
    d.mouth = 'keys'
    pressed(d, 1 - soft(on, 1.6, 3.2))
    d.eye = on < 2.4 ? 'gone' : 'open'
  },
}

// ---- four ducks in a row, and a ramp: it flies over three of them. From the other side there is no ramp, only ducks.
const DUCK = [-0.44, 0.36, -0.36, 0.04, 0, 0, 0.3, 0.08, 0.32, 0.34, 0.2, 0.42], AT = [-0.7, 0.3, 1.3, 2.3] as const
const ramp: Thing = {
  id: 'ramp', half: 5,
  draw(p, x, dir, t, done) {
    p.line([-4.2, 0, -3.2, 0.2, -2.3, 0.66, -1.8, 1.2, -1.8, 0], 2.1)
    p.line([-2.4, 0, -2.4, 0.6], 1.2, 0.7, CORNERS); p.line([-2.4, 0.04, -1.84, 1.04], 1.1, 0.7, CORNERS)
    AT.forEach((a, i) => {
      // Whoever has had it on his head is flat, and minds.
      const flat = dir > 0 ? (i === 3 && (done || x > 1.9) ? 0.45 : 1) : done || x < a ? 0.5 : 1, looks = Math.abs(x) < 6 ? (x > a ? 1 : -1) : -1
      p.push(a, 0, 0, looks, flat)
      p.line(DUCK, 1.8)
      p.line([-0.44, 0.36, -0.2, 0.32, 0, 0.46], 1.6)
      p.bow(0.12, 0.74, 0.26, 0, 6.4, 1.7)
      p.line([0.36, 0.84, 0.7, 0.74, 0.36, 0.64], 1.5, 1, CORNERS)
      if (flat < 1) p.line([0.08, 0.9, 0.26, 0.8], 1.5, 1, CORNERS)
      else p.dot(0.18, 0.8, 0.06)
      p.pop()
      if (flat < 1 && Math.abs(x) < 6) p.line([a - 0.1, 0.72 + 0.1 * (t % 2), a - 0.2, 1.04, a + 0.1, 0.8, a + 0.12, 1.1], 1, 0.8, CORNERS)
    })
  },
  rides(d, on, dir) {
    if (dir > 0) {
      if (on < -4.2) return
      if (on < -1.8) { const u = (on + 4.2) / 2.4; d.up = 1.2 * u * u; d.tilt = 0.62 * u * u; d.crouch = 0.8 * hill(on, -4, -1.8); d.eye = 'narrow'; return }
      const u = (on + 1.8) / 4.1
      if (u < 1) { d.up = 1.2 + 3.2 * u - 3.95 * u * u; d.tilt = 0.6 - 1.1 * u; d.legs = 'hangs'; d.ears = 1; d.tail = 1; d.mouth = 'open'; arms(d, [2.5, 0.2], [0.6, 0.2], 1.5); return }
      const down = soft(on, 2.3, 3)
      d.up = 0.45 * (1 - down); d.off = 0.3 * hill(on, 2.3, 3.4)
      pressed(d, 0.5 * hill(on, 2.8, 4.4)); d.eye = 'open'
      return
    }
    const x = -on
    for (const a of AT) { const h = hill(-x, -a - 0.6, -a + 0.4); if (h > 0) { d.up = 0.45 + h * 0.5; d.mouth = 'grit'; d.eye = 'wide'; d.crouch = 1 - h; return } }
    if (x < -1.8 && x > -4.2) { const u = (x + 4.2) / 2.4; d.up = 1.2 * u * u; d.tilt = -0.62 * u * u; d.eye = 'shut' }
    else if (x <= -0.1 && x >= -1.8) d.up = 1.2 * soft(-x, 0.1, 1.6)
  },
}

// ---- somebody has been over it with the sponge: there it is not there. But for its eyes.
const wiped: Thing = {
  id: 'wiped', half: 4, gaps: [[-2.3, 2.3]],
  draw(p, _x, _dir, t) {
    // What a sponge leaves: wide, pale, to and fro.
    for (let i = 0; i < 5; i++) p.line([-2.3 - 0.2 * (i % 2), 0.5 + i * 0.86, -0.8, 0.86 + i * 0.86, 0.8, 0.6 + i * 0.86, 2.3 + 0.24 * (i % 2), 0.9 + i * 0.86], 12, 0.13)
    p.line([2.5, 0.1, 3.7, 0.1, 3.72, 0.7, 2.52, 0.72, 2.5, 0.1], 1.9, 1, CORNERS)
    p.line([2.52, 0.72, 2.8, 0.94, 3.96, 0.92, 3.72, 0.7], 1.6, 1, CORNERS)
    for (let i = 0; i < 4; i++) p.bow(2.76 + i * 0.26, 0.34 + 0.14 * (i % 2), 0.06, 0, 6.3, 1)
    p.line([3.96, 0.92, 3.94, 0.36, 3.7, 0.1], 1.6, 1, CORNERS)
    for (let i = 0; i < 3; i++) p.line([2.9 + i * 0.3, -0.02 - ((t + i * 3) % 6) * 0.05, 2.9 + i * 0.3, -0.12 - ((t + i * 3) % 6) * 0.05], 1.2, 0.8, CORNERS)
  },
  rides(d, on, dir) {
    const x = on * dir
    d.up = 1 * hill(x, 1.7, 4.6)
    if (x > -2.4 && x < 2.2) { d.only = 'eyes'; d.eye = Math.abs(x) < 0.5 ? 'shut' : 'wide' }
    else if (Math.abs(on) < 4) d.eye = 'wide'
  },
}

// ---- a fan. Against the wind, until it is behind it.
const BLADE = [0, 0, 0.36, 0.5, 0.2, 1.1, -0.16, 1, 0, 0]
const fan: Thing = {
  id: 'fan', half: 5,
  draw(p, x, _dir, t) {
    p.line([2, 0, 2.3, 0.3, 2.4, 1.6], 2); p.line([2.9, 0, 2.5, 0.3, 2.4, 1.6], 2); p.line([1.8, 0, 3.1, 0], 1.6, 1, CORNERS)
    p.bow(2.4, 2.9, 1.3, 0, 6.4, 1.9, 1, 1.34)
    for (let i = 0; i < 3; i++) { p.push(2.4, 2.9, t * 1.1 + i * 2.09); p.line(BLADE, 1.5); p.pop() }
    p.dot(2.4, 2.9, 0.16)
    if (x < 9 && x > -9) for (let i = 0; i < 5; i++) {
      const a = 0.8 - ((t * 0.9 + i * 1.3) % 5.4), y = 0.7 + i * 0.86
      p.line([a, y, a - 0.7, y + 0.12, a - 1.5, y - 0.04, a - 1.7, y + 0.2, a - 1.5, y + 0.3], 1, 0.7)
    }
  },
  rides(d, on, dir) {
    const x = on * dir
    if (x > 2.4 || x < -5) { if (dir > 0 && x > 2.4) { d.bend = 0.6 * (1 - soft(x, 2.4, 4.6)); d.eye = 'wide' } return }
    const much = soft(x, -4.8, -2) * (1 - soft(x, 1.6, 2.4))
    // Into it, or with it behind.
    if (dir > 0) { d.bend = 0.75 * much; d.ears = 1; d.tail = 1; d.eye = 'shut'; d.mouth = 'grit'; d.wide = 1 + 0.12 * much; d.legs = 'blurs'; arms(d, [-0.4, 0.2], [-0.2, 0.2], 1.2) }
    else { d.bend = 0.4 * much; d.off = 0.5 * much; d.legs = 'hangs'; d.eye = 'wide'; d.mouth = 'open'; d.ears = -1; d.tail = -1; arms(d, [0.2, 0], [0, 0], 1.6) }
  },
}

export const second = { cat, canvas, bricks, pipe, washing, piano, ramp, wiped, fan } as const
