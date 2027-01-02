import { kit } from './kit'

// Every program of a style, as a card gets it, but written down by one that there is not: for whoever asks what stands in them (pictures.test.ts, length.check.ts).
export interface Half { type: number; src: string }
export const LOWER = 2
export function written(style: string): Half[][] {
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
  if (style === 'alp') k.meadow.tries()
  return all
}
/** What is left of it after its `#if`s: there are only names, whole numbers, `&&`, `||` and `!` in them. */
export function kept(src: string): string {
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
export function reached(t: string): Map<string, string> {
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
