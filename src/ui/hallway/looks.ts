// How each neighbour is drawn: a portrait recipe and what hangs on their door. The nine known neighbours are
// hand-dressed from their bios; anyone else gets a stable look rolled from their id.

export type HairStyle = 'short' | 'bob' | 'bun' | 'big' | 'messy' | 'long' | 'buzz' | 'bald' | 'side'
export type TopStyle = 'cardigan' | 'hoodie' | 'scrubs' | 'suit' | 'tee' | 'blouse' | 'coat'
export type Extra =
  | 'glasses'
  | 'chain' // glasses on a chain
  | 'pearls'
  | 'cap' // railroad engineer's cap
  | 'headphones'
  | 'ringlight'
  | 'sleepmask'
  | 'lanyard'
  | 'tie'
  | 'dog'
  | 'kid'
  | 'gavel'
  | 'sweat'
  | 'mustache'
  | 'bags' // under-eye bags
  | 'phone'
  | 'mug'
  | 'streak' // a paint streak in the hair
  | 'smug'
  // the building's regulars (user, 2026-11-28: "There's a little world for you to explore")
  | 'blazer' // over whatever the top is
  | 'neckphones' // headphones round the neck
  | 'apron'
  | 'flatcap'
  | 'scarf'

export type DoorDecor =
  | 'clipboard'
  | 'crossing'
  | 'dogflap'
  | 'daysleeper'
  | 'frog'
  | 'crayons'
  | 'bolts'
  | 'laminated'
  | 'stars'
  | 'wreath'
  | 'plain'

export interface Look {
  skin: string
  hair: string
  hairStyle: HairStyle
  top: string
  topStyle: TopStyle
  extras: Extra[]
  /** The light inside their flat, seen through the open door. */
  room: string
  /** Light leaking under a closed door, if any. */
  leak?: string
  door: string
  decor: DoorDecor
  mat: string
  /** Talks through the door instead of opening it. */
  hidden?: boolean
}

const KNOWN: Record<string, Look> = {
  marjorie: { skin: '#f0c9a8', hair: '#dcd6cf', hairStyle: 'big', top: '#a2416b', topStyle: 'blouse', extras: ['glasses', 'chain', 'pearls', 'gavel'], room: '#f6d9a2', door: '#6b4532', decor: 'clipboard', mat: 'SIGN IN' },
  walter: { skin: '#e8b896', hair: '#cfc8bd', hairStyle: 'side', top: '#6f7f4e', topStyle: 'cardigan', extras: ['cap', 'mustache', 'glasses'], room: '#ffcf85', door: '#5e3d2d', decor: 'crossing', mat: 'ALL ABOARD' },
  bea: { skin: '#c98e67', hair: '#2f2a3a', hairStyle: 'bob', top: '#e0b64a', topStyle: 'tee', extras: ['streak', 'dog'], room: '#ffe1a8', door: '#6b4532', decor: 'dogflap', mat: 'DOG DECIDES' },
  renata: { skin: '#8d5a3b', hair: '#1d1414', hairStyle: 'bun', top: '#3fa7a0', topStyle: 'scrubs', extras: ['sleepmask', 'mug', 'bags'], room: '#262a4a', door: '#5b3b2c', decor: 'daysleeper', mat: 'SHHH' },
  tanner: { skin: '#f2c7a5', hair: '#d9a441', hairStyle: 'messy', top: '#2b2b3a', topStyle: 'hoodie', extras: ['ringlight', 'phone'], room: '#5b3fc4', leak: '#c86bff', door: '#6b4532', decor: 'frog', mat: 'WAGMI' },
  dana: { skin: '#b97d58', hair: '#5a3a26', hairStyle: 'messy', top: '#7aa0c9', topStyle: 'tee', extras: ['bags', 'kid'], room: '#ffd9a0', door: '#5e3d2d', decor: 'crayons', mat: "DON'T RING" },
  redacted: { skin: '#d9a07a', hair: '#2a1d16', hairStyle: 'short', top: '#4a4a4a', topStyle: 'hoodie', extras: [], room: '#20202a', door: '#4e3326', decor: 'bolts', mat: 'GO AWAY', hidden: true },
  dale: { skin: '#d9a07a', hair: '#3a2a1e', hairStyle: 'side', top: '#3d4a5c', topStyle: 'suit', extras: ['tie', 'lanyard', 'sweat'], room: '#e6e4d6', door: '#6b4532', decor: 'laminated', mat: 'NOT A GIFT' },
  kip: { skin: '#a8714e', hair: '#1d1414', hairStyle: 'buzz', top: '#5b4a9e', topStyle: 'hoodie', extras: ['headphones', 'smug'], room: '#173a2c', leak: '#7cf5c8', door: '#5e3d2d', decor: 'stars', mat: 'NAVAL COMBAT' },
}

