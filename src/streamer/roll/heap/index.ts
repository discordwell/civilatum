import { dot, FLOATS, hex, rod, Sink, sub, type V3 } from '../../deadwatch/ending/mesh'
import { away } from '../catch'
import { gapAt, sectionAt } from '../course'
import { TAU } from '../math'
import { spotAt } from '../model'
import { create } from '../state'
import type { Course, Look, SectionId, Shot, State, ThingKind } from '../types'
import { lying, plainFlank, type Draw, type Part } from './draw'
import { family } from './family'
import { grey } from './grey'
import { plate } from './plate'
import { ramps } from './ramps'
import { road } from './road'
import { storm } from './storm'
import { tower } from './tower'
import { trail } from './trail'

// The Heap: the still part of it once for each course, cut into pieces that are drawn when they are in the picture, and
// what moves on it every frame. One file a section; the plain boxes in them are there to be replaced.

const PARTS: Record<SectionId, Part> = { grey, plate, trail, road, ramps, family, storm, tower }
const DRAWS = Object.assign({}, ...Object.values(PARTS).map((p) => p.things)) as Partial<Record<ThingKind, Draw>>
const raw = plainFlank([0xa4a8ad, 0xb2b6ba, 0x9a9ea3])

/** An open wire wastebasket: that is what the mountain is. */
function basket(m: Sink, c: Course) {
  const out = c.shape.rad(0) + 4.6
  const ring = (r: number, y: number): V3[] => Array.from({ length: 49 }, (_, i) => spotAt([(i / 48) * TAU, r, y]))
  const wire = hex(0x7a8598)
  for (const [r, y, k] of [[out, -0.9, 0.24], [out - 0.8, -4.2, 0.1], [out - 1.7, -7.6, 0.14]]) {
    const o = ring(r, y)
    for (let i = 0; i < 48; i++) rod(m, o[i], o[i + 1], k, wire, 0, 6)
  }
  for (let i = 0; i < 72; i++) for (const lean of [-0.06, 0.06]) {
    const a = (i / 72) * TAU
    rod(m, spotAt([a, out, -0.9]), spotAt([a + lean, out - 1.7, -7.6]), 0.055, wire, 0, 4)
  }
}

interface Piece { from: number; to: number; low: number; high: number; middle: V3 }

export function heap(c: Course) {
  const m = new Sink()
  const pieces: Piece[] = []
  const blank = create({ course: c.id })
  const cut = (make: () => void) => {
    const from = m.n
    make()
    if (m.n === from) return
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity]
    for (let i = from; i < m.n; i += FLOATS) for (const k of [0, 1, 2]) {
      low[k] = Math.min(low[k], m.data[i + k])
      high[k] = Math.max(high[k], m.data[i + k])
    }
    const middle: V3 = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2, (low[2] + high[2]) / 2]
    pieces.push({ from: from / FLOATS, to: m.n / FLOATS, low: low[1], high: high[1], middle })
  }
  if (c.id !== 'test') cut(() => basket(m, c))
  let i = 0
  for (let j = 1; j < c.floor.length; j++) {
    // Beyond a step the way begins on top of it.
    const a = c.floor[j - 1][0] + (c.steps.some(([x]) => x === c.floor[j - 1][0]) ? 1e-3 : 0)
    const b = c.floor[j][0]
    const n = Math.ceil(b - a)
    if (n > 0) cut(() => {
      for (let k = 0; k < n; k++) {
        const [x, end] = [a + ((b - a) * k) / n, k === n - 1 ? b : a + ((b - a) * (k + 1)) / n]
        const part = PARTS[sectionAt(c, (x + end) / 2).id]
        const built = end <= c.built
        for (let q = Math.ceil(x); q < end; q++) (built ? part.flank : c.id === 'test' ? part.flank : raw)(m, c, q)
        if (!gapAt(c, (x + end) / 2)) (built ? part : grey).way(m, c, x, end, i++)
      }
    })
  }
  for (const id of new Set(c.sections.map((s) => s.id))) cut(() => PARTS[id].set?.(m, c))
  c.things.forEach((t, n) => {
    const d = DRAWS[t.kind]
    if (d?.still && t.x < c.built) cut(() => d.draw(m, lying(c, t.x + t.long / 2, 0, t.z), t, blank.things[n], blank, {}))
  })

  return {
    mesh: m,
    /** The runs of corners that can be in this picture: between its lowest and highest metre, and not lost in the mist. */
    seen(shot: Shot): [number, number][] {
      const [low, high] = [shot.aim[1] - shot.size * 0.95, shot.aim[1] + shot.size * 1.15]
      const runs: [number, number][] = []
      for (const p of pieces) {
        if (p.high < low - 3 || p.low > high + 3 || dot(sub(shot.aim, p.middle), shot.eye) > shot.size * 2.4) continue
        const last = runs[runs.length - 1]
        if (last && last[1] === p.from) last[1] = p.to
        else runs.push([p.from, p.to])
      }
      return runs
    },
    /** What moves, where it can be seen, and what lies over it all. */
    live(into: Sink, over: Sink, s: State, look: Look, shot: Shot) {
      c.things.forEach((t, n) => {
        const d = DRAWS[t.kind]
        if (!d || d.still || t.x > c.built || away(s, t.kind)) return
        const f = lying(c, t.x + t.long / 2, 0, t.z)
        const far = shot.size * 1.3 + 6
        if (Math.abs(f.o[1] - shot.aim[1]) >= far) return
        d.draw(into, f, t, s.things[n], s, look)
        d.over?.(over, f, t, s.things[n], s)
      })
    },
  }
}
