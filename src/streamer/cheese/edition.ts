import type { FC } from 'react'
import type { Game, Look, Shot, State, World } from '../world/types'
import type { Asks } from './hands'
import type { Anew, Kept, Saves } from './save'

// Two games have a page like this one, and a page is one of them (vite.config.ts): the finished one, the alp, for whoever comes by the link (alp/), and the version before, the island, at `?island` (isle.tsx). What is the
// same for both, loading, keeping, hands, films, sound, is Page.tsx; and what each has of its own is this.

/** What one can press on the page. */
export interface Does {
  /** A key of the game's, by its KeyboardEvent.key. */
  press(key: string): void
  /** The same from a button that is gone with the next picture: of two quick taps the second one is for nobody. */
  taps(key: string): void
  /** The same from within the pause, which has come where that button was. */
  inside(key: string): void
  squeak(): void
  film(): void
  /** From the beginning. Nobody is asked any more. */
  again(): void
  /** The pause is on the screen. */
  seen(): void
}
export interface Lies {
  s: State
  w: World
  /** The same world with all of its places on it, built and on its way to the graphics card. */
  next?: World | null
  shot: Shot
  look: Look
  /** How often the button on the island's top has been down. */
  level: number
  /** A film is over it. */
  shows: boolean
  does: Does
}

export interface Edition {
  /** For the stylesheet. */
  id: 'alp' | 'isle'
  game: Game<any>
  saves: Saves
  /** The world of a round. `all`: with every place on it, or else what there is by now. */
  worldOf(level: number, all: boolean): Promise<World>
  /** The same one with all that was missing on it; null if nothing was. `waits`: nothing moves until it is there. `looks`: nobody has touched him yet. */
  restOf(w: World, waits: () => boolean, looks: () => boolean, naps: () => boolean): Promise<World | null>
  /** That has come while he plays: for the rules. */
  grown?(s: State, w: World, level: number): void
  /** The rules are there, and the pause can show all it has. */
  here(s: State): boolean
  /** A new run; or one of somebody who cannot go on as he was: he begins where he last stood, with all he had. */
  begun(w: World, level: number, from?: State): State
  /** What is to be kept when somebody begins again. */
  again(s: State, level: number): Anew
  /** Nobody has touched him yet. */
  sleeps(s: State): boolean
  /** He begins where one sees nothing of what is outside: that comes after the first picture, and `opened` says so (world/view.tsx). */
  indoors?(s: State): boolean
  opened?(): void
  /** Next to nothing moves for a moment, and nobody minds if a picture comes late: what has still to be done gets most of its time. */
  naps?(s: State): boolean
  /** He has the picture to himself: what else could be read on it goes. */
  alone(s: State): boolean
  asks(s: State): Asks | null
  /** On which side the first finger steers (hands.ts). */
  hand?(right: boolean): void
  /** All that lies over the picture. */
  Over: FC<Lies>
  /** Fetched a while after the first picture. */
  later?(): Promise<unknown>
  /** A key of the page's own. True: it was one. */
  key?(key: string, s: State): boolean
  /** Somebody comes with an address. */
  sent?: {
    asked(): string
    /** For as long as anybody would wait for it. */
    soon(): Promise<unknown>
    visits(w: World, level: number, last: Kept | null, address: string): State | null
  }
}
