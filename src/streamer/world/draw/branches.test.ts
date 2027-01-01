import { expect, it } from 'vitest'
import { STUFFS } from '../cast/craft/figure'
import { TOY_FRAGMENT } from './toys'

// The skins of all figures are one long `if` (toys.ts), and a stuff belongs to the first branch that takes it. The hats' branch takes a range; when one of their names was given to somebody else in a join, that range went on over every
// animal of the alp: no eye was an eye, and a jackdaw was grey (2027-01-01).
it('every stuff is drawn by the branch that knows its name', () => {
  const name = (s: string): string => s[0]!.toUpperCase() + s.slice(1), at = (n: string): number => STUFFS.findIndex((s) => name(s) === n)
  const from = TOY_FRAGMENT.indexOf('if(K==Rubber){'), chain = TOY_FRAGMENT.slice(from), starts = [...chain.matchAll(/(?:^|else )if\((K[=<>][^{]*)\)\{/g)]
  // Each comparison of K with a name; whatever else a branch asks for counts as given.
  const takes = (cond: string, k: number): boolean => cond.split('||').some((one) => [...one.matchAll(/K(==|>=|<=|<|>)(\w+)/g)].every(([, how, n]) => { const v = at(n!); return how === '==' ? k === v : how === '>=' ? k >= v : how === '<=' ? k <= v : how === '<' ? k < v : k > v }))
  const wrong = STUFFS.flatMap((s, k) => {
    const i = starts.findIndex((m) => takes(m[1]!, k))
    if (i < 0) return s === 'dark' ? [] : [`${s}: by none`]
    // All of that branch, with the branches in it.
    let end = chain.indexOf('{', starts[i]!.index) + 1
    for (let depth = 1; depth && end < chain.length; end++) depth += chain[end] === '{' ? 1 : chain[end] === '}' ? -1 : 0
    const body = chain.slice(starts[i]!.index, end)
    return body.includes(`K==${name(s)}`) ? [] : [`${s}: by ${starts[i]![1]}`]
  })
  expect(wrong).toEqual([])
})
