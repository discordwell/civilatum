import { liftsOf, brought } from '../lift'
import type { State, World } from '../../types'

// What is still in use, in the plain words of such a window. Whatever he has made somebody else's care is in it: a hat on his head, whoever he has brought home.

/** How each kind of them is called: one that has a name as a file has it, more than one with a number. `hat` is every hat. */
const KINDS: Readonly<Record<string, readonly [one: string, many: string]>> = {
  hat: ['1 hat', 'hats'], grandma: ['"grandma"', ''], cake: ['"cake (half)"', ''], dummy: ['"dummy"', ''], green: ['"green thing"', ''],
  duckling: ['1 duckling', 'ducklings'], ox: ['1 ox', 'oxen'], pigeon: ['1 pigeon', 'pigeons'], duck: ['1 duck', 'ducks'],
}
const kindOf = (id: string): string | undefined => Object.keys(KINDS).find((k) => id === k || new RegExp(`^${k}(-|\\d)`).test(id))

/** How many of each kind are in use now. */
export function inUse(w: World, s: State): Record<string, number> {
  const out: Record<string, number> = {}
  if (s.found.length) out.hat = s.found.length
  for (const { id } of liftsOf(w)) {
    const kind = kindOf(id)
    if (kind && brought(s, id)) out[kind] = (out[kind] ?? 0) + 1
  }
  return out
}

const MOUSE = '"mouse"'
const said = (kind: string, n: number): string => (n === 1 ? KINDS[kind]![0] : `${n} ${KINDS[kind]![1]}`)
const joined = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
/** `order`: the kinds as they came, the newest first. He himself is always the first, and three things are enough; `all` names every one. */
export function sentence(use: Readonly<Record<string, number>>, order: readonly string[] = [], all = false): string {
  const at = (k: string): number => (order.includes(k) ? order.indexOf(k) : 99)
  const kinds = Object.keys(use).filter((k) => KINDS[k] && use[k]! > 0).sort((a, b) => at(a) - at(b))
  const named = all || kinds.length < 3 ? kinds : kinds.slice(0, 1)
  const rest = kinds.slice(named.length).reduce((n, k) => n + use[k]!, 0)
  const things = [MOUSE, ...named.map((k) => said(k, use[k]!)), ...(rest ? [`${rest} other items`] : [])]
  return `${joined(things)} ${things.length > 1 ? 'are' : 'is'} still in use.`
}
export const many = (use: Readonly<Record<string, number>>): number => Object.values(use).reduce((a, b) => a + b, 0)
