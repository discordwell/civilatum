// (user, 2026-12-15) "Silence doesn't end a stream but people do ask, 'Are you okay?' People react to silence. You
// don't have to be talking all the time but people will start wondering what's going on. You'll start losing
// followers and they'll say stuff in chat."
// Chat's side of it. Short quiet is free. From CHAT.silence's first step chat asks where he went, harder at each step
// and again every so often past the last, and a share of its ordinary lines wonder too (feed.ts). The first talk after
// it gets one relieved wave. Talk is what the senses count: the microphone hearing speech, or a Say line on the air.
// The fans who leave are the audience's (audience/index.ts).
import { SILENCE_CHAT } from '../../../content/chat'
import { pick } from '../../rng'
import { dayOne } from '../../dayOne'
import type { GameState } from '../../types'
import { echo, remark, startWave, wave, wonderStep } from './feed'
import { stageOf } from './stage'
import { CHAT } from './tuning'

const { steps, againSec } = CHAT.silence
const last = steps[steps.length - 1]!

/** How many times chat has asked after `sec` with no talk: once at each step, then once every againSec. */
export function askedAfter(sec: number): number {
  const passed = steps.filter((t) => sec >= t).length
  return passed < steps.length ? passed : passed + Math.floor((sec - last) / againSec)
}

/** Each live tick: chat asks once more as the silence passes each step, and is relieved once it ends. */
export function tickSilence(s: GameState): void {
  if (dayOne(s)) return // nobody asks where he went while he is being shown how this works
  const c = s.chat
  const asked = askedAfter(s.senses.silentSec)
  if (asked > c.asked) {
    c.asked = asked
    const step = wonderStep(c)
    remark(s, SILENCE_CHAT.steps[step]!, 2 + step)
    if (step > 0 && !stageOf(s)) startWave(s, 'deadAir', 0.4 + 0.2 * step)
  } else if (asked < c.asked) {
    // He talked: the silence is over.
    c.asked = 0
    if (stageOf(s)) return
    wave(s, pick(c.dice, SILENCE_CHAT.relief), 1.2)
    echo(s, SILENCE_CHAT.relieved, 2)
  }
}
