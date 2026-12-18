// Who the player named: a rainbow viewer, an ask's asker, an ask's subject. Words come heard (on-device speech, already
// sound keys) or typed (a Say line's addressee), and one generous matcher takes both.
// (user, 2026-12-14) "Also shoutouts should be fairly generous about name recognition." Either word of a rainbow name
// is enough, so is a near miss, and no cue word is needed (SPEC section 6). A wrong shout-out costs nothing.
import { soundKey } from '../senses/sound'

/**
 * Words a streamer says around a shout-out, and ordinary filler. One of these alone never names a viewer: the speech
 * bench heard "thank you" as "tank" when single words matched loosely.
 */
export const CUE_WORDS: ReadonlySet<string> = new Set(
  [
    'shout', 'shoutout', 'thanks', 'thank', 'welcome', 'appreciate', 'love', 'yo', 'hey', 'hi', 'hello', 'sup', 'whats',
    'up', 'gifted', 'gift', 'sub', 'subs', 'follow', 'raid', 'king', 'queen', 'legend', 'chat', 'bro', 'brother', 'the',
    'and', 'you', 'for', 'with',
  ].map(soundKey),
)

export function editDistance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = row[0]!
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const up = row[j]!
      row[j] = Math.min(up + 1, row[j - 1]! + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = up
    }
  }
  return row[b.length]!
}

/** Text as match words: 'quiet_waffle44!' is kuiet, wafle; numbers and underscores are written, never said. */
export function matchWords(text: string): string[] {
  return text
    .replace(/[_\d]+/g, ' ')
    .split(/[^A-Za-z']+/)
    .map(soundKey)
    .filter((w) => w.length > 0)
}

/**
 * How a run of sound keys sounds, roughly: its first letter, then its consonants, a voiced one as its unvoiced pair
 * (b p, d t, g k, v f), with an ending heard as a bare vowel dropped ("silver" as "silva"). A recognizer's mishearings
 * keep the consonants and lose the vowels: "silva moos" for silver moose, "rusty anger" for rusty anchor.
 */
export function sounds(run: string): string {
  const w = run.replace(/(?:er|or|ah|a|e|y)$/, '')
  const rest = w
    .slice(1)
    .replace(/[aeiouyhw]/g, '')
    .replace(/b/g, 'p')
    .replace(/d/g, 't')
    .replace(/g/g, 'k')
    .replace(/v/g, 'f')
  return (w[0] ?? '') + rest.replace(/(.)\1+/g, '$1')
}

/** One heard word against one word of a name: the same sound key, or one letter off in a word of five or more. */
const wordHits = (heard: string, part: string): boolean =>
  part.length >= 3 && (heard === part || (part.length >= 5 && editDistance(heard, part) <= 1))

/**
 * Do these words name the viewer whose name is said `say` ("quiet waffle")? The whole name, said as one word or
 * several, with one letter off in four or sounding alike; or either of its words alone, never a cue word. Two of its
 * words are a hit as well, since one is.
 */
export function namesViewer(heard: readonly string[], say: string): boolean {
  const parts = matchWords(say)
  const full = parts.join('')
  if (full.length === 0) return false
  const slack = Math.max(1, Math.floor(full.length / 4))
  const fullSound = sounds(full)
  for (let i = 0; i < heard.length; i++)
    for (let n = 1; n <= 4 && i + n <= heard.length; n++) {
      const joined = heard.slice(i, i + n).join('')
      if (Math.abs(joined.length - full.length) > slack) continue
      if (editDistance(joined, full) <= slack) return true
      // Sounding alike: as many words as the name, each starting as its word does, about as long, and the consonants
      // at most one off. Judged only on names with five consonants or more, enough to tell from ordinary words.
      const onsets = n === parts.length && parts.every((p, k) => heard[i + k]![0] === p[0])
      if (fullSound.length >= 5 && onsets && editDistance(sounds(joined), fullSound) <= 1) return true
    }
  return heard.some((w) => !CUE_WORDS.has(w) && parts.some((p) => wordHits(w, p)))
}

/**
 * Do these words answer an ask: one of its keywords ("one percent" said in order), or the asker's handle said whole?
 * Keywords are matched as speech is elsewhere in the sim: one letter off in five.
 */
export function answersAsk(heard: readonly string[], keywords: readonly string[], from: string): boolean {
  const near = (a: string, b: string): boolean => a === b || editDistance(a, b) <= Math.floor(b.length / 5)
  for (const k of keywords) {
    const ks = matchWords(k).filter((w) => !CUE_WORDS.has(w))
    if (ks.length === 0) continue
    for (let i = 0; i + ks.length <= heard.length; i++) if (ks.every((w, j) => near(heard[i + j]!, w))) return true
  }
  const handle = matchWords(from).join('')
  if (handle.length < 4) return false
  for (let i = 0; i < heard.length; i++)
    for (let n = 1; n <= 3 && i + n <= heard.length; n++) if (near(heard.slice(i, i + n).join(''), handle)) return true
  return false
}
