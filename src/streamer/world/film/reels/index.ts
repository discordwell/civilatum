import type { Directed } from './told'
import { balance } from './balance'
import { cardboard } from './cardboard'
import { cat } from './cat'
import { flamingos } from './flamingos'
import { minute } from './minute'
import { pointer } from './pointer'
import { road } from './road'
import { table } from './table'

/** The films somebody posts, by their names: `?game=streamer&only=world-film&reel=flamingos`, `node scripts/reel.mjs <dist> flamingos`. */
export const REELS: Readonly<Record<string, Directed>> = Object.fromEntries([cat, flamingos, cardboard, pointer, road, balance, table, minute].map((d) => [d.name, d]))
