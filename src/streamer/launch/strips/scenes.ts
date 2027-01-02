import { ALP, card } from './alp'
import { code, greg } from './island'
import { FRAMES, type Feed } from './reel'
import type { Scene } from './scene'

// What the seven others do in it, for the page after the show: each in another place, each as he is (content/login.ts). shoot.mjs takes the pictures of them that one sees there (?game=streamer&only=launch&scene=strip&feed=gary).

/** `greg`: for the show where it is drawn (steam/Drawn.tsx). `card`: what his game looks like, wherever it stands still (builds/titles/Alp.tsx). */
export type Taken = Feed | 'greg' | 'card'
export const SCENES: Readonly<Record<Taken, Scene>> = { ...ALP, code, greg, card }
/** Of Greg each twice, before a white wall and before a black one. */
export const manyOf = (what: Taken): number => (what === 'greg' ? 6 : what === 'card' ? 1 : FRAMES[what])
