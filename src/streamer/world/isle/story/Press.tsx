import type { FC } from 'react'
import type { Shot, State } from '../../types'
import { PRESS } from '../trashkeys'
import { buttonsIn } from './view'

/** So large a finger is, in CSS pixels. */
const FINGER = 52

/** The window over the mountain is drawn in the world, and its buttons are buttons all the same: "I tap OK: it is not a button; he jumps" (a stranger on a phone, 2026-12-31). */
export const StoryPress: FC<{ s: State; shot: Shot; press(key: string): void }> = ({ s, shot, press }) => <>{buttonsIn(s, shot).map(({ name, x, y, w, h }) => {
  const [a, b] = [Math.max(w, FINGER), Math.max(h, FINGER)]
  return <button key={name} type="button" className="story-press" aria-label={name === 'x' ? 'Close' : name} tabIndex={-1} style={{ left: x + (w - a) / 2, top: y + (h - b) / 2, width: a, height: b }} onClick={() => press(PRESS.ok)} />
})}</>
