// The funny ways it breaks: each is one switch, and seen in a second.
export const BREAKS = {
  noMouse: 'The mouse is missing',
  cube: 'The wheel is a cube',
  walks: 'The mouse gets off and walks',
} as const
export type BreakId = keyof typeof BREAKS
export const BREAK_IDS = Object.keys(BREAKS) as BreakId[]
