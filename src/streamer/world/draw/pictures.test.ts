import { MARCH } from './alp/sea'
import { expect, it } from 'vitest'
import { FAMILIES } from './alp/families'
import { kit } from './kit'

// A graphics card hands the lower half of a program sixteen pictures, and WebGL promises no more. Everybody's pieces come together in one program, so one more picture in any of them, or a table with a hole in it,
// ends the whole world for everybody, and nobody sees it in his own branch: on 2027-01-01 the ground of the alp read seventeen. Here the programs are only written down, by a card that there is not.
interface Half { type: number; src: string }
const LOWER = 2
function written(style: string): Half[][] {
  const all: Half[][] = []
  const known: Record<string, unknown> = {
    VERTEX_SHADER: 1, FRAGMENT_SHADER: LOWER, FRAMEBUFFER_COMPLETE: 1, drawingBufferWidth: 64, drawingBufferHeight: 64, canvas: { width: 64, height: 64 },
    createProgram: () => { const p: Half[] = []; all.push(p); return p }, createShader: (type: number) => ({ type, src: '' }), shaderSource: (s: Half, src: string) => { s.src = src }, attachShader: (p: Half[], s: Half) => { p.push(s) },
    getExtension: () => null, getParameter: () => 16384, getError: () => 0, getProgramParameter: () => true, getUniformBlockIndex: () => 0, isContextLost: () => false, checkFramebufferStatus: () => 1,
  }
  const gl = new Proxy(known, { get: (t, k) => (k in t ? t[k as string] : /^[A-Z\d_]+$/.test(String(k)) ? 0 : () => ({})) }) as unknown as WebGL2RenderingContext
  const k = kit(gl)
  all.length = 0
  k.style(style as never)
  return all
}
/** What is left of it after its `#if`s: there are only names, whole numbers, `&&`, `||` and `!` in them. */
function kept(src: string): string {
  const names = new Map<string, string>(), out: string[] = [], on: { now: boolean; had: boolean }[] = []
  const holds = (e: string): boolean => {
    let x = e.replace(/\/\/.*/, '').replace(/defined\s*\(?\s*(\w+)\s*\)?/g, (_, n: string) => (names.has(n) ? '1' : '0'))
    for (let i = 0; i < 4; i++) x = x.replace(/[A-Za-z_]\w*/g, (n) => names.get(n)?.trim() || '0')
    return !!Function(`return (${x})`)()
  }
  for (const line of src.replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n')) {
    const [, word, rest = ''] = /^\s*#\s*(\w+)\s*(.*)$/.exec(line) ?? [], now = on.every((o) => o.now), last = on.at(-1)!
    if (word === 'if' || word === 'ifdef' || word === 'ifndef') { const v = word === 'if' ? holds(rest) : names.has(rest.trim()) === (word === 'ifdef'); on.push({ now: v, had: v }) }
    else if (word === 'elif' || word === 'else') { last.now = !last.had && (word === 'else' || holds(rest)); last.had ||= last.now }
    else if (word === 'endif') on.pop()
    else if (now && word === 'define') { const [, n, args, as] = /^(\w+)(\([^)]*\))?\s*(.*)$/.exec(rest)!; names.set(n!, args ? '1' : as!); out.push(`void ${n}_(){ ${as} }`) }
    else if (now && !word) out.push(line.replace(/\/\/.*/, ''))
  }
  return out.join('\n')
}
/** What `main` comes to, over whatever it calls: the text of each, by its name. */
function reached(t: string): Map<string, string> {
  const bodies = new Map<string, string>()
  for (const m of t.matchAll(/\b(?!(?:if|for|while)\b)(\w+)\s*\(([^(){};]*)\)\s*\{/g)) {
    let i = m.index + m[0].length
    const from = i
    for (let deep = 1; i < t.length && deep; i++) deep += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0
    bodies.set(m[1]!, `${bodies.get(m[1]!) ?? ''} ${t.slice(from, i)}`)
  }
  const seen = new Map<string, string>(), next = ['main']
  for (let n = next.pop(); n; n = next.pop()) {
    if (seen.has(n)) continue
    seen.set(n, bodies.get(n) ?? '')
    for (const [w] of (bodies.get(n) ?? '').matchAll(/[A-Za-z_]\w*/g)) for (const b of [w, `${w}_`]) if (bodies.has(b)) next.push(b)
  }
  return seen
}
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
  const firm = written('alp').map((p) => p.find((s) => s.type === LOWER)!.src).flatMap((src) => { const of = Number(/#define OF (\d+)/.exec(src)?.[1] ?? 0); return of ? [src] : [] })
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
