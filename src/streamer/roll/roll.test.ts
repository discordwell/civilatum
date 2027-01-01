// What nobody who plays or steps the climb can see coming.
import { expect, it } from 'vitest'
import { atIn, FLOATS, Sink, turned, within, type V3 } from '../deadwatch/ending/mesh'
import { along, BEHIND, missed, passes, water } from './arcs'
import { BUGS } from './bugs'
import { onPicture } from './camera'
import { cheese, spin } from './cheese'
import { CANVAS, courseOf, floor, gapAt, HEM } from './course'
import { startAt, step } from './engine'
import { begin } from './fall'
import { lens } from './lens'
import { spread, TALL } from './letters'
import { wrap } from './math'
import { perch, point, spotAt } from './model'
import { headOf } from './mouse'
import { teller } from './tells'
import { asksOver } from './places'
import { speaker } from './said'
import { tumbling } from './tumble'
import { FEEL, PACE } from './tuning'

// A key held on through a fall threw him over again within a second of landing, and he got nowhere (2026-12-28).
it('a lean key still down after a fall does not throw him over again', () => {
  for (const x of [10, 38, 75, 125, 225, 245]) for (const lean of [-1, 1]) {
    const s = startAt({ seed: 3 }, x)
    while (!s.fall) step(s, { drive: 1, lean })
    while (s.fall) step(s, { drive: 1, lean })
    for (let i = 0; i < 150; i++) step(s, { drive: 1, lean: i < 75 ? lean : 0 })
    expect({ x, lean, falls: s.falls.length }).toEqual({ x, lean, falls: 1 })
  }
})

// Who only tapped Space was too short for the road's gap up to eight times, and who never let go of it never jumped (2026-12-28).
it('nobody who has not understood the jump stays at a gap', () => {
  for (const course of ['test', 'beta', 'full'] as const) {
    const c = courseOf(startAt({ course }, 0))
    for (const gap of c.gaps.filter((g) => g.from < c.goal)) for (const tap of [0.1, 0.8, 1.5, null]) {
      const misses = c.gaps.map(() => 0)
      let tries = 0
      for (let over = false; !over && tries < 9; tries++) {
        const s = startAt({ seed: tries + 1, course }, gap.from - 8)
        Object.assign(s, { misses })
        while (!s.fall && !(over = s.x > gap.to + 1 && !s.air)) {
          const left = gap.from - s.x
          step(s, { drive: 1, lean: Math.abs(s.lean) > 0.2 ? -Math.sign(s.lean) : 0, jump: tap === null ? left < 1.5 : left > tap && left < tap + 0.3 })
        }
      }
      expect(tries, `${course} at ${gap.from}, tap ${tap}`).toBeLessThanOrEqual(3)
    }
  }
})

// THUNK, arms up, a trail of stars, and half a second later he was short of the road's gap: he had only tapped Space (2026-12-28).
it('nobody hears THUNK at a gap and falls short of it', () => {
  let thunks = 0
  for (const course of ['test', 'full'] as const) {
    const c = courseOf({ course })
    for (const gap of c.gaps) for (const crouch of [0.05, 0.3, 0.6]) for (const back of [2, 5, 9]) {
      const s = startAt({ seed: 3, course }, gap.from - 1.3 - back)
      while (!s.fall && s.x < gap.to + 0.5) {
        const left = gap.from - 1.3 - s.x
        step(s, { drive: 1, jump: left > 0 && left < crouch * s.speed, lean: Math.abs(s.lean) > 0.2 ? -Math.sign(s.lean) : 0 })
      }
      thunks += s.thunkJumps
      expect({ course, at: gap.from, crouch, short: s.thunkJumps > 0 && !!s.fall }).toEqual({ course, at: gap.from, crouch, short: false })
    }
  }
  expect(thunks).toBeGreaterThan(40)
})

// Leaning into the parked car in the air put him inside it, and he fell through the road for ever (2026-12-28).
it('nobody falls through the way beside the parked car', () => {
  for (let x = 85; x < 91; x += 0.5) for (let z = -2.4; z < 1.7; z += 0.2) for (const lean of [-1, 1]) {
    const s = Object.assign(startAt({ seed: 3 }, x), { z, speed: 4, air: 0.1, jumping: true })
    s.height += 1.5
    for (let i = 0; i < 180 && !s.fall; i++) step(s, { drive: 1, lean })
    expect(s.height).toBeGreaterThan(4)
  }
})

