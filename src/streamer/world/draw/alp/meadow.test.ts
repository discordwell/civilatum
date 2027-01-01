import { expect, it } from 'vitest'
import { CORNER, HANGS, PART, Plant } from '../../alp/flora/leafage'
import { FLOWERS } from '../../alp/flora/sown'
import { ALL } from '../../alp/flora/stands'
import { PLACED } from './blades'
import { BLOOM, reach } from './meadow'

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