/** The building's three regulars, by who they are (world.md, "The regulars"). */
export type RegularWho = 'cryptographer' | 'founder' | 'owner'

/**
 * How the regulars are drawn. They are neighbours in every rule, so lookOf gives these for their ids too, and the
 * conversation's portrait matches the figure (user, 2026-11-28: "He can go by apartment neighbors and stuff.").
 */
export const REGULAR_LOOKS: Record<RegularWho, Look> = {
  // The roof's chess table: Retired Cryptographer, Speed Chess. Long coat, flat cap, a scarf against the wind.
  cryptographer: { skin: '#f0c9a8', hair: '#e8e2d6', hairStyle: 'bob', top: '#7a6650', topStyle: 'coat', extras: ['flatcap', 'scarf', 'glasses'], room: '#cfe3c0', door: '#5e3d2d', decor: 'plain', mat: '' },
  // The lobby couch: Stealth Founder, Year Four. Blazer over a hoodie, headphones round the neck.
  founder: { skin: '#e8b896', hair: '#2a1d16', hairStyle: 'bun', top: '#8d93a0', topStyle: 'hoodie', extras: ['blazer', 'neckphones', 'bags'], room: '#ffd9a0', door: '#5e3d2d', decor: 'plain', mat: '' },
  // Fogbottom Provisions: Bodega Owner, Seen Everything. Apron, moustache.
  owner: { skin: '#b97d58', hair: '#cfc8bd', hairStyle: 'bald', top: '#c0603a', topStyle: 'tee', extras: ['mustache', 'apron'], room: '#ffe1a8', door: '#5b3b2c', decor: 'plain', mat: '' },
}

/** The regulars' neighbour ids, from the content draft (the writers' draft street.final.json). */
export const REGULAR_IDS: Record<string, RegularWho> = { mina: 'cryptographer', pax: 'founder', gus: 'owner' }

const SKINS = ['#f2c7a5', '#e8b896', '#d9a07a', '#c98e67', '#b97d58', '#8d5a3b', '#6b4430']
const HAIRS = ['#1d1414', '#3a2a1e', '#5a3a26', '#a8642e', '#d9a441', '#cfc8bd', '#2f2a3a']
const STYLES: HairStyle[] = ['short', 'bob', 'bun', 'messy', 'long', 'buzz', 'bald', 'side']
const TOPS = ['#a2416b', '#6f7f4e', '#3fa7a0', '#5b4a9e', '#c0603a', '#3d4a5c', '#e0b64a']
const TOP_STYLES: TopStyle[] = ['cardigan', 'hoodie', 'tee', 'blouse']
const ROOMS = ['#ffcf85', '#f6dca8', '#ffd9a0', '#e6e4d6']
const DOORS = ['#6b4532', '#5e3d2d', '#5b3b2c']

function hash(id: string): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  return h >>> 0
}

const pick = <T>(xs: readonly T[], h: number, salt: number): T => xs[(h >>> salt) % xs.length]!

/** The look for a neighbour: hand-dressed if known, else rolled from the id so it never changes. */
export function lookOf(id: string): Look {
  const regular = REGULAR_IDS[id]
  const known = KNOWN[id] ?? (regular && REGULAR_LOOKS[regular])
  if (known) return known
  const h = hash(id)
  return {
    skin: pick(SKINS, h, 0),
    hair: pick(HAIRS, h, 3),
    hairStyle: pick(STYLES, h, 6),
    top: pick(TOPS, h, 9),
    topStyle: pick(TOP_STYLES, h, 12),
    extras: (h >>> 15) % 3 === 0 ? ['glasses'] : [],
    room: pick(ROOMS, h, 17),
    door: pick(DOORS, h, 20),
    decor: (h >>> 22) % 2 === 0 ? 'wreath' : 'plain',
    mat: 'WELCOME',
  }
}

/** The look of the face: how a visit is going for them. */
export type Mood = 'neutral' | 'pleased' | 'cross' | 'wary'
