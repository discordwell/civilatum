import type { Actor, State } from '../../types'
import { begins, STORY, storyOf, stepStory, type Story } from './story'
import { drawStory } from './view'

// "mouse" is still in use. The arrow wants to empty the trash, and cannot, because of him; and whatever he makes somebody else's care comes on the list.
//
//   story.ts    what it remembers, and when the window comes       words.ts    what is written in it
//   script.ts   what the arrow does then, by the clock             window.ts   a window that stands in the world, for whoever wants one
//   view.ts     where all of it is, seen from the eye              hour.ts     the hour of the day, which moves with what he has done

export type { How } from './script'
export { open, storyOf } from './story'
export { storyEye } from './view'

export const story: Actor<Story> = {
  id: STORY, at: [0, 0, 0], wakes: 1e5, seen: 1e5,
  begin: begins,
  step: stepStory,
  draw: drawStory,
}
/** The game that is played wants it told. */
export function tells(s: State): Story {
  const me = (s.cast[STORY] ??= begins()) as Story
  me.on = true
  return me
}