// Coming down fast right in front of a step he bumped into it for ever, and sank through the way meanwhile (2026-12-28).
it('nobody falls through the way in front of a step', () => {
  for (let x = 35.9; x < 36; x += 0.013) for (let vy = -13; vy < -5; vy += 1) for (let up = 0; up < 0.3; up += 0.07) {
    const s = Object.assign(startAt({ seed: 3, course: 'test' }, x), { x, height: 2.2 + up, vy, speed: 3.9, air: 0.8, jumping: true })
    for (let i = 0; i < 60 && !s.fall; i++) step(s, { drive: 1 })
    expect(s.height).toBeGreaterThan(2.1)
  }
})

// Suitcases and gusts ran on behind a menu, and stood on top of him when it closed (2026-12-28).
it('a menu stops the whole climb', () => {
  const s = startAt({ seed: 1 }, 188)
  for (let i = 0; i < 60; i++) step(s, { drive: 1 })
  const { menu: _, ...before } = structuredClone(s)
  s.menu = { kind: 'pause', age: 0, pick: 0 }
  for (let i = 0; i < 90; i++) step(s, { drive: 1 })
  const { menu, ...after } = s
  expect(menu?.age).toBe(90)
  expect(after).toEqual(before)
})

// The red rail let him go right at the edge of a narrower way, and he was over it with not one orange tick (2026-12-28).
it('nobody who rides the rail goes over the edge without a warning', () => {
  let rides = 0
  for (let seed = 1; seed <= 8; seed++) for (const z of [-0.6, 0, 0.3]) for (const lean of [-0.3, 0, 0.3]) {
    const s = Object.assign(startAt({ seed }, 92.8), { speed: PACE, z, lean })
    let warned = 0
    let on = false
    while (s.x < 125 && !s.fall && s.tick < 1200) {
      warned = s.peril ? warned + 1 : 0
      step(s, { drive: 1, jump: s.x > 96.7 && s.x < 99.3 })
      on ||= s.on >= 0 && s.x > 104
    }
    if (!on) continue
    rides++
    if (s.fall) expect({ x: s.x, warned: warned > 24 }).toEqual({ x: s.x, warned: true })
  }
  expect(rides).toBeGreaterThan(40)
})

// At the slow end of the speed slider a beginner fell twice as often: a tilt pushed as hard and lasted longer, and a jump came
// down short (2026-12-28).
it('a slower climb asks for no more than the planned one', () => {
  const at = (speed: number, x: number) => Object.assign(startAt({ seed: 3, feel: { ...FEEL, speed } }, x), { speed })
  const lands = (speed: number) => {
    const s = at(speed, 148.9)
    while (!s.jumping) step(s, { drive: 1, jump: s.x < 150 })
    while (s.air || s.jumping) step(s, { drive: 1 })
    return s.x
  }
  const leans = (speed: number) => {
    const s = at(speed, 33.5)
    let most = 0
    while (s.x < 44 && !s.fall) {
      step(s, { drive: 1 })
      most = Math.max(most, Math.abs(s.lean))
    }
    return most
  }
  for (const speed of [3, 3.4]) {
    expect(Math.abs(lands(speed) - lands(PACE))).toBeLessThan(0.5)
    expect(leans(speed)).toBeLessThan(leans(PACE) + 0.02)
  }
})

// He sat down in a traffic cone, and the cheese waited behind him over a gap (2026-12-28).
it('after a fall there is a place for him and for the cheese behind him', () => {
  for (const course of ['test', 'full'] as const) for (let x = 1; x < courseOf({ course }).goal; x += 0.7) {
    const s = startAt({ course, seed: 5 }, x)
    const c = courseOf(s)
    if (gapAt(c, x)) continue
    begin(s, 'slip')
    const { to, seat, by } = s.fall!
    if (by === 'floor') continue
    while (s.fall!.time < seat + 0.15) step(s)
    for (const at of [to, to - BEHIND]) {
      expect(gapAt(c, at)).toBeUndefined()
      // The cheese may come down on the car's boot, and rolls off it.
      const under = c.things.filter((t, i) => (at === to && t.kind === 'car' || t.kind === 'wagon') && at > t.x - 1 && at < t.x + t.long + 1
        || t.kind === 'cone' && !s.things[i].gone && !s.things[i].vy && Math.abs(t.x - at) < 1.2)
      expect(under).toEqual([])
    }
  }
})

