import { expect, it } from 'vitest'
import { FIGURES, STUFFS, type Figure, type Stuff } from '../cast/craft/figure'
import { TOY_FRAGMENT } from './toys'

const name = (s: string): string => s[0]!.toUpperCase() + s.slice(1), at = (n: string): number => STUFFS.findIndex((s) => name(s) === n)
/** The long `if` of toys.ts as the island has it, or the alp: what stands there for the other one is left out. */
function chain(alp: boolean, first: Stuff): string {
  const open: boolean[] = [], left = TOY_FRAGMENT.split('\n').filter((line) => {
    const [, word, rest = ''] = /^\s*#\s*(\w+)\s*(.*)$/.exec(line) ?? []
    if (word?.startsWith('if')) open.push(rest === 'AS_ALP' ? alp : rest === '!AS_ALP' ? !alp : true)
    else if (word === 'else') open.push(!open.pop())
    else if (word === 'endif') open.pop()
    return !word && open.every(Boolean)
  }).join('\n')
  return left.slice(left.indexOf(`if(K==${name(first)}){`))
}
/** Of these the alp has only the other half of a branch: yarn without knitting, and velvet that is no silk. */
const HALVES: readonly Stuff[] = ['knit', 'sheen']
/** Those of them that no branch takes, or one that does not know them by name. */
function lost(stuffs: readonly Stuff[], text: string): string[] {
  const starts = [...text.matchAll(/(?:^|else\s+)if\((K[=<>][^{]*)\)\{/g)]
  // Each comparison of K with a name; whatever else a branch asks for counts as given.
  const takes = (cond: string, k: number): boolean => cond.split('||').some((one) => [...one.matchAll(/K(==|>=|<=|<|>)(\w+)/g)].every(([, how, n]) => { const v = at(n!); return how === '==' ? k === v : how === '>=' ? k >= v : how === '<=' ? k <= v : how === '<' ? k < v : k > v }))
  return stuffs.flatMap((s) => {
    const i = starts.findIndex((m) => takes(m[1]!, STUFFS.indexOf(s)))
    if (i < 0) return s === 'dark' ? [] : [`${s}: by none`]
    // All of that branch, with the branches in it.
    let end = text.indexOf('{', starts[i]!.index) + 1
    for (let depth = 1; depth && end < text.length; end++) depth += text[end] === '{' ? 1 : text[end] === '}' ? -1 : 0
    return text.slice(starts[i]!.index, end).includes(`K==${name(s)}`) ? [] : [`${s}: by ${starts[i]![1]}`]
  })
}

// The skins of all figures are one long `if` (toys.ts), and a stuff belongs to the first branch that takes it. The hats' branch takes a range; when one of their names was given to somebody else in a join, that range went on over every
// animal of the alp: no eye was an eye, and a jackdaw was grey (2027-01-01).
it('every stuff of the island is drawn by the branch that knows its name', () => {
  expect(lost(STUFFS.slice(0, STUFFS.indexOf('petal')), chain(false, 'rubber'))).toEqual([])
})
// The alp's program knows only what is worn and alive there: whoever makes somebody new for it of rubber or straw gets a black one, and has to let that branch in (`#if !AS_ALP` in toys.ts, stuffs.ts, oddstuff.ts).
it('whoever lives on the alp is made of what its own program knows', async () => {
  await import('../cast/figures')
  const everywhere = new Set<Figure>(FIGURES)
  await import('../games/alp')
  const folk = FIGURES.filter((f) => f.alp || !everywhere.has(f)), stuffs = new Set(folk.flatMap((f) => [...f.skins, ...(f.afar ?? [])].map((s) => s.stuff)))
  expect(folk.length).toBeGreaterThan(50)
  expect(lost(STUFFS.filter((s) => stuffs.has(s)), chain(true, 'hard'))).toEqual([])
  expect(HALVES.filter((s) => stuffs.has(s))).toEqual([])
})
