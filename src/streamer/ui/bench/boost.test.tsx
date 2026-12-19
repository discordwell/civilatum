// The new project's boost ends where the Cost gauge says so (play-first10: day 2's bench read three times day 1's price
// a point, and nothing said the new project's 3× had ended the day before).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TIERS } from '../../builds'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import type { GameState } from '../../sim/types'
import { newGame, nextDay } from '../../sim/testkit'
import { Gauges, useGauges } from './Panels'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ')

function bench(s: GameState) {
  const h = s.agents.harnesses[0]!
  function Shown() {
    return <Gauges s={s} h={h} m={useGauges(s, h)} />
  }
  const html = renderToStaticMarkup(<Shown />)
  const cost = html.slice(html.indexOf('Cost'), html.indexOf('Bugs'))
  return { all: text(html), cost: text(cost) }
}

describe("the new project's boost at the Cost gauge", () => {
  it('says 3× while it holds, over on the first bench after it ended, and nothing after', () => {
    const s = newGame(3)
    const bot = makeBot(PROFILES.careful, 3)
    let ended = 0
    for (let day = 1; day <= 6 && ended < 2; day++) {
      const at = bench(s)
      if (s.build.points < TIERS[1]!.points) {
        expect(at.cost, `day ${day}`).toContain('3× boost')
        expect(at.cost, `day ${day}`).not.toContain('over')
      } else if (ended === 0) {
        expect(at.cost, `day ${day}`).toContain('3× boost over')
        expect(at.all, `day ${day}`).toContain(`The new project's 3× ended at ${TIERS[1]!.title}`)
        ended++
      } else {
        expect(at.cost, `day ${day}`).not.toContain('boost')
        expect(at.all, `day ${day}`).not.toContain('ended at')
        ended++
      }
      playDay(s, bot)
      nextDay(s)
    }
    expect(ended, 'the careful bot crosses the first build inside six days').toBe(2)
  })
})
