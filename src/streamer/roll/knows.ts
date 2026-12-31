// What whoever plays in this browser has learned to do in the climb, so that nobody tells him again tomorrow. It is of the hands and not of the run.

/** What he has done well, how often in a row: from `TWICE` on nobody tells him any more, until he falls over it again. */
export interface Knows { lean: number; jump: number }
export const TWICE = 2
const KEY = 'streamer/cheese/knows'

function remembered(): Knows {
  let last: Partial<Knows> = {}
  try {
    last = JSON.parse(globalThis.localStorage?.getItem(KEY) ?? '{}') ?? {}
  } catch {
    // Blocked storage, or something else has written there: he is told once more.
  }
  return { lean: Number(last.lean) || 0, jump: Number(last.jump) || 0 }
}
/** What the hands at this page know. The same object for everybody who asks. */
export const known: Knows = remembered()
export function remember(knows: Knows): void {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(knows))
  } catch {
    // Blocked storage: it holds until the page is left.
  }
}