// On half the stream, with your face in the corner, he saw 4 m of the way ahead and a suitcase half a second before it hit (2026-12-28).
it('your face leaves him 10 m of the way ahead on half the stream', () => {
  const [w, h] = [527, 593]
  for (const left of [0, w - 224]) for (const x of [5, 60, 75, 128, 160, 195, 201, 206, 212, 220, 236, 241]) {
    const s = startAt({ seed: 7 }, x)
    const c = courseOf(s)
    const look = { px: h, face: { x: left / w, y: 316 / h, w: 224 / w, h: 277 / h } }
    const shot = lens()(s, w, h, look)
    for (let ahead = 0; ahead <= 10; ahead += 0.5) {
      const p = onPicture(shot, point(c, x + ahead, floor(c, x + ahead) + 0.5))
      const seen = p.left > 0 && p.left < 1 && p.top > 0 && p.top < 1
      const behind = p.left * w > left && p.left * w < left + 224 && p.top * h > 316
      expect({ x, ahead, seen, behind }).toEqual({ x, ahead, seen: true, behind: false })
    }
  }
})

// SPLASH stood over the planks, and was heard, half a second before he was in the river (2026-12-28).
it('he splashes as he goes into the water, not as he misses the wagon', () => {
  const s = Object.assign(startAt({ seed: 5 }, 56.2), { speed: 2.2 })
  const splash = () => s.moments.some((m) => m.kind === 'splash')
  for (let i = 0; i < 300 && !splash(); i++) step(s)
  const f = s.fall!
  expect(splash()).toBe(true)
  const over = along(f.mouse, f.time).up - water(courseOf(s), f.from)
  expect(over).toBeLessThan(0)
  expect(over).toBeGreaterThan(-1.5)
})

// Upside down he hung behind your face on half the stream, wheel and all, and was out of the picture on two thirds (2026-12-28).
it('upside down, neither he nor his way ahead is behind your face', () => {
  const h = 593
  for (const w of [527, 703]) for (const left of [0, w - 224]) for (const x of [5, 40, 60, 75, 128, 160, 195, 206, 220, 241]) {
    const s = startAt({ seed: 7, bugs: ['controlsFlip'] }, x)
    Object.assign(s, { tick: 200, odd: { ...s.odd, over: { on: true, tick: 100 } } })
    const c = courseOf(s)
    const look = { px: h, face: { x: left / w, y: 316 / h, w: 224 / w, h: 277 / h } }
    const shot = lens()(s, w, h, look)
    for (const [ahead, up] of [[0, 0.1], [0, 1.8], [0, 3.5], [3, 0.5], [6, 0.5]]) {
      const p = onPicture(shot, point(c, x + ahead, floor(c, x + ahead) + up))
      const seen = p.left > 0 && p.left < 1 && p.top > 0 && p.top < 1
      const behind = p.left * w > left && p.left * w < left + 224 && p.top * h > 316
      expect({ w, left, x, ahead, up, seen, behind }).toEqual({ w, left, x, ahead, up, seen: true, behind: false })
    }
  }
})

// What a viewer asks stands over your face, and in every jump his helmet was behind it (2026-12-28).
it('upside down he does not jump into what stands over your face', () => {
  const [w, h] = [527, 593]
  const look = { px: h, face: { x: 1 - 224 / w, y: 316 / h, w: 224 / w, h: 277 / h } }
  for (const x of [5, 40, 75, 128, 195]) for (const jump of [0, 1.5, 3]) {
    const s = startAt({ seed: 7, bugs: ['controlsFlip'] }, x)
    Object.assign(s, { tick: 200, odd: { ...s.odd, over: { on: true, tick: 100 } } })
    s.height += jump
    const shot = lens()(s, w, h, look)
    const helmet = onPicture(shot, point(courseOf(s), x, s.height + 3.5))
    expect({ x, jump, clear: helmet.top * h < 316 - 0.15 * 277 }).toEqual({ x, jump, clear: true })
  }
})

