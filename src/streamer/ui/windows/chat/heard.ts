// The words chat throws back at him ("PIGEON??"). A line holds only a number for the word, {said12}, and the page fills it
// from here as it does the channel's name: what he said or typed is in this page's memory and in no save. After a reload
// the line is still in chat and the word is gone.
import { onEvents } from '../../store'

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

/** Fill a line's {said12} with the word, and {SAID12} with it in capitals. */
export const fillHeard = (text: string): string =>
  text.replace(/\{(said|SAID)(\d+)\}/g, (_, how: string, id: string) => {
    const word = words.get(id) ?? 'that'
    return how === 'SAID' ? word.toLocaleUpperCase('en') : word
  })
