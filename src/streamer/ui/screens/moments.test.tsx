// The night summary's moments (play-w3f: "Reacted to 16 of 50 moments" never said what a moment is or which key
// reacts to one). The line names a moment and the keys, and the senses the player has on.
import { describe, expect, it } from 'vitest'
import { fixtureState } from '../../sim/fixtures'
import { AUDIENCE } from '../../sim/systems/audience'
import { happened } from './SummaryScreen'

describe('the summary\'s moments line', () => {
  it('says what a moment is, which keys react, and how long there is', () => {
    const s = fixtureState('summary')
    expect(s.audience.today.moments).toBeGreaterThan(0)
    s.senses.config = { ...s.senses.config, mic: 'off', camera: false }
    const line = happened(s).find((l) => l.startsWith('Reacted to'))!
    expect(line).toContain('like a jackpot or a kill')
    expect(line).toContain(`= or - within ${AUDIENCE.reactSec} s`)
    s.senses.config = { ...s.senses.config, mic: 'level' }
    expect(happened(s).find((l) => l.startsWith('Reacted to'))).toContain('a yell, = or -')
  })
})