// B said "Nothing broken there" while the loose car filled a corner of the picture: it counted from 9 m off (2026-12-28).
it('B counts the loose car, and the sign at a plank, as soon as they are in the picture', () => {
  for (const [bug, high] of [['carLoose', 0.4], ['jumpGone', 1.6]] as const) for (const w of [1054, 527]) for (const seed of [1, 2]) {
    const s = startAt({ seed, bugs: [bug] }, 0)
    const c = courseOf(s)
    const eye = lens()
    while (s.x < 60 && s.tick < 2400) {
      step(s, { drive: 1, lean: -Math.sign(Math.round(s.lean * 3)), jump: s.tick % 90 < 40 && s.x > 40 })
      if (s.fall) continue
      const shot = eye(s, w, 593)
      const places = bug === 'carLoose' ? (s.car ? [[s.car.x - 1.8, s.car.y]] : []) : c.things.filter((t) => t.kind === 'plank').map((t) => [t.x - 0.6, 0])
      const shows = places.some(([x, y]) => {
        const p = onPicture(shot, point(c, x, floor(c, x) + y + high))
        return Math.abs(x - s.x) < 12 && p.left > 0 && p.left < 1 && p.top > 0 && p.top < 1
      })
      if (shows) expect({ bug, w, tick: s.tick, seen: BUGS[bug].seen(s, shot) }).toEqual({ bug, w, tick: s.tick, seen: true })
      if (bug === 'carLoose' && s.car && s.car.x > s.x + 34) expect(BUGS[bug].seen(s, shot)).toBe(false)
    }
  }
})

// The pause without a way out opened over the second gap only, and a jump to the moon took him past it: nobody found it, and
// the last stamp waited for another day (2026-12-28).
it('nobody jumps past the pause that opens by itself', () => {
  const s = startAt({ seed: 7, bugs: ['moonJump', 'pauseSoftlock'] }, 38)
  while (!s.menu && !s.goal && s.tick < 3600) step(s, { drive: 1, jump: s.tick > 60 && s.tick < 100, lean: -Math.sign(Math.round(s.lean * 3)) })
  expect([s.menu?.kind, s.goal]).toEqual(['pause', false])
})

/** A fall of every kind: where he sets out, and the side he leans to, or 0 for one who jumps too late. */
const FALLS = [[12, 1], [45, 1], [45, -1], [52, 1], [76, 1], [92, 1], [125, -1], [190, 1], [207, -1], [225, 1], [240, -1], [252.5, 1], [51, 0], [96.5, 0],
  [146, 0], [165, 0], [211.6, 0]] as const
function* falling(x: number, lean: number, seed: number) {
  const s = Object.assign(startAt({ seed }, x), { speed: 3.8 })
  while (s.falls.length < 1 || s.fall) {
    step(s, { drive: 1, lean: s.fall ? 0 : lean || (Math.abs(s.lean) > 0.1 ? -Math.sign(s.lean) : 0) })
    yield s
  }
}

// Every fall began with him inside his cheese, and it flew through him all the way (2026-12-28). Its arcs find their own way
// round whatever the course puts there.
it('he and his cheese are never in each other in a fall', () => {
  for (const [x, lean] of FALLS) for (const seed of [1, 2, 3]) for (const s of falling(x, lean, seed)) {
    const f = s.fall
    // First and last he stands on it.
    if (!f || f.time < f.hang + 0.1 || f.time > f.scoop - 0.1) continue
    const { foot, wheel } = tumbling(s, f)
    const [m, w] = [atIn(foot, [0, 0.9, 0]), wheel.o]
    expect(Math.hypot(m[0] - w[0], m[1] - w[1], m[2] - w[2]), `${f.by} from ${x}, seed ${seed}, at ${f.time.toFixed(2)} s`).toBeGreaterThan(1.3)
  }
})

