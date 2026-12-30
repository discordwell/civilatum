import type { Directed } from './told'
import { balance } from './balance'
import { cardboard } from './cardboard'
import { flamingos } from './flamingos'
import { pointer } from './pointer'
import { road } from './road'

/** The films somebody posts, by their names: `?game=streamer&only=world-film&reel=flamingos`, `node scripts/reel.mjs <dist> flamingos`. */
export const REELS: Readonly<Record<string, Directed>> = Object.fromEntries([flamingos, cardboard, pointer, road, balance].map((d) => [d.name, d]))
