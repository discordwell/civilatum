import { MARCH } from './alp/sea'
import { expect, it } from 'vitest'
import { FAMILIES } from './alp/families'
import { kept, LOWER, reached, written } from './written'

// A graphics card hands the lower half of a program sixteen pictures, and WebGL promises no more. Everybody's pieces come together in one program, so one more picture in any of them, or a table with a hole in it,
// ends the whole world for everybody, and nobody sees it in his own branch: on 2027-01-01 the ground of the alp read seventeen. Here the programs are only written down, by a card that there is not.
/** The pictures it reads there. */
function pictures(src: string): string[] {
  const t = kept(src), all = [...t.matchAll(/uniform\s+(?:highp\s+|mediump\s+)?[iu]?sampler\w+\s+([^;]+);/g)].flatMap((m) => m[1]!.split(',').map((n) => n.trim()))
  const used = new Set<string>()
  for (const body of reached(t).values()) for (const [w] of body.matchAll(/[A-Za-z_]\w*/g)) if (all.includes(w)) used.add(w)
  return [...used]
}
it.each(['trash', '1985', 'card', 'toy', 'sunset', 'storm', 'grey', 'alp'])('no program of the style %s reads more pictures than a card has', (style) => {
  const all = written(style)
  expect(all.length).toBeGreaterThan(8)
  for (const p of all) {
    const read = pictures(p.find((s) => s.type === LOWER)!.src)
    expect(read.length, read.join(' ')).toBeLessThanOrEqual(16)
  }
})
// The families of stuffs are drawn without asking whether a point of them is there, and the card paints only what is in front (alp/families.ts). One `discard` in reach of such a program and it paints the whole hut behind its
// front wall too. What leaves points out in time, for the mixing of pictures, had come into it by way of the garden's leaves, and nobody would have seen it (2027-01-01).
it('no family of stuffs leaves out a point', () => {
  const firm = written('alp').map((p) => p.find((s) => s.type === LOWER)!.src).flatMap((src) => { const of = Number(/#define OF (\d+)/.exec(src)?.[1] ?? 0); return of && !/#define WAY\b/.test(src) ? [src] : [] })
  expect(firm.length).toBe(FAMILIES.length)
  for (const src of firm) expect([...reached(kept(src))].filter(([, body]) => /\bdiscard\b/.test(body)).map(([name]) => name)).toEqual([])
})

// What the clouds are spared behind a thing is painted in one pale colour. Between the trunks of the wood that hung in the sky in strips, for it was asked before anybody knew whether there can be a cloud there (2027-01-01).
it('whether something covered the clouds is asked only where there can be any', () => {
  const main = MARCH.slice(MARCH.indexOf('void main()'))
  expect(main.indexOf('if(covered(')).toBeGreaterThan(main.indexOf('return;'))
  // Nor is anything taken for covered that was beyond the edge of the picture before.
  expect(MARCH).toMatch(/if\(q\.x<0\.[^\n]*\) return false;/)
})

// The helper for what goes thin stood in every program of the scene, and three of them called it. Nobody saw anything, but the word alone had the card paint whatever lies behind something else as well: a quarter of every picture (the owner's Mac, 2027-01-02).
it.each(['alp', 'trash'])('no program of %s has the word with which it could leave a point out, unless it gets there', (style) => {
  const idle = written(style).flatMap((halves) => {
    const src = halves.find((h) => h.type === LOWER)?.src ?? '', all = kept(src), word = /\bdiscard\b/
    return !word.test(all) || [...reached(all).values()].some((body) => word.test(body)) ? [] : [[...src.matchAll(/^#define (\w+(?: [1-9]\d*)?)$/gm)].map((m) => m[1]).join(' ')]
  })
  expect(idle).toEqual([])
})
