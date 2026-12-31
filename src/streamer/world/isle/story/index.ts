import type { Actor, State } from '../../types'
import { begins, STORY, storyOf, stepStory, type Story } from './story'

// "mouse" is still in use. The arrow wants to empty the trash, and cannot, because of him; and whatever he makes somebody else's care comes on the list.
//
//   story.ts    what it remembers, and when the window comes       words.ts    what is written in it
//   script.ts   what the arrow does then, by the clock             window.ts   a window that stands in the world, for whoever wants one
//   place.ts    where in the picture that is                       view.ts     all of it, as it is seen; and the eye that turns to it
//   menu.ts     the small menu it wants to empty the trash from    hour.ts     the hour of the day, which moves with what he has done

export type { How } from './script'
export { open, shuts, storyOf } from './story'
export { buttonsIn, drawStory, storyEye, windowsIn } from './view'

export const story: Actor<Story> = {
  id: STORY, at: [0, 0, 0], wakes: 1e5, seen: 1e5,
  begin: begins,
  step: stepStory,
  // It is as far from the eye as it looks best, and so it is drawn anew in every picture: by the game (games/bigCheese), and not kept as an actor is (land/kept.ts).
  draw() {},
}
/** What the next playtest begins with. */
export type Told = Pick<Story, 'n' | 'how' | 'order' | 'use'>
export const told = (s: State): Told | undefined => {
  const me = storyOf(s)
  return me && { n: me.n, how: me.how, order: me.order, use: me.use }
}
/** The game that is played wants it told; `last` is what it was told before. */
export function tells(s: State, last?: Told): Story {
  const me = (s.cast[STORY] ??= { ...begins(), ...last }) as Story
  me.on = true
  return me
}
