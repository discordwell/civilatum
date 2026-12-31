// "Clip that": the last forty seconds come back as a small film, with other eyes than the player's, and as a file one can post.
//
// WHAT WHOEVER HOLDS A RUN HAS TO DO (job `page`, builds/):
//   remember(w, game, s, keys)   after every tick, with the keys as the hands gave them (before Game.input). `game` null: the island without rules. It costs 0.005 ms.
//   touched()                    after Game.key, or whatever else of yours has written into the state. (Forgotten, up to five seconds after it cannot be told.)
//   <Ribbon press={...} />       says "clip that?" for six seconds after something rare, at most once in three minutes, and is nothing else the rest of the time. Put it where it belongs.
//                                It also says why, when open() had nothing to give.
//   worth()                      the same for whoever draws a ribbon of his own: null, or { words, what }, without `what` for a no. Ask a few times a second.
//   waiting()                    whether there is a film of the last rare thing that nobody has asked for: for two minutes and a half after it, long after "clip that?" has gone. Ask with each
//                                picture, and light whatever opens it.
//   open()                       key C, the ribbon, the button in the pause, a button of the gamepad: what he remembers, or null while that is less than a second and a half (the ribbon says so).
//                                In the climb and at a machine, which have pictures of their own, it is what was before them. In the middle of a fall, a flight or a hat it is null too: the
//                                ribbon says "wait for it." and calls `press` by itself when he is down. Whoever asks a second time gets what there is.
//                                Hand it to <Film tape={...} close={...} sound={...} />, over everything, position: fixed. While it is there do not step your run and do not
//                                listen to it; the picture of a WorldView on the same world is borrowed meanwhile (view.tsx `borrow`), and is back when it closes.
//   forget()                     somebody else plays now, or nobody.
//                                `photo` opens it as a photograph of this very moment.
// <Film> takes the keys itself: Esc or C closes, Enter saves, N another cut, U upright or wide, P the photograph. It loads with the first use (React.lazy: put it into a <Suspense>).
import { lazy } from 'react'
import type { Out } from '../../../ui/audio/synth'
import type { Tape } from './memory'
import { asked, later, refuse } from './worth'

export { forget, remember, touched } from './memory'
export { waiting, worth, type Worth } from './worth'
export { Ribbon } from './Ribbon'
export type { Tape } from './memory'

/** Less than this nobody can cut: a second and a half. */
const LEAST = 90
export function open(): Tape | null {
  if (later()) return null
  const t = asked()
  if (t && t.to - t.from >= LEAST) return t
  refuse()
  return null
}

export interface FilmProps {
  tape: Tape
  close(): void
  /** Where it is heard: the same as WorldView gets. Left out, it is silent; the file has its sound all the same. */
  sound?: () => Out | null
  /** It begins with the photograph. */
  photo?: boolean
}
export const Film = lazy(() => import('./Film'))
