import { expect, it } from 'vitest'

// Everybody's shaders, as they are written, and those of the alp. This Mac forgives what another machine's driver need not: of a `smoothstep` whose edges run backwards GLSL says nothing at all.
const files = import.meta.glob<string>(['./*.ts', './alp/**/*.ts', '!./**/*.test.ts', '!./**/*.check.ts'], { query: '?raw', import: 'default', eager: true })

it('no smoothstep in a shader has its upper edge first: write 1.-smoothstep(low,high,x)', () => {
  const wrong = Object.entries(files).flatMap(([file, text]) => [...text.matchAll(/smoothstep\((-?[\d.]+),(-?[\d.]+),/g)]
    .filter(([, a, b]) => Number(a) > Number(b)).map((m) => `${file}:${text.slice(0, m.index).split('\n').length} ${m[0]}`))
  expect(Object.keys(files).length).toBeGreaterThan(20)
  expect(wrong).toEqual([])
})

it('nobody lays a picture into a slot, or tells a program a whole number, past gpu.ts: it remembers what lies there, and would not lay it there again', () => {
  const wrong = Object.entries(files).flatMap(([file, text]) => (file === './gpu.ts' ? [] : [...text.matchAll(/gl\.(bindTexture|activeTexture|uniform1i)\(/g)]
    .map((m) => `${file}:${text.slice(0, m.index).split('\n').length} ${m[0]} take bindTexture, openTexture or Pass.int`)))
  expect(wrong).toEqual([])
})

it('no two pictures that the ground or a thing of the alp reads at once lie in the same slot', () => {
  // The growth map and the tiles of stone and earth both had 15: whoever was bound last was read for both, and every path and every bare yard was green (2027-01-01).
  const slots = Object.values(files).flatMap((text) => [...text.matchAll(/\b(METRES|RELIEF|ALPINE|FLORA|LAPS|WOODY) = (\d+)/g)].map(([, name, n]) => [name!, Number(n)] as const))
  expect(slots.map(([name]) => name).sort()).toEqual(['ALPINE', 'FLORA', 'LAPS', 'METRES', 'RELIEF', 'WOODY'])
  // 0 to 3 are the marks and the shadows, 12 is the world from above (paint.ts).
  expect(new Set([0, 1, 2, 3, 12, ...slots.map(([, n]) => n)]).size).toBe(5 + slots.length)
})
