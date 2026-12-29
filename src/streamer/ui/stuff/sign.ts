// His neon sign: his name and LIVE, and a letter or two more go out each day until it says something else. Which, his own name
// decides: the best of these words that stands in it, letter after letter. With none, LIVE loses its V. Chat calls him by it.
import type { GameState } from '../../sim/types'
import { THINGS } from '../../sim/systems/stuff/tuning'
import { channel } from '../../identity/record'
import type { Channel } from '../../identity/channel'
import { getState, onEvents } from '../store'
import { rememberWord } from '../windows/chat/heard'

/** The best first. */
const WORDS = `clam soup spoon noodle pickle turnip potato onion ham beans toast butter muffin waffle biscuit sausage bacon nugget meat egg
  pig goose duck llama hamster moose otter snail slug toad newt mole goat ram bat rat ant bug hen cod eel elk emu gnu
  dad mom nana uncle aunt grandpa baby gremlin goblin ogre troll
  bum butt toe knee elbow ear chin
  sofa lamp mop sink tub bin bucket ladder tile stool door
  slime mud goo moss dust lint sand soap
  nap sad mad mild lost late lame damp cold loud slow old odd beige
  tax rent fee loan sale mall rug van bus tram cart moon sun rain
  cup jam pie bun tea ice oat pea nut fig yam lime mint plum`.split(/\s+/)

/** Where in `letters` the word stands, one letter after the other; as late as it can begin and as close together as it goes. */
function within(word: string, letters: readonly string[]): number[] | null {
  const at: number[] = []
  let i = 0
  for (const c of word) {
    while (i < letters.length && letters[i] !== c) i++
    if (i === letters.length) return null
    at.push(i++)
  }
  return at
}

/** The order in which the letters of his sign go out. */
export function goingOut(name: string): { text: string; order: number[] } {
  const text = `${name.toUpperCase()} LIVE`
  const chars = [...text]
  const lower = chars.map((c) => c.toLowerCase())
  const own = lower.slice(0, -5)
  const size = own.filter((c) => /\p{L}|\p{N}/u.test(c)).length
  for (const w of WORDS) {
    if (w.length >= size) continue
    const at = within(w, own)
    if (!at) continue
    const stays = new Set(at)
    const out = own.flatMap((c, i) => (stays.has(i) || c === ' ' ? [] : [i]))
    // From here and there, not from the left.
    return { text, order: out.sort((a, b) => ((a * 7 + 3) % 11) - ((b * 7 + 3) % 11) || a - b) }
  }
  return { text, order: [chars.length - 2] }
}

/** What his sign says now, a letter that is out as an underscore. */
export function signNow(s: GameState): string {
  const { text, order } = goingOut(channel().name)
  const own = s.stuff.owned.find((x) => x.id === 'sign')
  const chars = [...text]
  // On trial one goes out before his eyes; today's goes with its spark.
  const fresh = s.stuff.acts.sign?.kind === 'out' || (s.stuff.rest.sign ?? 1) === 0
  const days = own ? s.clock.day - own.day - (fresh || s.clock.phase !== 'live' ? 0 : 1) : 0
  const gone = own ? Math.ceil((order.length * Math.max(0, Math.min(days, THINGS.signDays))) / THINGS.signDays) : s.stuff.shown ? 1 : 0
  for (const i of order.slice(0, own ? Math.max(1, gone) : gone)) chars[i] = '_'
  return chars.join('')
}

/** What is left of his name on it, or null while nothing has gone out. */
export function signWord(s: GameState): string | null {
  const says = signNow(s)
  if (!says.includes('_')) return null
  const left = says.replaceAll('_', '')
  const own = left.replace(/ LI?V?E?$/, '').replace(/\s+/g, ' ').trim()
  return own === channel().name.toUpperCase() ? left.trim() : own
}

/** The channel as chat calls it: with a sign that says something else, by that every other time. */
export function calledNow(): Channel {
  const c = channel()
  const s = getState()
  if (!s.stuff.owned.some((x) => x.id === 'sign')) return c
  const word = signWord(s)?.toLowerCase()
  return word ? { ...c, nicks: [word, word, ...c.nicks.slice(0, 1)] } : c
}

onEvents((ev, s) => {
  if (ev.type === 'stuff/sign') rememberWord(ev.id, (signWord(s) ?? channel().name).toLowerCase())
})
