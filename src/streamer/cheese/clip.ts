// "Clip that" (world/film/index.ts says how one uses it). It is fetched after the first picture, and he remembers from then on; until then nothing of it is to be seen on the page: no
// button, no key.

type Clip = typeof import('../world/film')
export type { Tape } from '../world/film'

let has: Clip | null = null
export const clip = (): Clip | null => has
export const fetchClip = async (): Promise<void> => { has ??= await import('../world/film') }
