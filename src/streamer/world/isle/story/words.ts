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

/** Each hat as somebody would have called its file. */
const HATS: Readonly<Record<string, string>> = {
  storm: 'small storm', cowboy: 'cowboy hat', fish: 'fish bowl', crown: 'crown', pancakes: 'pancakes', duck: 'rubber duck', propeller: 'propeller', teapot: 'teapot', viking: 'viking',
  lamp: 'lamp', party: 'party hat', wagon: 'tiny wagon', box: 'cardboard box', cone: 'golden cone', goggles: 'goggles', dad: 'glasses (dad)', ten: '10 points', light: 'traffic light', bowler: 'bowler',
  brush: 'toilet brush', anvil: 'anvil', disco: 'disco ball', cuckoo: 'cuckoo', sombrero: 'sombrero', cube: 'default cube', windsock: 'windsock', jack: 'jack in the box', tiny: 'tiny hat', tinier: 'tinier hat',
  glove: 'glove', wedge: 'cheese (slice)',
}
/** The names of all hats; a new one needs its own here. */
export const named = (hat: string): string | undefined => HATS[hat]

const MOUSE = '"mouse"'
const quoted = (hat: string): string => `"${HATS[hat] ?? hat}"`
const said = (kind: string, n: number): string => (n === 1 ? KINDS[kind]![0] : `${n} ${KINDS[kind]![1]}`)
const joined = (all: readonly string[]): string => (all.length < 2 ? all.join('') : `${all.slice(0, -1).join(', ')} and ${all.at(-1)}`)
/**
 * `order`: the kinds as they came, the newest first; `hats`: those he has, the newest last. He himself is always the first, then what is new, by its name, and then how many more there
 * are: three things are enough. `all` names every one.
 */
export function sentence(use: Readonly<Record<string, number>>, order: readonly string[] = [], hats: readonly string[] = [], all = false): string {
  const at = (k: string): number => (order.includes(k) ? order.indexOf(k) : 99)
  const kinds = Object.keys(use).filter((k) => KINDS[k] && use[k]! > 0).sort((a, b) => at(a) - at(b))
  const things = [MOUSE], [first] = kinds
  if (all) things.push(...kinds.flatMap((k) => (k === 'hat' ? [...hats].reverse().map(quoted) : [said(k, use[k]!)])))
  else if (first) {
    const one = first === 'hat' && hats.length ? 1 : use[first]!, rest = kinds.map((k) => [k, use[k]! - (k === first ? one : 0)] as const).filter(([, n]) => n)
    things.push(first === 'hat' && hats.length ? quoted(hats.at(-1)!) : said(first, one))
    if (rest.length) things.push(rest.length === 1 ? said(...rest[0]!) : `${rest.reduce((n, r) => n + r[1], 0)} other items`)
  }
  return `${joined(things)} ${things.length > 1 ? 'are' : 'is'} still in use.`
}
export const many = (use: Readonly<Record<string, number>>): number => Object.values(use).reduce((a, b) => a + b, 0)
