// What whoever plays has chosen for himself, for the page and not for the run: how loud, and how good the picture. Streamer Mode has its own desk for all of
// that and leaves it as it is; Big Cheese's own page (cheese/) sets it.
export interface Wishes {
  /** From 0 to 1. */
  music: number
  noises: number
  /** `auto`: as good as the machine keeps up with (draw/pace.ts). */
  picture: 'auto' | 'better' | 'faster'
}
export const wishes: Wishes = { music: 1, noises: 1, picture: 'auto' }
