import type { Game } from '../types'

/** Every game that is played on the world, by its name: `?game=streamer&only=world&play=<name>`. A folder of its own each. */
export const GAMES: Record<string, () => Promise<Game<any>>> = {
  coneRally: () => import('./coneRally').then((m) => m.coneRally),
  trailWest: () => import('./trailWest').then((m) => m.game),
  bigCheese: () => import('./bigCheese').then((m) => m.bigCheese),
  mouseGame: () => import('./mouseGame').then((m) => m.mouseGame),
  bigCheeseBeta: () => import('./bigCheese').then((m) => m.bigCheeseBeta),
  lastExit: () => import('./lastExit').then((m) => m.lastExit),
  flipLot: () => import('./flipLot').then((m) => m.game),
  carGame: () => import('./carGame').then((m) => m.game),
}
