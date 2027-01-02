import { expect, it } from 'vitest'
import { CORNER, HANGS, PART, Plant } from '../../alp/flora/leafage'
import { FLOWERS } from '../../alp/flora/sown'
import { ALL } from '../../alp/flora/stands'
import { game } from '../../games/alp'
import { buildNow } from '../../land/build'
import { heightAt } from '../../solid'
import type { Eye, State, V3 } from '../../types'
import type { Cover } from '../cover'
import { viewOf } from '../eye'
import type { GL } from '../gpu'
import { BLADE_VERTEX, ordered, PLACED } from './blades'
import { BLOOM, meadow, reach } from './meadow'

/** A small function out of a shader, as it is written there, for numbers only. */
const shaders = (name: string, text: string) => {
  const [, takes, body] = new RegExp(`float ${name}\\(([^)]*)\\)\\{([\\s\\S]*?)\\n\\}`).exec(text)!
  const js = `const mix=(a,b,u)=>a+(b-a)*u,step=(a,x)=>+(x>=a),smoothstep=(a,b,x)=>{const u=Math.min(1,Math.max(0,(x-a)/(b-a)));return u*u*(3-2*u)};${body!.replace(/\bfloat /g, 'const ')}`
  return new Function('ring', ...takes!.split(',').map((t) => t.trim().split(' ')[1]!), js) as (ring: { y: number; z: number; w: number }, ...v: number[]) => number
}

it('a flower stands at every distance, and in one net only: none goes into the ground between two of them', () => {
  // Regression (2027-01-01): the near net had shrunk away at three quarters of its reach, and the next one began to grow beyond that. Every flower one rode past sank into the turf for a metre or three and came up again.
  const handed = shaders('handed', PLACED), wrong: string[] = []
  for (const [level, { near }] of BLOOM.entries()) for (const [n, { id }] of ALL.entries()) {
    const rings = ([0, 1, 2] as const).map((i) => { const [y, z] = reach(n, i, near); return { y, z, w: +(i === 2) } }).filter(({ z }) => z), last = rings.at(-1)!
    for (const own of [0, 0.3, 0.7, 1]) for (let d = 0.05; d < last.z * 0.6; d += 0.05) {
      const sum = rings.reduce((a, ring) => a + handed(ring, d, own), 0)
      if (sum !== 1) { wrong.push(`${id} at ${d.toFixed(2)} m, level ${level}: ${sum} of it`); break }
    }
  }
  expect(wrong).toEqual([])
})

it('what sits at the end of a branch knows how high that lifts it, as the branch does: near the lens both are shorter', () => {
  // Regression (2027-01-01): the stalk was let down before the lens and the bud on its branch was not, and hung in the air before the poppy it belongs to.
  const wrong: string[] = []
  for (const { id, draw } of ALL.slice(0, FLOWERS.length)) for (const near of [0, 1, 2] as const) {
    const p = new Plant(), heads = new Map<number, number>()
    draw(p, near)
    for (let o = 0; o < p.data.length; o += CORNER) {
      const [y, at, what] = [p.data[o + 1]!, p.data[o + 3]!, p.data[o + 7]!], lifts = (what % 1) * HANGS * 2
      if (at < 1.5 && ([PART.bell, PART.gloss, PART.silk, PART.petal] as number[]).includes(Math.floor(what)) && y > 0.3 && !lifts) heads.set(at, y)
    }
    for (const [at, y] of heads) wrong.push(`${id}, net ${near}: something ${y.toFixed(2)} m over its stalk at ${at}, and it does not know`)
  }
  expect(wrong).toEqual([])
})

/** A card that only remembers which tufts of turf it was given: the ring they are of, and the square each stands in. */
function remembers() {
  const given: string[][] = []
  let ring = [0, 0, 0, 0]
  const own: Record<string, unknown> = {
    getUniformLocation: (_: unknown, name: string) => name, getProgramParameter: () => true, getShaderParameter: () => true,
    uniform4f: (at: string, ...v: number[]) => { if (at === 'ring') ring = v },
    bufferData: (_: number, data: unknown, _how: number, _from?: number, n?: number) => { if (data instanceof Int16Array) for (let i = 0; i < n!; i += 2) given.at(-1)!.push(`${ring[3]} ${data[i]} ${data[i + 1]} ${ring[0]}`) },
  }
  const gl = new Proxy({}, { get: (_, k) => own[String(k)] ?? (/^[A-Z0-9_]+$/.test(String(k)) ? 1 : () => ({})) }) as unknown as GL
  return { gl, given }
}

// Regression (two art directors, 2027-01-02): on a card that got warm the meadow went while he rode through it, and a pale floor with single tufts was left.
it('a weaker machine has every tuft within three wheels of him, and far off less of the same meadow and nothing else', () => {
  const w = buildNow({ ...game.map, places: game.map.places.filter((p) => p.id === 'edge') }), [x, , z] = w.spots['edge.view']!.at, him: V3 = [x, heightAt(w.land, x, z), z], lens: V3 = [x + 2, him[1] + 4, z + 9.2]
  const view = viewOf({ at: lens, aim: [x, him[1] + 2, z], up: [0, 1, 0], wide: 0.95 } as unknown as Eye, 16 / 9), cover = { depth: null, at: [0, 0, 35, 0] } as unknown as Cover, { gl, given } = remembers(), it_ = meadow(gl)
  for (const level of [0, 1, 2, 3]) {
    given.push([])
    it_.follow(w, { cast: {}, tick: 0, ride: { at: him, air: 0 } } as unknown as State)
    it_.shade(w, () => {}, view, [0.7, 0.3, 0.6], level, cover, { triangles: 0, calls: 0 }, true)
    it_.draw(w, () => {}, view, level, cover, { triangles: 0, calls: 0 }, () => {})
  }
  const near = (tuft: string): boolean => { const [, a, b, apart] = tuft.split(' ').map(Number) as [number, number, number, number]; return Math.hypot((a + 0.5) * apart - him[0], (b + 0.5) * apart - him[2]) < 7.8 }
  const best = new Set(given[0]), round = given[0]!.filter(near)
  expect(round.length).toBeGreaterThan(500)
  for (const level of [1, 2, 3]) {
    const mine = new Set(given[level])
    expect([level, round.filter((t) => !mine.has(t)).length, given[level]!.filter((t) => !best.has(t)).length]).toEqual([level, 0, 0])
    expect(mine.size).toBeLessThan(best.size)
  }
})

it('the card and we agree which tufts go first', () => {
  const body = /float order\(ivec3 c\)\{([\s\S]*?)\n\}/.exec(BLADE_VERTEX)![1]!.replace('uint h=', 'let h=').replace(/uint\((c\.[xyz])\*(\d+)\)/g, 'Math.imul($1,$2)').replace(/h\*=(\d+)u;/g, 'h=Math.imul(h,$1);').replace(/>>/g, '>>>').replace(/(\d)u\b/g, '$1').replace('float(', 'Number(')
  const order = new Function('c', body) as (c: { x: number; y: number; z: number }) => number
  for (let i = 0; i < 400; i++) { const [x, y, z] = [(i * 7919) % 1501 - 750, (i * 104729) % 1301 - 650, i % 6]; expect(order({ x, y, z })).toBe(ordered(x, y, z)) }
})
