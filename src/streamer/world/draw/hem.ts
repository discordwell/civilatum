// What lies along the edge of a road or a path and has a body: pieces that have broken off it, and dry blades that lean over it. How the edge itself is broken is painted (verge.ts); seen from as low as his wheel's hub
// only what stands up is there. Where they lie is worked out once from the paint of the land, a few near him are drawn, and how high the ground is they ask the ground.
import { dice } from '../../deadwatch/ending/mesh'
import { FLOORS } from '../solid/floors'
import type { Floor, V3 } from '../types'
import { seesBox, type Planes } from './eye'
import { breath, type GL, type Pass } from './gpu'
import { EARLY, FINER, type Paintwork } from './paintwork'
import { LIES } from './verge'
import type { Counted } from './still'

/** Metres on a side of the squares they are kept in, and up to how far from the eye one sees them. */
const YARD = 24, SEEN = 30
/** How many of each there are at one point of the paint on the edge, and which way over it they lie: of what lies there, on what. */
const PIECES: Readonly<Partial<Record<Floor, number>>> = { road: 0.8, stone: 0.8, dirt: 0.5, card: 0.25, paper: 0.15, grass: 0.22 }
const BLADES: Readonly<Partial<Record<Floor, number>>> = { grass: 0.8, sand: 0.3, dirt: 0.4 }
/** Numbers of one: where (x and z, in points of the paint), which way over the edge, its own number; and its colour. */
const EACH = 5

const ROUND = 8
const stone = (): number[] => {
  // A lump, its foot in the ground: three rings and a top, so that nobody counts its corners.
  const at = (ring: number, i: number): V3 => {
    const a = ((i + ring * 0.5) / ROUND) * Math.PI * 2, r = [1, 0.96, 0.62, 0][ring]!
    return [Math.cos(a) * r, [-0.25, 0.24, 0.6, 0.74][ring]!, Math.sin(a) * r]
  }
  const out: V3[] = []
  for (let i = 0; i < ROUND; i++) {
    for (const k of [0, 1]) out.push(at(k, i), at(k + 1, i), at(k, i + 1), at(k, i + 1), at(k + 1, i), at(k + 1, i + 1))
    out.push(at(2, i), at(3, 0), at(2, i + 1))
  }
  return out.flat()
}
/** Three blades, each bent once: from side to side, up, which one. */
const blades = (): number[] => [0, 1, 2].flatMap((i) => [-1, 0, i, 1, 0, i, 0.8, 0.5, i, -1, 0, i, 0.8, 0.5, i, -0.8, 0.5, i, -0.8, 0.5, i, 0.8, 0.5, i, 0, 1, i])

/** The part of the tufts' shader that knows them (tufts.ts, HEM). */
export const HEM_PLACE = `
layout(location=0) in vec3 shape_; // of a stone: a point; of a blade: from side to side, up, which one
layout(location=1) in vec4 lies;   // where on the paint, which way over the edge, its own number
layout(location=2) in vec4 dye;    // its colour
uniform bool blades;`

type Yard = { x: number; z: number; low: number; high: number; from: readonly [number, number]; n: readonly [number, number] }

