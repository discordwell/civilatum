// Under which number a card finds a picture that belongs to more than one program: beyond the first ones, which each program gives out for itself. No two of them may be the same: a shader that asks for both reads one of them twice, and the card has nothing against it.
export const SLOTS = {
  /** A shadow, read as metres. */
  metres: 11,
  /** What things are made of, and what those of the alp are. */
  relief: 14, alpine: 15,
  /** The clouds of the alp as the eye sees them. */
  laps: 17,
  /** What only its wood is made of (alp/grove/). */
  woody: 18,
  /** What grows on it, and where (alp/flora/). It had the 15 of its stones until 2026-12-31, and moss grew on every path. */
  flora: 19,
  /** What light comes back in it, and from where (alp/bounce/). */
  bounced: 20,
  /** The mouse's hair also grows on the ox. */
  bristles: 21,
} as const
