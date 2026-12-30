import type { Directed } from './told'
import { cardboard } from './cardboard'
import { flamingos } from './flamingos'

/** The films somebody posts, by their names: `?game=streamer&only=world-film&reel=flamingos`, `node scripts/reel.mjs <dist> flamingos`. */
export const REELS: Readonly<Record<string, Directed>> = Object.fromEntries([flamingos, cardboard].map((d) => [d.name, d]))
