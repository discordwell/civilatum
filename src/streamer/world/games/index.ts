import type { Game } from '../types'

/** Every game that is played on the world, by its name: `?game=streamer&only=world&play=<name>`. A folder of its own each. */
export const GAMES: Record<string, () => Promise<Game<any>>> = {
  coneRally: () => import('./coneRally').then((m) => m.coneRally),
  bigCheese: () => import('./bigCheese').then((m) => m.bigCheese),
  bigCheeseBeta: () => import('./bigCheese').then((m) => m.bigCheeseBeta),
}
