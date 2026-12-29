// The parrot says his last two words again, three seconds later, and when something goes wrong it says something he said a
// while ago. This knows only when: the words are in the page's memory and in no save (ui/stuff/bird.ts).
import { BIRD_CHAT, BIRD_OLD_CHAT } from '../../../content/stuff'
import type { GameEvent, GameState } from '../../types'
import { emit } from '../../util'
import { bump } from '../audience'
import { echo } from '../chat'
import { bigWinOn } from '../gacha'
import { midLine } from '../senses'
import { BIRD } from './tuning'
import type { BirdState } from './types'

const LONG_AGO = -1e9
export const freshBird = (): BirdState => ({ echoAt: null, oldAt: null, spokeAt: LONG_AGO, oldSaidAt: LONG_AGO })

/** He has said something, to the end of `at`. */
function heardHim(s: GameState, at: number): void {
  s.stuff.bird.echoAt = at + BIRD.echoSec
}

function wentWrong(s: GameState): void {
  const b = s.stuff.bird
  const now = s.clock.sec
  if (b.oldAt === null && now - b.oldSaidAt >= BIRD.oldGapSec) b.oldAt = now + BIRD.oldSec
}

export function birdHears(s: GameState, ev: GameEvent): void {
  const now = s.clock.sec
  switch (ev.type) {
    case 'stream/words':
      if (ev.final) heardHim(s, now)
      break
    case 'stream/calledOut':
    case 'inbox/adSaid':
      heardHim(s, Math.max(now, s.senses.say.airUntil))
      break
    // What he types to a Claude all day is said to somebody too. Kept, it says that again only now and then.
    case 'agents/sent':
      if (s.stuff.trial?.id === 'parrot' || now - s.stuff.bird.spokeAt >= BIRD.toldGapSec) heardHim(s, now)
      break
    case 'chat/askClosed':
    case 'guests/answered':
      if (ev.reply) heardHim(s, Math.max(now, s.senses.say.airUntil))
      break
    // What it has been waiting for: something goes wrong, and viewers see it.
    case 'audience/moment':
      if (ev.valence < 0) wentWrong(s)
      break
    // LEFT, and it went right: it has heard that word often enough.
    case 'gacha/called':
      if (!ev.right) heardHim(s, now)
      break
    case 'gacha/bigBall':
      if (ev.lost > 0) wentWrong(s)
      break
  }
}

/** It draws breath, and says it. */
function speaks(s: GameState, old: boolean): void {
  const b = s.stuff.bird
  b.spokeAt = s.clock.sec
  if (old) b.oldSaidAt = s.clock.sec
  b.echoAt = b.oldAt = null
  s.stuff.acts.parrot = { kind: 'breath', at: s.clock.sec, power: old ? 1 : 0.3 }
}

export function tickBird(s: GameState): void {
  const b = s.stuff.bird
  const now = s.clock.sec
  const a = s.stuff.acts.parrot
  const age = a ? now - a.at : 0
  if (a?.kind === 'came') return
  if (a?.kind === 'breath') {
    if (age < BIRD.breathSec) return
    s.stuff.acts.parrot = { ...a, kind: 'squawk', at: now }
    const id = s.nextId++
    const old = a.power > 0.5
    emit(s, { type: 'stuff/bird', id, old })
    const vars = { said: `{said${id}}`, SAID: `{SAID${id}}` }
    echo(s, old ? BIRD_OLD_CHAT : BIRD_CHAT, old ? 3 : 2, { vars, delay: [1.2, 3.4] })
    bump(s, old ? BIRD.oldWorth : BIRD.echoWorth, 'bird')
    return
  }
  if (a?.kind === 'squawk') {
    if (age >= BIRD.squawkSec) s.stuff.acts.parrot = { ...a, kind: 'smug', at: now }
    return
  }
  if (a?.kind === 'smug' && age < BIRD.smugSec) return
  // While he talks it listens.
  if (s.senses.talking) {
    if (a?.kind !== 'listen') s.stuff.acts.parrot = { kind: 'listen', at: now, power: 0 }
    return
  }
  // Its words stand where a big win has its number.
  if (bigWinOn(s)) return
  if (b.oldAt !== null && now >= b.oldAt) return speaks(s, true)
  // What he says while it rests it keeps until then. On trial it hardly rests: that is what one is to see of it.
  const gap = s.stuff.trial?.id === 'parrot' ? BIRD.trialGapSec : BIRD.gapSec
  if (b.echoAt !== null && now >= Math.max(b.echoAt - BIRD.breathSec, b.spokeAt + gap) && !midLine(s)) return speaks(s, false)
  // Its head stays over until it has said it.
  if (a && !(a.kind === 'listen' && b.echoAt !== null)) delete s.stuff.acts.parrot
}
