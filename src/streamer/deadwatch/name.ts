// The shooter's name as it is said aloud. A file of its own, so the page can use it without loading the speech library.

/**
 * The shooter's name in one word however it was written down: (user, 2026-12-21) "we should just preemptively match
 * "dead * watch" to Deadwatch". So "dead watch", "Dead-Watch", "dead, watch" and "dead uh watch" are all deadwatch:
 * nothing but marks and at most one word of three letters or fewer between the two.
 */
export const oneDeadwatch = (text: string): string =>
  text.replace(/\bdead[^a-z]+(?:[a-z']{1,3}[^a-z]+)?watch\b/gi, 'deadwatch')
