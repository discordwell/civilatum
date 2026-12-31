// The shop's page of his game, once it is out and he goes on (sim/afterwards.ts): what it sells, who has it on, and what people write under it. They have
// seen what he has just done: whatever happens on the stream is a deed here for some seconds, and somebody writes about it.
import type { BuildId, Carried, GoalProgress } from '../../../builds'
import type { ReviewCue } from '../../../content/reviews'

/** Something he has just done that a review can be about. */
export interface Deed {
  cue: ReviewCue
  at: number // clock sec
  n?: number // metres of a fall, how many hats
  where?: string // the place of the map
}

export interface Review {
  id: number
  from: string
  hours: number // on record
  text: string // the channel's tokens in it unfilled, as in chat
  up: boolean
  at: number // clock sec
  day: number
  about: ReviewCue | null // what of the stream it has seen
}

export interface ShopDay {
  copies: number
  reviews: number
  earned: number
  wrote: number // of them, on the page
}

/** Where he stands in the finished game, and how far he has got. It is of one game: with the other one he begins at its start. */
export interface Stood {
  game: BuildId
  at: NonNullable<Carried['at']>
  got: GoalProgress
}

export interface ShopState {
  /** The day from which he goes on; null: he still builds, or the game is just coming out. */
  from: number | null
  copies: number
  wishlists: number
  reviews: number
  playing: number
  /** How many had it on as the show ended: what `playing` swings about. */
  base: number
  page: Review[] // the last ones, newest last
  nextAt: number // clock sec of the next
  deeds: Deed[]
  said: Record<string, number> // each line of content/reviews.ts, by its text, and the day somebody last wrote it
  stood: Stood | null
  /** Falls in a row, and when he last fell. */
  falls: { n: number; at: number }
  /** Since when he has sat there without a hand on the game he has on. */
  still: number
  dice: { rng: number } // no line written here moves the game's
  today: ShopDay
  yesterday: ShopDay | null
}

export type ShopEvent =
  | { type: 'shop/open' } // he goes on
  | { type: 'shop/reads'; text: string } // the page has him say it
  | { type: 'shop/review'; id: number; about: ReviewCue | null }
  | { type: 'shop/round'; what: 'copies' | 'reviews'; n: number } // a round number has gone by

/** He reads one of them out loud. */
export type ShopAction = { type: 'shop/read'; id: number }

export interface ShopTypes {
  slice: ShopState
  action: ShopAction
  event: ShopEvent
}
