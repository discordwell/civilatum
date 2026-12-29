// The words chat throws back at him ("PIGEON??"). A line holds only a number for the word, {said12}, and the page fills it
// from here as it does the channel's name: what he said or typed is in this page's memory and in no save. After a reload
// the line is still in chat and the word is gone.
import { oddLine as isClip } from '../../../sim/systems/chat'
import { act, getState, onEvents } from '../../store'

/** As many as chat's log can still show. */
const KEPT = 40
const words = new Map<string, string>()
/** The word, or what the parrot made of his, that a line's number stands for. */
export function rememberWord(id: number, word: string): void {
  words.set(String(id), word)
  if (words.size > KEPT) words.delete(words.keys().next().value!)
}
onEvents((ev) => {
  if (ev.type === 'chat/quote') rememberWord(ev.id, ev.word)
})

// What he typed yesterday that is worth a clip: the first short line with an odd word in it, or else one of the longest. After a
// reload it is gone too, and the clip is of what he misheard, which the game knows (sim/systems/happening `quote`).
let today: string | null = null
let yesterday: string | null = null
onEvents((ev) => {
  if (ev.type !== 'clock/end') return
  yesterday = today
  today = null
})

/** He has said a line of his own. */
export function noteLine(text: string): void {
  const line = text.trim().replace(/[.!?]+$/, '')
  const many = line.split(/\s+/).length
  if (many < 2 || many > 6 || line.length > 34 || !isClip(line.split(/\s+/))) return
  if (today === null) act({ type: 'happening/typed' })
  if (today === null || line.length > today.length) today = line
}

const clipped = (): string => yesterday ?? getState().happening.quote?.text ?? 'behind me behind me'

const inCaps = (how: string, word: string): string => (how === how.toUpperCase() ? word.toLocaleUpperCase('en') : word.toLocaleLowerCase('en'))

/** Fill a line's {said12} with the word, {clip} with what he said yesterday, and {SAID12} and {CLIP} with them in capitals. */
export const fillHeard = (text: string): string =>
  text
    .replace(/\{(said|SAID)(\d+)\}/g, (_, how: string, id: string) => inCaps(how, words.get(id) ?? 'that'))
    .replace(/\{(clip|CLIP)\}/g, (_, how: string) => inCaps(how, clipped()))
