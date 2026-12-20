// The page's entry. A released build is one game (ONLY_GAME in front/pick.ts) and loads only that: the comparisons
// below are on a build-time constant, so the other game and the front screen are not in its files at all. A build
// that holds both (the dev server) loads one of three things and nothing of the other two: the front screen,
// Civilatum, or Streamer Mode. Each game is its own page load, so neither one's keys, clock or sound can reach the other.
import { pickGame } from './front/pick'

const root = document.getElementById('root')!

if (import.meta.env.VITE_GAME === 'streamer') void import('./streamer').then((m) => m.boot(root))
else if (import.meta.env.VITE_GAME === 'civilatum') void import('./civilatum').then((m) => m.boot(root))
else {
  const game = pickGame(location.search)
  if (game === 'civilatum') void import('./civilatum').then((m) => m.boot(root))
  else if (game === 'streamer') void import('./streamer').then((m) => m.boot(root))
  else void import('./front/FrontScreen').then((m) => m.boot(root))
}