export function hem(gl: GL, half: number, cell: number, height: (x: number, z: number) => number) {
  const step = cell / FINER
  // A colour as one number. (The fourth is 1: with all its bits set such a number is none, and a pale stone was blue.)
  const four = new Uint8Array([0, 0, 0, 1]), asOne = new Float32Array(four.buffer)
  let yards: Yard[] = []
  const vaos = [stone(), blades()].map((points) => ({ vao: gl.createVertexArray()!, shape: gl.createBuffer()!, list: gl.createBuffer()!, points: new Float32Array(points) }))
  return {
    /** Goes along every edge there is. */
    *lay({ wide, floors, share }: Paintwork): Generator<void> {
      const due = breath(), lists = new Map<number, [number[], number[]]>()
      const row = (j: number): void => {
        for (let i = 1; i < wide - 1; i++) {
          const k = j * wide + i
          if (share[k * 2]! >= 250) continue
          const mine = floors[k * 4 + 3]! % EARLY, a = FLOORS[mine]!
          // Which way the lower one lies: away from all that is of the upper.
          let dx = 0, dz = 0, other = -1, tint = -1
          for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            const l = k + p + q * wide, f = floors[l * 4 + 3]! % EARLY
            if (f === mine) continue
            other = f
            tint = l
            dx += p
            dz += q
          }
          if (other < 0) continue
          const b = FLOORS[other]!, up = LIES[a] > LIES[b], [over, under] = up ? [a, b] : [b, a]
          // The two sands are one, and what is of glass or under water has no edge.
          if (LIES[under] < 3 || over === 'plate' || over === 'metal' || over === 'wood') continue
          const seed = k * 3.7, long = Math.hypot(dx, dz) || 1, way = Math.atan2(up ? dz / long : -dz / long, up ? dx / long : -dx / long)
          const [x, z] = [i * step - half, j * step - half], yard = Math.floor((z + half) / YARD) * 4096 + Math.floor((x + half) / YARD)
          let list = lists.get(yard)
          if (!list) lists.set(yard, list = [[], []])
          const put = (kind: 0 | 1, much: number, out: number, salt: number, from: number): void => {
            for (let n = 0; n < Math.ceil(much); n++) {
              if (dice(seed + salt + n * 5) >= much) continue
              // Away from the edge, most of them near it; and a little along it.
              const off = out * (dice(seed + salt + 1 + n * 5) ** 1.6 * 1.5 - 0.1), aside = (dice(seed + salt + 2 + n * 5) - 0.5) * 1.4
              for (let e = 0; e < 3; e++) four[e] = floors[from * 4 + e]!
              list![kind].push(i + (Math.cos(way) * off - Math.sin(way) * aside), j + (Math.sin(way) * off + Math.cos(way) * aside), way, dice(seed + salt + 3 + n * 5), asOne[0]!)
            }
          }
          put(0, PIECES[over] ?? 0.1, 1.4, 11, up ? k : tint)
          // Dry ones on sand and earth; those of a lawn are its own.
          put(1, BLADES[under] ?? BLADES[over] ?? 0, 0.35, 47, FLOORS[floors[(up ? tint : k) * 4 + 3]! % EARLY] === 'grass' ? (up ? tint : k) : over === 'grass' ? (up ? k : tint) : up ? tint : k)
        }
      }
      for (let j = 1; j < wide - 1; j++) {
        row(j)
        if (due()) yield
      }
      const all: [number[], number[]] = [[], []]
      yards = [...lists].map(([key, list]) => {
        const x = (key % 4096) * YARD - half, z = Math.floor(key / 4096) * YARD - half, from = all.map((a) => a.length / EACH) as unknown as readonly [number, number]
        let low = Infinity, high = -Infinity
        for (let b = 0; b <= 4; b++) for (let a = 0; a <= 4; a++) {
          const y = height(x + (a * YARD) / 4, z + (b * YARD) / 4)
          if (y === y) [low, high] = [Math.min(low, y), Math.max(high, y)]
        }
        for (const kind of [0, 1] as const) for (const v of list[kind]) all[kind].push(v)
        return { x, z, low: low - 1.5, high: high + 1.5, from, n: list.map((l) => l.length / EACH) as unknown as readonly [number, number] }
      })
      yield
      vaos.forEach(({ vao, shape, list, points }, kind) => {
        gl.bindVertexArray(vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, shape)
        gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
        gl.enableVertexAttribArray(0)
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0)
        gl.bindBuffer(gl.ARRAY_BUFFER, list)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all[kind]!), gl.STATIC_DRAW)
        for (const at of [1, 2]) {
          gl.enableVertexAttribArray(at)
          gl.vertexAttribDivisor(at, 1)
        }
        gl.bindVertexArray(null)
      })
    },
    draw(p: Pass, see: Planes, eye: V3, cost: Counted): void {
      for (const kind of [0, 1] as const) {
        const { vao, list, points } = vaos[kind]!
        let begun = false
        for (const y of yards) {
          if (!y.n[kind] || Math.hypot(Math.max(y.x - eye[0], 0, eye[0] - y.x - YARD), Math.max(y.z - eye[2], 0, eye[2] - y.z - YARD)) > SEEN) continue
          if (!seesBox(see, [y.x, y.low, y.z], [y.x + YARD, y.high, y.z + YARD])) continue
          if (!begun) {
            gl.bindVertexArray(vao)
            gl.bindBuffer(gl.ARRAY_BUFFER, list)
            p.int('blades', kind)
            begun = true
          }
          gl.vertexAttribPointer(1, 4, gl.FLOAT, false, EACH * 4, y.from[kind] * EACH * 4)
          gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, EACH * 4, y.from[kind] * EACH * 4 + 16)
          gl.drawArraysInstanced(gl.TRIANGLES, 0, points.length / 3, y.n[kind])
          cost.triangles += (points.length / 9) * y.n[kind]
          cost.calls++
        }
      }
      gl.bindVertexArray(null)
    },
    dispose(): void {
      for (const { vao, shape, list } of vaos) {
        gl.deleteVertexArray(vao)
        gl.deleteBuffer(shape)
        gl.deleteBuffer(list)
      }
    },
  }
}
