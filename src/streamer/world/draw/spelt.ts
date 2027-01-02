// What a card's compiler makes of a shader before it begins: what is left of its text, what of that is ever reached, and how long it is. Without the painter, so that a card that there is not (card.ts) can ask it too.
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
/** How often each function stands there once everything is written out where it is called, and that is how a card sees it: every place in which it is called, in every place in which that one stands. */
export function times(bodies: ReadonlyMap<string, string>): Map<string, number> {
  const all = new Map<string, number>(), calls = new Map([...bodies].map(([name, body]) => [name, [...body.matchAll(/[A-Za-z_]\w*(?=\s*\()/g)].map(([w]) => w).filter((w) => w !== name && bodies.has(w))]))
  const stands = (name: string, deep: number): void => {
    all.set(name, (all.get(name) ?? 0) + 1)
    if (deep < 14) for (const w of calls.get(name) ?? []) stands(w, deep + 1)
  }
  stands('main', 0)
  return all
}
/** What a compiler has of it: how many letters, once all is written out, every word in it, and of what kind each picture is that it reads. */
export interface Spelt { long: number; words: ReadonlySet<string>; reads: ReadonlyMap<string, string> }
const spelled = new Map<string, Spelt>()
/** (Many programs have the same upper half.) */
export function spelt(src: string): Spelt {
  let it = spelled.get(src)
  if (!it) {
    const text = kept(src), bodies = reached(text), all = [...bodies.values()].join(' ')
    const words = new Set(all.match(/[A-Za-z_]\w*/g)), reads = [...text.matchAll(/uniform\s+(?:(?:highp|mediump|lowp)\s+)?[iu]?(sampler\w+)\s+([^;]+);/g)].flatMap(([, kind, names]) => names!.split(',').map((n) => [n.trim().replace(/\[.*/, ''), kind!] as const))
    spelled.set(src, (it = { long: [...times(bodies)].reduce((sum, [name, n]) => sum + n * (bodies.get(name) ?? '').trim().length, 0), words, reads: new Map(reads.filter(([n]) => words.has(n))) }))
  }
  return it
}
