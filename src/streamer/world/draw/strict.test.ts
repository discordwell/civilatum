import { expect, it } from 'vitest'
import { SLOTS } from './slots'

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

it('nobody lays a picture of his own where a shadow is read as metres: a sampler lies there that lets nothing repeat', () => {
  // The crowns of the far wood had been laid there as 11: a dark smear in the game, and right wherever they were tried out (2027-01-01).
  const wrong = Object.entries(files).flatMap(([file, text]) => [...text.matchAll(/bindTexture\(gl, (\d+)\b/g)]
    .filter(([, n]) => Number(n) === SLOTS.metres).map((m) => `${file}:${text.slice(0, m.index).split('\n').length} ${m[0]}`))
  expect(wrong).toEqual([])
})

it('no two pictures that one shader may read at once lie in the same slot', () => {
  // What grows where and the tiles of stone and earth both had 15: whoever was laid last was read for both, and every path and every bare yard was green (2027-01-01).
  // 0 to 3 are the marks and the shadows, 12 is the world from above (paint.ts).
  const slots = [0, 1, 2, 3, 12, ...Object.values(SLOTS)]
  expect(new Set(slots).size).toBe(slots.length)
})

it('nothing is put into a shader behind a comment: where comments go, it goes with them', () => {
  // The cheese's own page leaves the comments of its shaders out (vite.config.ts, bareShaders). The lanterns' numbers had stood behind one, and there half of the alp was not drawn (2027-01-02).
  const wrong = Object.entries(files).flatMap(([file, text]) => [...text.matchAll(/^[^\n]*\/\/[^\n`]*\$\{[A-Z][A-Z_\d]+\}[ \t]*`?$/gm)].map((m) => `${file}:${text.slice(0, m.index).split('\n').length}`))
  expect(wrong).toEqual([])
})

it('whoever is lit by lamplight on the alp has asked first which flames are there', () => {
  // The snow on his wheel had come after the lanterns had become flames, and lay blue in the middle of their gold (2027-01-02).
  const wrong = Object.entries(files).filter(([file, text]) => file.startsWith('./alp/') && text.includes('void main(') && /\b(lamplight|lanterned|lampshine)\(/.test(text) && !text.includes('flamesAt(P)')).map(([file]) => file)
  expect(wrong).toEqual([])
})