// After the small gap of the road he got up with his cheese stuck in the boot of the parked car: it touched nothing, but it came
// down close behind the boot's near corner, which lies before it as we see it (2026-12-28).
it('the cheese jumps off the parked car, and is not seen stuck in it', () => {
  for (const seed of [1, 2, 3]) for (const s of falling(96.5, 0, seed)) {
    const f = s.fall
    if (!f || f.time < f.scoop) continue
    const c = courseOf(s)
    const car = c.things.find((t) => t.kind === 'car')!
    const end = car.x + car.long
    const [corner, w] = [point(c, end, floor(c, end) + car.tops!.at(-1)![1]), tumbling(s, f).wheel.o]
    if (Math.hypot(corner[0] - w[0], corner[2] - w[2]) > 1.2) continue
    expect(w[1] - 1 - corner[1], `seed ${seed}, at ${f.time.toFixed(2)} s`).toBeGreaterThan(-0.25)
  }
})

// The top of the picture cut his head off as he hung there and looked at you, in every slip that something catches; and in a tile
// he was out of it before he came down on the canvas (2026-12-28).
it('all of him is in the picture in a fall, and the place he comes down on a third of a second before', () => {
  for (const [w, h, left] of [[1054, 593, null], [346, 221, null], [527, 593, 0], [527, 593, 303]] as const) for (const [x, lean] of FALLS) {
    const look = { px: h, ...(left !== null && { face: { x: left / w, y: 316 / h, w: 224 / w, h: 277 / h } }) }
    const eye = lens()
    for (const s of falling(x, lean, 3)) {
      const shot = eye(s, w, h, look)
      const f = s.fall
      if (!f) continue
      const { foot, pose } = tumbling(s, f)
      const when = `${f.by} from ${x}, at ${f.time.toFixed(2)} s, ${w} wide, face at ${left}`
      const seen = (p: V3) => {
        const { left: u, top: v } = onPicture(shot, p)
        return u > 0 && u < 1 && v > 0 && v < 1
      }
      expect([atIn(headOf(foot, pose), [0, 0.8, 0]), foot.o].map(seen), when).toEqual([true, true])
      if (f.time > f.hit || f.time < f.hit - 0.33) continue
      const at = along(f.mouse, f.hit)
      const place = onPicture(shot, spotAt([at.turn, at.out, at.up]))
      const behind = left !== null && place.left * w > left && place.left * w < left + 224 && place.top * h > 316
      expect([seen(spotAt([at.turn, at.out, at.up])), behind], when).toEqual([true, false])
    }
  }
})

// Whoever has asked for less motion saw the picture race down for 0.8 s in the long falls, and never saw Grandma miss him (2026-12-28).
it('without motion a fall is a few still pictures, and Grandma claps in one of them', () => {
  for (const [w, h] of [[1054, 593], [346, 221]]) for (const [x, lean] of FALLS) {
    const eye = lens()
    let last: Float32Array | null = null
    let moved = -9
    let cuts = 0
    for (const s of falling(x, lean, 3)) {
      const { vp } = eye(s, w, h, { px: h, calm: true })
      const f = s.fall
      if (!f) continue
      if (last && vp.some((v, i) => Math.abs(v - last![i]) > 1e-4)) {
        expect(s.tick - moved, `${f.by} from ${x}, at ${f.time.toFixed(2)} s, ${w} wide`).toBeGreaterThan(18)
        moved = s.tick
        cuts++
      }
      last = vp
      if (missed(f) && f.time < passes(f) + 0.3) expect(cuts).toBe(0)
    }
    expect(cuts).toBeLessThan(4)
  }
})

