// Which game a URL asks for. The site holds two games behind one front screen, "Legends of Vibe Coding":
// Civilatum and Streamer Mode. `?game=` names one. A link made before the front screen existed carries only
// Civilatum's own parameters, so those still open Civilatum. Anything else is the front screen.
export type GameId = 'civilatum' | 'streamer'

export const GAMES: readonly GameId[] = ['civilatum', 'streamer']

/**
 * The one game this build is, or null for a build that holds both behind the front screen (the dev server, the tests).
 * (user, 2026-12-20) "I had originally wanted civilatum and Streamer Mode to be under a single brand ... but in
 * retrospect I think each should be its own thing!": a released page is one game at its own address
 * (discordwell.com/streamer/, discordwell.com/civilatum/), with no front screen and no link to one. `VITE_GAME` names
 * it at build time (pnpm build:streamer).
 */
const built: unknown = import.meta.env?.VITE_GAME
export const ONLY_GAME: GameId | null = built === 'streamer' || built === 'civilatum' ? built : null

/** Parameters only Civilatum reads: a shared run (`seed`, `realism`, `input`) or a builder's page (`fixture`, `only`). */
const CIVILATUM_PARAMS = ['seed', 'realism', 'input', 'fixture', 'only'] as const

export function pickGame(search: string): GameId | null {
  const q = new URLSearchParams(search)
  const asked = q.get('game')
  if (asked !== null) return (GAMES as readonly string[]).includes(asked) ? (asked as GameId) : null
  return CIVILATUM_PARAMS.some((p) => q.has(p)) ? 'civilatum' : null
}

/** The link that opens a game from the front screen, and the link back to the front screen. */
export const gameHref = (game: GameId): string => `?game=${game}`
export const FRONT_HREF = './'
