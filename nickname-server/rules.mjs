// The two rules the game and its nickname server share, so both read a name and a list of nicknames the same way:
// what a channel name may be (the login's field, the server's one route), and which of a model's nicknames are kept
// (the server keeps them, and the browser checks them again itself). Plain JavaScript with no import, so the server runs
// it under Node as it is and the game's bundle takes it from here (rules.d.mts types it for the game).

/** The longest channel name, in characters a person sees (graphemes). */
export const NAME_MAX = 25
/** The longest nickname, in characters a person sees. */
export const NICK_MAX = 16
/** The most nicknames kept for a name. */
export const NICKS_MAX = 6

const segmenter = new Intl.Segmenter('en', { granularity: 'grapheme' })

/** The characters a person sees in `s`: one per grapheme, so an emoji or an accented letter counts once. */
export function graphemes(s) {
  return Array.from(segmenter.segment(s), (g) => g.segment)
}

// Dropped without a word: control characters and line breaks (the brief), the format characters that reorder or hide
// text (bidi overrides, zero-width spaces; the joiner inside an emoji stays), surrogates left alone, private use and
// unassigned code points, which draw as boxes.
const DROPPED = /[\p{Cc}\u2028\u2029\p{Cs}\p{Co}\p{Cn}]|(?!\u200d)\p{Cf}/gu
// A letter stacked with marks past three draws over its neighbours' lines: the marks past three go.
const MARKS_KEPT = 3

/**
 * A channel name as typed, cleaned: what cannot be drawn safely is dropped, runs of spaces become one, a leading @ goes
 * (a handle typed as it is written in chat), and it is trimmed. `name` is '' when nothing is left. A name is refused,
 * with a few words why, when it is longer than NAME_MAX or has a brace (the game's texts mark their blanks with braces).
 */
export function cleanName(raw) {
  const dropped = String(raw ?? '').normalize('NFC').replace(DROPPED, '')
  const tamed = graphemes(dropped)
    .map((g) => {
      let marks = 0
      return Array.from(g)
        .filter((c) => !/\p{M}/u.test(c) || ++marks <= MARKS_KEPT)
        .join('')
    })
    .join('')
  const name = tamed.replace(/\s+/gu, ' ').trim().replace(/^@+\s*/u, '')
  if (/[{}]/.test(name)) return { why: 'No { or } in a name' }
  const n = graphemes(name).length
  if (n > NAME_MAX) return { why: `${NAME_MAX} characters at most (this has ${n})` }
  return { name }
}

const lower = (s) => s.toLocaleLowerCase('en')

// A link: a scheme, www., or a word dot a top-level domain (mr.x is lost with them: a nickname needs no dot).
const LINK = /:\/\/|www\.|[\p{L}\p{N}]\.[a-z]{2,}\b/iu
// Markup of any kind: tags, Markdown's links and code, and the braces the game's texts use for their blanks.
const MARKUP = /[<>[\]{}`\\]/

/**
 * The nicknames worth keeping from `list` (a model's answer, or a stored copy of one): strings of 1 to NICK_MAX
 * characters after the name rule's cleaning, with no line break, no link and no markup, none the same as `name` or as
 * one kept before it in any case, at most NICKS_MAX. Anything else in the list is skipped, so a bad answer gives [].
 */
export function checkNicknames(list, name) {
  if (!Array.isArray(list)) return []
  const seen = new Set([lower(String(name ?? ''))])
  const kept = []
  for (const x of list) {
    if (kept.length >= NICKS_MAX) break
    if (typeof x !== 'string' || /[\r\n\u2028\u2029]/.test(x) || LINK.test(x) || MARKUP.test(x)) continue
    const c = cleanName(x)
    if (!('name' in c) || c.name === '' || graphemes(c.name).length > NICK_MAX) continue
    if (seen.has(lower(c.name))) continue
    seen.add(lower(c.name))
    kept.push(c.name)
  }
  return kept
}