// Short of the wagon in the river, his cheese sank into it for a third of a second and came up again through the canvas (2026-12-28).
it('the cheese is never in the wagon in the river', () => {
  const m = new Sink()
  for (const speed of [2.5, 3.2, PACE, 4.6]) for (const seed of [1, 2]) {
    const s = Object.assign(startAt({ seed, feel: { ...FEEL, speed } }, 54), { speed })
    const c = courseOf(s)
    const wagon = c.things.find((t) => t.kind === 'canvas')!
    const [front, top] = [wagon.x + HEM, floor(c, wagon.x) + CANVAS]
    while (!s.fall || s.fall.time < s.fall.seat) {
      step(s, { drive: 1, lean: Math.abs(s.lean) > 0.1 ? -Math.sign(s.lean) : 0 })
      const p = perch(s.lean)
      const { wheel, angle } = s.fall ? tumbling(s, s.fall)
        : { wheel: turned(point(c, s.x, s.height + p.hub, s.z), c.shape.bearing(s.x), p.tilt), angle: s.angle }
      m.clear()
      cheese(m, within(wheel, spin(angle)))
      let deep = 0
      for (let i = 0; i < m.n; i += FLOATS * 11) {
        const [a, y, b] = m.data.subarray(i, i + 3)
        const x = c.shape.xAt(Math.atan2(a, b) + 2 * Math.PI)
        const z = Math.hypot(a, b) - c.shape.rad(x)
        if (Math.abs(z) < wagon.wide) deep = Math.max(deep, Math.min(x - front, wagon.x + wagon.long - x, top - y))
      }
      expect(deep, `${speed} m/s, at ${s.x.toFixed(1)}, ${s.fall?.time.toFixed(2)} s into the fall`).toBeLessThan(0.2)
    }
    expect(s.fall.by).toBe('ox')
  }
})

// AGAIN found its place while he still sat on the road, and he jumped up into it: it lay over his helmet until he was on his wheel
// again. THUNK popped up over half his cheese (2026-12-28).
it('no word stands over him, however he is thrown about', () => {
  const h = 593
  const said = new Set<string>()
  for (const [w, left] of [[1054, 830], [703, 0], [527, 0], [527, 303]]) for (const [x, kind, lean] of [[171.5, 'drop', 0], [215, 'well', 0], [253, 'well', 1],
    [57.5, 'slip', 0], [110, 'slip', -1], [97, null, 0], [147.3, null, 0]] as const) {
    const s = Object.assign(startAt({ seed: 5 }, x), { lean, speed: PACE })
    const c = courseOf(s)
    const face = { x: left, y: 316, w: 224, h: 277 }
    const look = { px: h, face: { x: left / w, y: 316 / h, w: 224 / w, h: 277 / h } }
    const room = { w, h, face, asks: asksOver(face), written: () => [] }
    const [eye, speak] = [lens(), speaker()]
    if (kind) begin(s, kind, kind === 'slip' && !lean ? 'ox' : undefined)
    for (let i = 0; i < 380; i++) {
      // Space comes up just before the thunk.
      step(s, { drive: 1, lean: Math.abs(s.lean) > 0.2 ? -Math.sign(s.lean) : 0, jump: i < 60 && wrap(s.angle) < -0.4 })
      const shot = eye(s, w, h, look)
      const { word, number } = speak(s, shot, room, look)
      const foot = s.fall && tumbling(s, s.fall).foot
      for (const up of [0.5, 1, 1.7]) {
        const p = onPicture(shot, foot ? atIn(foot, [0, up, 0]) : point(c, s.x, s.height + 2 + up, s.z))
        for (const k of [word, number]) {
          if (!k || k.opacity < 0.5) continue
          said.add(k.text.replace(/\d+/, ''))
          const [far, off] = [Math.abs(p.left * w - k.x) / (spread(k.text) * k.px * k.size), Math.abs(p.top * h - k.y) / (TALL * k.px * k.size)]
          expect(Math.max(far, off), `${k.text} from ${x} on ${w}, face at ${left}, tick ${i}`).toBeGreaterThan(0.4)
        }
      }
    }
  }
  expect([...said].sort()).toEqual(expect.arrayContaining(['AGAIN', 'BOING', 'HONK', 'SPLASH', 'THUNK', '−']))
})

