import { add, hex, mix3, mul, Sink, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { puff } from '../../../roll/props/kit'
import { NOTES } from '../../noise/tune'
import { say } from '../../ride/moments'
import { clamp } from '../../ride/tuning'
import { smalls } from '../../things'
import { STUFF, type Shot, type Site } from '../../types'
import { flat } from '../first/feet'

// Four things that are too large to fly off, or do something by themselves: a mug, spectacles in the sun, headphones that somebody has not switched off, and the one computer mouse.

const DARK = 60 * 9
const far = new Map<string, Sink>()
/** Plain from where the thing itself says that nobody sees it (things/small/made.ts): 0.06 ms at most that the fine form costs. */
function stands(sink: Sink, name: string, f: Frame, shot: Shot): void {
  const t = smalls[name]!
  if (Math.hypot(f.o[0] - shot.at[0], f.o[1] - shot.at[1], f.o[2] - shot.at[2]) < t.plain!) return t.pose(sink, f, {})
  let part = far.get(name)
  if (!part) {
    t.far!(part = new Sink())
    far.set(name, part)
  }
  stamp(sink, part, f)
}
/** He runs into it: it rings like a bell, a note higher each time, and what is left in it slops over. */
export function mug(site: Site, x: number, z: number, yaw: number, y = site.land(x, z) || 0): void {
  const o: V3 = [x, y, z]
  site.actor<{ rings: number; n: number }>({
    id: `bit-mug-${Math.round(x)}-${Math.round(z)}`, at: o, wakes: 40, seen: 130,
    begin: () => ({ rings: -1e6, n: 0 }),
    step() {},
    body: () => [{ shape: 'post', f: turned([x, y + 0.8, z], yaw), half: [0.7, 0.8, 0.7], floor: 'stone', bounce: 0.35 }],
    hit(me, _i, hard, s) {
      if (hard < 1.2 || s.tick - me.rings < 20) return
      me.rings = s.tick
      say(s, 'note', 2, o, clamp(hard / 6), `bell:${[60, 64, 67, 72][me.n++ % 4]}`)
      say(s, 'knock', 1, o, clamp(hard / 8), 'pot')
      const a = Math.atan2(z - s.ride.at[2], x - s.ride.at[0])
      ;(s.slick ??= []).push({ at: [x + Math.cos(a) * 1.5, y, z + Math.sin(a) * 1.5], r: 0.9, grip: 0.55, till: s.tick + DARK })
    },
    heard(me, s) {
      // It hums along.
      me.rings = s.tick
      say(s, 'note', 1, o, 0.5, `bell:${[60, 64, 67, 72][me.n % 4]}`)
    },
    draw(me, sink, s, shot) {
      const k = Math.exp(-(s.tick - me.rings) * 0.05), a = s.tick - me.rings
      stands(sink, 'mug', turned([x, y, z], yaw, 0.09 * k * Math.sin(a * 1.1), 0.09 * k * Math.cos(a * 1.3)), shot)
      if (a > 0 && a < 26) for (let i = 0; i < 6; i++) {
        const u = a / 26, b = i * 1.05 + me.n
        puff(sink, turned([x + Math.cos(b) * (0.5 + u * 1.2), y + 1.6 + 3 * u * (1 - u) * 1.4 - u * 1.5, z + Math.sin(b) * (0.5 + u * 1.2)], 0), [0.09, 0.09, 0.09], tea, 7, STUFF.gloss)
      }
    },
  })
}
const tea = hex(0x8a4d22), paper = hex(0xe3bf3f), burnt = hex(0x2a201c), smoke = hex(0xd8d2ca), hot = hex(0xffe9b0)

/** The sun goes through them, and behind them it has been burning a hole into somebody's note for a while. When he is in the light it stops. */
export function spectacles(site: Site, x: number, z: number, yaw: number, y = site.land(x, z) || 0): void {
  const f = turned([x, y + 0.02, z], yaw), at = (a: number, b: number, h = 0): V3 => [x + f.x[0] * a + f.z[0] * b, y + h, z + f.x[2] * a + f.z[2] * b]
  // Morning light comes from the east: the note lies to the west of them.
  const spot = at(-2.5, 0.35)
  site.actor<{ burns: number; told: number }>({
    id: `bit-specs-${Math.round(x)}-${Math.round(z)}`, at: [x, y, z], wakes: 45, seen: 60,
    begin: () => ({ burns: 0.25, told: 0 }),
    step(me, s) {
      const day = (s.night ?? 0) < 0.4, inLight = flat(s.ride.at, spot) < 2.6
      if (!day || inLight) return
      me.burns += 1 / 60 / 26
      if (flat(s.ride.at, spot) < 15 && s.tick - me.told > 240) {
        me.told = s.tick
        say(s, 'hiss', 2, spot, 0.5)
      }
      // Through it is, and there is a new note.
      if (me.burns > 1.25) me.burns = 0
    },
    draw(me, sink, s, shot) {
      if (flat(spot, shot.at) > 55) return
      stands(sink, 'spectacles', f, shot)
      const k = clamp(me.burns * 4), r = 0.09 + 0.4 * clamp(me.burns), n = 14, lit = (s.night ?? 0) < 0.4 && flat(s.ride.at, spot) > 2.6
      stands(sink, 'noteFix', turned([spot[0], y + 0.03, spot[2]], yaw + 0.4), shot)
      const ringed = (q: number, h: number, c: typeof tea, stuff: number): void => {
        sink.room(n * 3)
        for (let i = 0; i < n; i++) for (const p of [[0, 0], [Math.cos(((i + 1) / n) * 6.2832) * q, Math.sin(((i + 1) / n) * 6.2832) * q], [Math.cos((i / n) * 6.2832) * q, Math.sin((i / n) * 6.2832) * q]] as const)
          sink.corner(spot[0] + p[0] * (1 + 0.1 * Math.sin(i * 2)), y + h, spot[2] + p[1], 0, 1, 0, c, stuff)
      }
      ringed(r * 1.25 * k, 0.075, mix3(paper, burnt, 0.6), STUFF.matt)
      ringed(r * k, 0.082, burnt, STUFF.matt)
      if (lit) ringed(0.07, 0.09, mul(hot, 1.6), STUFF.glow)
      if (lit) for (let i = 0; i < 5; i++) {
        const u = (s.tick / 110 + i / 5) % 1, w = 0.08 + 0.2 * u
        puff(sink, turned(add(spot, [Math.sin(u * 5 + i) * 0.25 * u, 0.15 + u * 2.6, Math.cos(u * 4 + i * 2) * 0.2 * u]), 0), [w * (1 - u), w * (1 - u), w * (1 - u)], smoke, 8)
      }
    },
  })
}

/** Still playing. They hop to it, and whoever is near rolls to the time. */
export function headphones(site: Site, x: number, z: number, yaw: number, y = site.land(x, z) || 0): void {
  const o: V3 = [x, y, z], BEAT = 22
  site.actor<{ n: number }>({
    id: `bit-phones-${Math.round(x)}-${Math.round(z)}`, at: o, wakes: 30, seen: 110,
    begin: () => ({ n: 0 }),
    step(me, s) {
      if (s.tick % BEAT || flat(s.ride.at, o) > 17) return
      me.n++
      say(s, 'note', 1, o, 0.42, `bar:${NOTES[me.n % NOTES.length]! - 12}`)
    },
    draw(_me, sink, s, shot) {
      const near = flat(s.ride.at, o) < 17, u = (s.tick % BEAT) / BEAT
      stands(sink, 'headphones', turned([x, y + (near ? Math.sin(u * Math.PI) * 0.16 : 0), z], yaw, 0, near ? 0.05 * Math.sin((s.tick / BEAT) * Math.PI) : 0), shot)
    },
  })
}

/** There is only one on the island. It lies on its back. He stops beside it, looks at it, and looks at you. */
export function deadMouse(site: Site, x: number, z: number, yaw: number, y = site.land(x, z) || 0): void {
  const o: V3 = [x, y, z]
  site.actor<{ seen: number; lit: number }>({
    id: 'bit-mouse', at: o, wakes: 40, seen: 110,
    begin: () => ({ seen: 0, lit: -1e6 }),
    step(me, s) {
      const far = flat(s.ride.at, o), r = s.ride
      if (far > 30) me.seen = 0
      if (far < 7 && !me.seen && !s.fall && !s.held && !s.act && r.kind === 'wheel' && !r.air) {
        me.seen = s.tick
        me.lit = s.tick + 50
        s.act = { kind: 'where', tick: s.tick }
        say(s, 'gasp', 2, r.at, 0.6)
      }
      if (me.seen && s.act?.kind === 'where' && s.tick - s.act.tick > 110 && s.act.tick === me.seen) s.act = null
      // One last blink.
      if (s.tick === me.lit) say(s, 'beep', 1, o, 0.3)
    },
    heard(me, s) { me.lit = s.tick + 20 },
    draw(me, sink, s, shot) {
      stands(sink, 'computerMouse', turned(o, yaw), shot)
      const a = s.tick - me.lit, on = a >= 0 && a < 34 ? 1 - a / 34 : 0
      if (on) puff(sink, turned([x, y + 0.6, z], 0), [0.16, 0.05, 0.16], mul(hex(0xff3a2a), 0.6 + 1.6 * on), 12, STUFF.glow)
    },
  })
}
