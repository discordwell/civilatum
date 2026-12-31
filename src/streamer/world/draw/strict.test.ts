import { expect, it } from 'vitest'

// Everybody's shaders, as they are written, and on the alp his and the brook's. This Mac forgives what another machine's driver need not: of a `smoothstep` whose edges run backwards GLSL says nothing at all.
const files = import.meta.glob<string>(['./*.ts', './alp/{he,coat,wheel,stuck,water}.ts', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true })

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
