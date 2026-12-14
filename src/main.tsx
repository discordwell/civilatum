// The page's entry. It loads one of three things and nothing of the other two: the front screen that offers both
// games, Civilatum, or Streamer Mode. Each game is its own page load, so neither one's keys, clock or sound can
// reach the other.
import { pickGame } from './front/pick'

const root = document.getElementById('root')!
const game = pickGame(location.search)

if (game === 'civilatum') void import('./civilatum').then((m) => m.boot(root))
else if (game === 'streamer') void import('./streamer').then((m) => m.boot(root))
else void import('./front/FrontScreen').then((m) => m.boot(root))
