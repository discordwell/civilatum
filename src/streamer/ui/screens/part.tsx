// The night summary and the endings, each from a state the rules reached: `?game=streamer&only=ui-screens&show=<name>`.
// summary: a mid-run day the expert played with its mail read and the guests on call. dead: a silent day chat left.
// early, onTime, late: a run published on day 3, 7 or 12. channel: three dead streams. season: day 20 ran out.
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { fixtureState } from '../../sim/fixtures'
import { feedAudience } from '../../sim/systems/audience'
import type { GameState } from '../../sim/types'
import { PhaseScreen } from '../App'
import { Root } from '../Root'
import { loadState } from '../store'
import { query } from '../url'

function won(day: number): GameState {
  const s = fixtureState('won')
  s.clock.day = day
  s.clock.score = { day, sec: s.clock.score?.sec ?? 194 }
  return s
}

function state(show: string): GameState {
  switch (show) {
    case 'dead': {
      const s = fixtureState('bench')
      playDay(s, makeBot(PROFILES.silent, 3))
      return s
    }
    case 'early':
      return won(3)
    case 'onTime':
      return won(7)
    case 'late':
      return won(12)
    case 'channel':
      return fixtureState('lost')
    case 'season': {
      const s = fixtureState('lost')
      s.clock.day = 20
      s.clock.lostBy = 'season'
      return s
    }
    default: {
      const s = fixtureState('bench')
      feedAudience(s, { tier: 3, progress: 0.31 })
      s.guests.meter = 100
      playDay(s, makeBot({ ...PROFILES.expert, mail: 'answer' }, 7), (x) => {
        if (x.clock.sec > 300) feedAudience(x, { progress: 0.46 })
      })
      return s
    }
  }
}

loadState(state(query().get('show') ?? 'summary'))

export default function ScreensPart() {
  return (
    <Root>
      <PhaseScreen />
    </Root>
  )
}
