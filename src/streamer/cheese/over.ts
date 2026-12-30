import { lazy } from 'react'

/** What the game lays over the picture: its window, what it says on arriving. In the build it comes after the first picture (vite.config.ts `placesLater`), for until then there is nothing to say. */
export const Over = lazy(() => import('../world/games/bigCheese/Over').then((m) => ({ default: m.Over })))
