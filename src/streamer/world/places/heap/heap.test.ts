import { describe, expect, it } from 'vitest'
import { FLOATS, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { carton, cartonSolid } from '../../../roll/props'
import { GAMES } from '../../games'
import type { Rules } from '../../games/bigCheese/rules'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { MAPS } from '../../maps'
import { create, eyeOf, step } from '../../ride'
import { lineOf, onLine } from '../../ride/rails'
import { heightAt } from '../../solid'
import type { Input, State, V3 } from '../../types'
import { BALL, flat, meets, trackOf } from './ball'
import { ballAt, BEETLE, beetleOf } from './beetle'
import { climbOf, TOP } from './gate'
import { padOf } from './pad'
import type { Sheets } from './sheets'
import { TAPE } from './tape'
import { ACTS, actAt, halfAt, refereeOf } from './way/acts'
import { climbs } from './way/hands'
import { centre } from './way/bounce'
import { HOLES } from './way/over'
import { ends } from './way/planks'
import { tyresOf } from './way/tyres'
import { beside, locate } from './way/route'

// The ways over the mountain on which everybody else counts: the game (its goal is the button), and the autopilot.

const w = buildNow(MAPS.island!)
const run = (s: State, input: Input, until: (s: State) => boolean, seconds: number): number => {
  const from = s.tick
  while (!until(s) && s.tick - from < seconds * 60) step(w, s, input)
  return (s.tick - from) / 60
}

describe('the Heap', () => {
  // He went through a lid and there was no hole: the cardboard was drawn a hand higher than the lid he lands on, and lay over his shape (2026-12-30).
  it('draws the lid of a carton where one lands on it, so that one sees the hole he leaves', () => {
    const top = (draw: (s: Sink) => void): number => {
      const s = new Sink()
      draw(s)
      let y = 0
      for (let i = 1; i < s.n; i += FLOATS) y = Math.max(y, s.data[i]!)
      return y
    }
    // The large ones are 4.2 times as large, and the hole's rim lies 5 cm over what he hits (fx/print.ts).
    expect((top((s) => carton(s)) - top((s) => cartonSolid(s))) * 4.2).toBeLessThan(0.05)
  })

  // Whoever squeaked before the basket had the next ball, and that rolled with him straight on, through the wires: he lay in there for a quarter of a minute (2026-12-30).
  it('rolls whoever has called for a ball along the terrace, and never into the basket', () => {
    for (const at of [w.spots['heap.view']!, { at: [29, 40, 4] as V3, yaw: 1.57 }, { at: [-26, 40, 12] as V3, yaw: 1 }]) {
      const s = create(w, { seed: 1, ride: 'wheel', at })
      let [flat_, inside] = [0, 0]
      while (s.tick < 40 * 60) {
        step(w, s, { squeak: s.tick % 60 < 3 })
        flat_ += Number(s.held === 'heap.throw')
        inside += Number(Math.hypot(s.ride.at[0], s.ride.at[2]) < 22 && s.ride.at[1] < 47)
      }
      expect(flat_).toBeGreaterThan(0)
      expect(inside).toBe(0)
    }
  })

  // The rubbish has its own dice, and nobody bumps into it: a cup stood on a canvas and a screen in the last bend, and one rolled through them (2026-12-30).
  it('has nothing on its way up that only lies there', () => {
    const lies: string[] = []
    for (const { prop, at, n } of w.copies) {
      if (!/^heap\.(junk|screen)/.test(prop.id) || prop.id.includes('trodden')) continue
      const s = new Sink()
      prop.draw(s)
      for (let i = 0; i < n; i++) {
        const f = at.subarray(i * 15, i * 15 + 12), corner = (k: number): V3 => [0, 1, 2].map((q) => f[q]! + f[3 + q]! * s.data[k]! + f[6 + q]! * s.data[k + 1]! + f[9 + q]! * s.data[k + 2]!) as unknown as V3
        if (!locate([f[0]!, f[1]!, f[2]!], 13)) continue
        for (let k = 0; k < s.n; k += FLOATS) {
          const p = corner(k), here = locate(p, 5)
          if (!here || here.d < 12 || Math.abs(here.aside) > halfAt(actAt(here.d), here.d) - 0.3 || p[1] < here.at[1] + 0.15 || p[1] > here.at[1] + 5) continue
          lies.push(`${prop.id}, ${here.d.toFixed()} m up`)
          break
        }
      }
    }
    expect(lies).toEqual([])
  })

  it('is climbed by whoever leans against what comes; his hats wait at the gate, and S brings him out to them', () => {
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: [0, 4, 172], yaw: Math.PI / 2 }, found: ['fish', 'duck'] })
    while (!climbOf(s) && s.tick < 90 * 60) step(w, s, climbs(s) ?? { drive: 1 })
    expect(climbOf(s)).not.toBeNull()
    expect(s.hats).toEqual([])
    expect(JSON.parse(JSON.stringify(s))).toEqual(s)
    run(s, { drive: -1 }, (q) => climbOf(q) === null, 20)
    run(s, {}, (q) => q.hats.length > 1, 5)
    expect(s.hats.slice(0, 2)).toEqual(['fish', 'duck'])
    expect(s.held ?? null).toBeNull()
  })

  // The owner's wish for the whole game: "You'll have to set it up so the challenge is balancing." (user, 2026-12-29)
  // Here the engine is alone; in the game the arrow has him before he gets up there by luck (way/way.test.ts).
  it('throws off whoever holds only W, and he rolls again within four and a half seconds, a few metres before that at the most', () => {
    const s = create(w, { seed: 5, ride: 'wheel', at: { at: [0, 4, 172], yaw: Math.PI / 2 } })
    let [since, thrown, fell] = [0, 0, 0]
    while (s.tick < 100 * 60) {
      step(w, s, { drive: 1 })
      const me = refereeOf(s)
      if (me?.off && !since) [since, thrown, fell] = [s.tick, thrown + 1, me.spills.at(-1)?.d ?? locate(s.ride.at)!.d]
      if (!since || me?.off) continue
      expect((s.tick - since) / 60).toBeLessThan(4.5)
      // But for the last two acts, which let nobody through who never steers: there it is the beginning of that.
      if (me!.act < ACTS.length - 2) expect(fell - locate(s.ride.at)!.d, `fallen at ${fell} m`).toBeLessThan(12)
      since = 0
    }
    expect(thrown).toBeGreaterThan(4)
  })

  it('lets whoever has fallen in to the hamster out through the flap with W alone, and never loses him from the picture', () => {
    for (const [seed, x, z, yaw] of [[3, 7, -50, Math.PI / 2], [2, 13, -61.5, -1.4], [5, 3, -50, 1.3]] as const) {
      const s = create(w, { seed, ride: 'wheel', at: { at: [x, 32.3, z], yaw } })
      run(s, { drive: 1 }, (q) => q.ride.at[1] < 28, 5)
      const met = s.tick
      run(s, { drive: 1 }, (q) => {
        const { at, aim } = eyeOf(w, q)
        const him: V3 = q.fall ? q.fall.him.at : [q.ride.at[0], q.ride.at[1] + 2, q.ride.at[2]]
        const [a, b] = [aim, him].map((p) => unit([p[0] - at[0], p[1] - at[1], p[2] - at[2]])) as [V3, V3]
        // For the first three seconds the two of them look at each other.
        if (q.tick - met > 190) expect(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], `from ${x}, ${z}, tick ${q.tick - met}`).toBeGreaterThan(0.85)
        return q.ride.at[0] > 17
      }, 12)
      expect(s.ride.at[0]).toBeGreaterThan(17)
      expect(s.lost).toBeUndefined()
    }
  })

  it('throws him off its top, round the rim and home on the paper', () => {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: TOP, yaw: Math.PI } })
    const seconds = run(s, { drive: 1 }, (q) => q.ride.at[2] > 203, 60)
    expect(seconds).toBeLessThan(40)
    expect(s.moments.filter((m) => m.kind === 'beep').length).toBe(1)
  })
  // Beside the screen and beside the folder something stands so close to the slope that one pushes him into the other.
  it('lets nobody through its ground, wherever he pushes against it', () => {
    for (const [seed, x, z, tx, tz] of [[2, 8, -88, 17, -76], [7, 8, -88, 22, -76], [8, 8, -88, 23, -76], [17, 8, -88, 23, -75], [67, -46, 79.7, 0, 0], [69, -30.7, 86.7, 0, 0]] as const) {
      const s = create(w, { seed, ride: 'wheel', at: { at: [x, heightAt(w.land, x, z) + 0.3, z], yaw: Math.atan2(z - tz, tx - x) } })
      while (s.tick < 900) {
        step(w, s, { drive: 1 })
        const [hx, hy, hz] = s.fall ? s.fall.him.at : [s.ride.at[0], s.ride.at[1] + 1, s.ride.at[2]]
        expect(hy - heightAt(w.land, hx, hz), `from ${x}, ${z}, seed ${seed}, tick ${s.tick}`).toBeGreaterThan(-0.05)
      }
    }
  })

  // Regression (2026-12-29): the paper is drawn from farther off than it is awake. One lay open for ever behind whoever rode on, and after a minute its ball grew over the whole sky.
  // For everything else that is drawn asleep: land/asleep.check.ts.
  it('crumples its paper up again behind whoever has ridden away', () => {
    const paper = w.actors.find((a) => a.id === 'heap.sheets')!
    const s = create(w, { seed: 3, ride: 'wheel' })
    s.ride.at = [0, 40, 0]
    step(w, s, {})
    const me = s.cast[paper.id] as Sheets
    me.open = me.open.map(() => s.tick)
    const far = (tick: number): number => {
      const sink = new Sink()
      paper.draw(me, sink, { ...s, tick }, lens({ at: [60, 60, 0], aim: [0, 40, 0], up: [0, 1, 0], wide: 0.9 }, 1054, 593), w)
      let most = 0
      for (let i = 0; i < sink.n; i += FLOATS) most = Math.max(most, Math.hypot(sink.data[i]!, sink.data[i + 2]!))
      return most
    }
    expect(far(s.tick + 60 * 60 * 10)).toBeLessThan(far(s.tick + 60) + 5)
  })

  // Regression (2026-12-29): the storm's puddles were only taken away while it rained. Whoever had ridden on left them behind, and past their time each grew by a metre a second, until a
  // grey sheet lay over the whole mountain.
  it('dries behind him: nothing of the rain is left ten seconds after he has gone on', () => {
    const from = ACTS.find((a) => a.id === 'cloud')!.from + 2
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: beside(from), yaw: locate(beside(from))!.yaw } })
    s.ride.v = 6
    run(s, { drive: 1 }, () => false, 1.5)
    expect(s.slick!.length).toBeGreaterThan(3)
    s.fall = s.held = null
    s.ride.at = [0, 4, 172]
    run(s, {}, () => false, 10)
    expect(s.slick).toEqual([])
  })

  // Regression (2026-12-29): beside the road the ground is level for two metres and looks as firm as the road. Whoever had caught himself out there was thrown off it all the same.
  it('lets whoever has caught himself beside the road roll back onto it', () => {
    const { from, half } = ACTS.find((a) => a.id === 'gusts')!
    const { yaw } = locate(beside(from + 4))!
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: beside(from + 1), yaw } })
    run(s, {}, () => false, 0.1)
    Object.assign(s.ride, { at: beside(from + 4, half + 1.4, 0.1), yaw, v: 5 })
    expect(run(s, { drive: 1, lean: -1 }, (q) => locate(q.ride.at)!.aside < half, 3)).toBeLessThan(1.5)
    expect(refereeOf(s)!.falls.every((n) => n === 0)).toBe(true)
  })

  // Regression (2026-12-29): beside the first board he could get down there without having been on a plank. Nothing had him then, and he crept about under them.
  it('throws whoever is down in the hole under the planks or the canvases out of it, however he got there', () => {
    for (const act of ACTS.filter((a) => a.hole)) {
      const p = beside(act.from + 9, 4)
      const s = create(w, { seed: 3, ride: 'wheel', at: { at: [p[0], heightAt(w.land, p[0], p[2]) + 0.1, p[2]], yaw: locate(p)!.yaw } })
      expect(run(s, { drive: 1 }, (q) => !!refereeOf(q)?.off, 2), act.id).toBeLessThan(0.5)
      run(s, { drive: 1 }, (q) => !refereeOf(q)!.off, 5)
      // To where that begins, or onto the first plank.
      expect(Math.abs(locate(s.ride.at)!.d - act.from), act.id).toBeLessThan(6)
    }
  })

  // Regression (2026-12-30): behind the last act nobody watched the ramp any more. Whoever came off it just before the ring was left on the terrace under it and rolled down the mountain: two minutes.
  it('throws whoever comes off the ramp right before the ring back onto it', () => {
    const last = ACTS.at(-1)!
    for (const side of [-1, 1]) {
      const [p, q] = [beside(last.from + 5), beside(last.to + 1)]
      const s = create(w, { seed: 3, ride: 'wheel', at: { at: p, yaw: locate(p)!.yaw } })
      run(s, { drive: 1 }, () => false, 0.3)
      Object.assign(s.ride, { at: [q[0], q[1] + 0.2, q[2]], yaw: locate(q)!.yaw - side * 0.9, v: 6, lean: 0, leanV: 0 })
      run(s, { drive: 1, lean: side }, (o) => !!refereeOf(o)!.off, 3)
      expect(refereeOf(s)!.off, side > 0 ? 'to the right' : 'to the left').toBeTruthy()
      run(s, { drive: 1 }, (o) => !refereeOf(o)!.off, 5)
      expect(locate(s.ride.at)!.d).toBeGreaterThan(last.to - 12)
      expect(Math.abs(locate(s.ride.at)!.aside)).toBeLessThan(1.2)
    }
  })

  // The land and the roads are other people's: the last of the planks once lay in the earth, and nobody noticed that nothing tipped there.
  it('has nothing but air under its planks and canvases', () => {
    const under = (d: number): number => { const p = beside(d); return heightAt(w.land, p[0], p[2]) - p[1] }
    const planks = ends().slice(1).map((to, i) => (to + ends()[i]!) / 2)
    for (const d of [...planks, ...[0, 1, 2, 3].map(centre)]) expect(under(d), `${d} m along`).toBeLessThan(-0.5)
  })

  // Regression (2026-12-29): the ball took him once round with it wherever it met him, and where the road is gone it left him in the hole under the planks. There he lay for a second, and was then
  // thrown out of it to where that act begins: an act he had done.
  it('leaves whom the beetle\'s ball rolls flat over a hole where he was: on the plank, on the canvas, on the road behind them', () => {
    let met = 0
    for (const [d, gap] of [[78, 10], [90, 6], [90, 10], [102, 6], [105, 8], [107, 11], [196, 8], [204, 8], [212, 8], [219, 8], [223, 8]] as const) {
      const p = beside(d, 0, 1.2)
      const s = create(w, { seed: 3, ride: 'wheel', at: { at: p, yaw: locate(p)!.yaw } })
      // Set down over a hole he is put on its ground.
      Object.assign(s.ride, { at: p, v: 5, air: 1 })
      step(w, s, { drive: 1 })
      Object.assign(beetleOf(s)!, { does: 'runs', since: s.tick, at: d + gap + 9, ball: d + gap, v: -12, aside: 0.3 })
      run(s, { drive: 1 }, (q) => q.held === BEETLE || !!refereeOf(q)?.off, 2)
      if (s.held !== BEETLE) continue
      met++
      const was = locate(s.ride.at)!.d
      expect(run(s, { drive: 1 }, (q) => q.held !== BEETLE, 4), `at ${d} m`).toBeLessThan(2)
      const { at, d: now } = locate(s.ride.at)!
      expect(Math.abs(now - was), `at ${d} m`).toBeLessThan(2.5)
      expect(s.ride.at[1] - at[1], `at ${d} m`).toBeGreaterThan(-0.6)
      run(s, { drive: 1 }, () => false, 0.4)
      expect(refereeOf(s)!.off, `at ${d} m`).toBeNull()
    }
    expect(met).toBeGreaterThan(8)
  })

  // Regression (2026-12-30): on its way up the beetle's ball flew over the planks and the canvases in hops, came down beside whoever was on them and shoved him off: a third of all who did
  // everything right. And he stood in the middle of the beetle.
  it('never has the beetle or his ball push anybody off the planks or the canvases, nor run through him, when he goes up before him', () => {
    for (const [from, to] of [[43, 106], [165, 220]] as const) for (const gap of [4, 7, 10, 14]) {
      const p = beside(from, 0, 0.6)
      const s = create(w, { seed: gap, ride: 'wheel', at: { at: p, yaw: locate(p)!.yaw } })
      s.ride.v = 6
      step(w, s, { drive: 1 })
      Object.assign(beetleOf(s)!, { does: 'pushes', since: s.tick, at: from + gap, ball: from + gap + 3.1, v: 4.2, aside: 2.6, mine: 2.6 })
      const name = `from ${from} m, he ${gap} m ahead`
      while (locate(s.ride.at)!.d < to) {
        step(w, s, climbs(s) ?? { drive: 1 })
        const me = beetleOf(s)!
        const he = beside(me.at, me.mine)
        if (!me.up && Math.abs(s.ride.at[1] - he[1]) < 1.5) expect(Math.hypot(s.ride.at[0] - he[0], s.ride.at[2] - he[2]), name).toBeGreaterThan(1)
        expect(refereeOf(s)!.off, name).toBeFalsy()
        expect(s.tick, name).toBeLessThan(30 * 60)
      }
    }
  })

  /** Up past the tyres and the birds with the beetle before him, whose ball he pushes as long as `pushes`. */
  const behindHim = (pushes: (s: State) => boolean): { s: State; ups: number; up: number } => {
    const p = beside(110, 0, 0.6)
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: p, yaw: locate(p)!.yaw } })
    s.ride.v = 6
    step(w, s, { drive: 1 })
    const me = beetleOf(s)!
    Object.assign(me, { does: 'pushes', since: s.tick, at: 115, ball: 118.1, v: 4.2, aside: 1, mine: 1 })
    let [ups, up, was] = [0, 0, 0]
    while (locate(s.ride.at)!.d < 176) {
      step(w, s, climbs(s, pushes(s)) ?? { drive: 1 })
      if (me.up === 1 && was < 1) ups++
      up += was = me.up!
      expect(s.tick).toBeLessThan(30 * 60)
    }
    return { s, ups, up }
  }
  // Regression (2026-12-30): he promised his hat for 60 m of pushing, and only the ticks of contact counted: nobody could get more than 57.
  it('has the beetle give his hat to whoever goes with him from the tyres to the birds, and none to whoever only runs into him', () => {
    expect(behindHim(() => true).s.hats).toEqual(['top'])
    const bumps = behindHim((s) => beetleOf(s)!.helped < 3)
    expect(beetleOf(bumps.s)!.helped).toBeGreaterThan(3)
    expect(bumps.s.hats).toEqual([])
  })
  // Regression (2026-12-30): each push knocks whoever pushes off the ball a little, and at each the beetle climbed down and up again, 16 times on one way up.
  it('has the beetle stay on top of his ball as long as somebody is close behind it', () => {
    const { s, ups, up } = behindHim(() => true)
    expect(ups).toBe(1)
    expect(up / s.tick).toBeGreaterThan(0.8)
  })

  // Regression (2026-12-30): while the tyres threw somebody back the planks counted as free. He kicked, and the ball came down on whoever was just getting up there.
  it('never has the beetle\'s ball come down on whoever has just been thrown back to the start of the tyres', () => {
    const { from, half } = ACTS.find((a) => a.id === 'tyres')!
    const p = beside(from + 9, half + 2)
    for (const does of ['waits', 'kicks'] as const) {
      const s = create(w, { seed: 3, ride: 'wheel', at: { at: beside(from + 8, 0, 0.6), yaw: locate(p)!.yaw } })
      run(s, { drive: 1 }, () => false, 0.2)
      const me = beetleOf(s)!
      Object.assign(me, { does, since: s.tick - 20, at: HOLES[0]!.from - 3.1, ball: HOLES[0]!.from, v: 0, aside: 3.3, mine: 3.3 })
      Object.assign(s.ride, { at: p, lean: 0.9, leanV: 2 })
      expect(run(s, { drive: 1 }, (q) => !!refereeOf(q)!.off, 1), does).toBeLessThan(0.5)
      let [near, up] = [Infinity, 0]
      run(s, { drive: 1 }, (q) => {
        near = Math.min(near, Math.hypot(...sub(ballAt(me, trackOf(w.ways['heap.wide']!), q.tick).at, q.fall ? q.fall.him.at : q.ride.at)))
        if (!q.fall) up++
        return up > 30
      }, 6)
      expect(up, does).toBeGreaterThan(30)
      expect(near, does).toBeGreaterThan(8)
    }
  })

  // Regression (2026-12-30): tyres rolled through the ball and through him, and came out of it right before whoever was behind.
  it('lets no tyre through the beetle\'s ball', () => {
    const p = beside(100, 0, 0.6)
    const s = create(w, { seed: 3, ride: 'wheel', at: { at: p, yaw: locate(p)!.yaw } })
    run(s, {}, () => false, 8)
    const me = beetleOf(s)!
    let bounced = 0
    for (const aside of [2.6, 0.4, -1]) {
      Object.assign(me, { does: 'pushes', since: s.tick, at: 113, ball: 116.1, v: 4.2, aside, mine: aside, kick: null, up: 0 })
      run(s, {}, (q) => {
        for (const t of tyresOf(q)) {
          if (t.up !== undefined) bounced++
          else if (!t.hit && Math.abs(t.aside - me.aside) < 2) expect(Math.abs(t.d - me.ball), `${t.d} m, ball at ${me.ball}`).toBeGreaterThan(1.5)
        }
        return me.ball > 140
      }, 8)
    }
    expect(bounced).toBeGreaterThan(0)
  })

  // Regression (2026-12-30): the more he carries on his head, the higher the eye stands: with four hats and Grandma it went through the band of the tape measure, and everything was yellow.
  it('has the tape measure over the road so high that the eye passes under it, whatever he carries', () => {
    const band = lineOf(w.rails.find((r) => r.id === TAPE)!)
    const all = Array.from({ length: Math.floor(band.long) }, (_, d) => onLine(band, d).at)
    for (const hats of [0, 4, 9, 30]) {
      const p = beside(98, 0, 0.6)
      const s = create(w, { seed: 1, ride: 'wheel', at: { at: p, yaw: locate(p)!.yaw } })
      for (let i = 0; i < hats; i++) {
        s.hats.push('teapot')
        s.sway.push([0, 0])
        s.swayV.push([0, 0])
      }
      while (locate(s.ride.at, 40)!.d < 140 && s.tick < 30 * 60) {
        step(w, s, climbs(s) ?? { drive: 1 })
        if (s.tick % 6) continue
        const { at } = eyeOf(w, s)
        expect(Math.min(...all.map((p) => Math.hypot(...sub(p, at)))), `${hats} hats, ${s.tick}`).toBeGreaterThan(3)
      }
    }
  })

  // Regression (2026-12-30): with the beta's flag up the wind on the ramp still blew, and he fell off it in the middle of his cheer, under the stamps.
  it('leaves him under the flag of the beta once he is there, whatever is still held down', async () => {
    const game = await GAMES.bigCheeseBeta!()
    for (const lean of [-1, 0, 1]) {
      const p = beside(284, 0, 0.2)
      const s = create(w, { seed: 3, ride: 'wheel', at: { at: p, yaw: locate(p)!.yaw } })
      const r = (s.game = game.begin(s, w, 0)) as Rules
      Object.assign(s.ride, { at: p, v: 6 })
      while (!r.flag || s.tick < r.flag + 200) {
        const keys = { drive: 1, lean: r.flag ? lean : 0 }
        step(w, s, game.input!(r, s, w, keys))
        game.step(r, s, w, keys)
        expect(s.tick).toBeLessThan(600)
        if (r.flag) expect(s.fall, `lean ${lean}, ${s.tick - r.flag} ticks after it`).toBeNull()
      }
      expect(Math.abs(locate(s.ride.at)!.aside)).toBeLessThan(1.35)
    }
  })

  // Regression (2026-12-29): a ball that rolled him flat had not taken hold of him. Something else took him meanwhile, the ball let him go in the middle of that, and nobody watched
  // the edges of the way any more until he fell again.
  it('whoever a ball rolls flat is its own from that tick on until he pops up', () => {
    const s = create(w, { seed: 3, ride: 'wheel' })
    const o: V3 = [s.ride.at[0], s.ride.at[1] + BALL, s.ride.at[2]]
    const pressed = meets(s, o, [1, 0, 0], 6, 'ball')!
    expect(s.held).toBe('ball')
    expect(meets(s, o, [1, 0, 0], 6, 'another')).toBeNull()
    for (let i = 0; i < 600 && s.held; i++) {
      s.tick++
      if (flat(pressed, s, w, o, [1, 0, 0], i * 0.1)) break
    }
    expect(s.held).toBeNull()
    expect(s.moments.some((m) => m.kind === 'pop')).toBe(true)
  })
})

// Before the edge of the mouse pad the arrow on the great screen still goes with him, and hopped over "Empty Trash" and pressed nothing (a player, 2026-12-31).
it('presses what the arrow is on wherever it goes with him, and nothing where it does not', () => {
  const asked = (z: number): string | undefined => {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [5.5, w.solid.under(5.5, 12, z)!.y, z], yaw: Math.PI / 2 } })
    for (let i = 0; i < 160; i++) step(w, s, { jump: i > 20 && i < 40 })
    return padOf(s)?.trash.does
  }
  expect([-86, -89, -94].map(asked)).toEqual(['asks', 'asks', 'open'])
})
