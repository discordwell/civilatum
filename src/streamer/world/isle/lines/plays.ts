import type { State } from '../../types'
import type { LineMe } from './types'

// Whether one of them plays: asked by whoever has something else to do with him, from the first second on, and so it stands apart from their rules.

export const lineOf = (s: State, id: string): LineMe | undefined => s.cast[`line.${id}`] as LineMe | undefined

/** It plays now: he is on it, or in the air between two pieces. */
export const playing = (me: LineMe | undefined): boolean => !!me && me.got > 0 && !me.off && !me.won

/** Every line there is; and whether one of them plays: then nobody else has anything to do with him, no arrow, no window, no ball of paper. */
const ids = new Set<string>()
export const known = (id: string): void => void ids.add(id)
export const onALine = (s: State): boolean => [...ids].some((id) => playing(lineOf(s, id)))