// It said "hold" right where letting go of Space takes him up onto the red rail (2026-12-31).
it('whoever lets go of Space where the climb tells him to is over every gap, and is told before it is too late', () => {
  const c = courseOf({ course: 'full' })
  for (const gap of c.gaps) {
    const s = startAt({ seed: 3 }, gap.from - 9), one = teller({ lean: 0, jump: 0 })
    let [jump, told] = [false, 0]
    s.speed = PACE
    while (!s.fall && s.x < gap.to + 0.5) {
      const { space } = one.look(s, { drive: 1, jump })
      if (space === 'go' && !told) told = gap.from - s.x
      jump = space === 'hold' && !told
      step(s, { drive: 1, jump, lean: Math.abs(s.lean) > 0.2 ? -Math.sign(s.lean) : 0 })
    }
    expect({ at: gap.from, fell: !!s.fall, told: told > 0.5 }).toEqual({ at: gap.from, fell: false, told: true })
  }
})

// It said "let go" as soon as Space was down, and whoever did hopped before the parked car for ever (2026-12-31).
it('whoever stands before the parked car and does what the climb tells him is over it', () => {
  const s = startAt({ seed: 3 }, 82), one = teller({ lean: 2, jump: 2 })
  let jump = false
  while (s.x < 92.5 && s.tick < 60 * 12) {
    const { space } = one.look(s, { drive: 1, jump })
    jump = space === 'hold'
    step(s, { drive: 1, jump, lean: Math.abs(s.lean) > 0.2 ? -Math.sign(s.lean) : 0 })
  }
  expect({ over: s.x > 92, falls: s.falls.length }).toEqual({ over: true, falls: 0 })
})

// Out on the island A and D steer, in here they keep him upright, and that he found out at the first bar in his way: 36 s for something as high as his knee (a stranger, 2026-12-31).
it('leans whoever comes in once, with the key for it beside him, and nobody goes over there', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) for (const hand of ['none', 'told', 'wrong'] as const) {
    const s = startAt({ seed }, 0), one = teller({ lean: 0, jump: 0 })
    let [told, lean] = [0, 0]
    s.speed = PACE
    while (s.x < 7.8) {
      const tells = one.look(s, { drive: 1, lean })
      told ||= tells.lean && s.x
      lean = hand === 'none' ? 0 : hand === 'told' ? tells.lean : -tells.lean
      step(s, { drive: 1, lean })
      expect(s.fall, `${hand} ${seed} at ${s.x}`).toBeNull()
    }
    expect(told, `${hand} ${seed}`).toBeGreaterThan(0)
    // Whoever does nothing at all stands upright again before the bar.
    if (hand === 'none') while (s.x < 12) step(s, { drive: 1 })
    if (hand === 'none') expect({ falls: s.falls.length, upright: Math.abs(s.lean) < 0.3 }).toEqual({ falls: 0, upright: true })
  }
})

// "Space shows long before the spot and goes out at it, nobody says that he springs when one lets go": five jumps for the parked car (a stranger, 2026-12-31).
it('has the space bar lie there from where he should press to where he should let go, with nothing on it, and spring up once he has', () => {
  const c = courseOf({ course: 'full' })
  for (const x of [...c.gaps.map((g) => g.from), c.things.find((t) => t.kind === 'car')!.x, c.things.find((t) => t.kind === 'bar')!.x]) {
    const s = startAt({ seed: 3 }, x - 12), one = teller({ lean: 0, jump: 0 })
    let [bar, seen, sprung, jump] = [null as null | { from: number; to: number }, 0, 0, false]
    s.speed = PACE
    while (!s.fall && s.x < x + 0.4 && s.tick < 600) {
      const { bar: b } = one.look(s, { drive: 1, jump })
      if (b?.sprung === null) [bar, seen] = [{ from: b.from, to: b.to }, seen + +(s.x < b.from)]
      if (b && b.sprung !== null) sprung++
      jump = !!b && b.sprung === null && s.x > b.from && s.x < b.to
      step(s, { drive: 1, jump, lean: Math.abs(s.lean) > 0.2 ? -Math.sign(s.lean) : 0 })
    }
    expect({ x, fell: !!s.fall, early: seen > 20, springs: sprung > 5 }).toEqual({ x, fell: false, early: true, springs: true })
    expect(c.things.filter((t) => ['cone', 'ducks', 'flag'].includes(t.kind) && t.x + t.long > bar!.from && t.x < bar!.to + 0.3 && Math.abs(t.z) < t.wide + 0.9).map((t) => t.x)).toEqual([])
  }
})
