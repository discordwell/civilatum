// The work laptop as markup: what the screen says, rendered from a real game the way the shell renders it.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { TICK_SEC } from '../../sim/types'
import type { GameState } from '../../sim/types'
import { loadState } from '../store'
import { MAIL_TIP, NOTICES } from './copy'
import { memoryOf } from './memory'
import { WorkScreen } from './WorkScreen'

function atWork(seed = 4): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/startDay' })
  s.mods.workLoad = 20
  for (let i = 0; i < 400 && !s.work.emails.some((e) => e.state === 'open' && e.kind === 'approval'); i++) step(s, TICK_SEC)
  loadState(s)
  return s
}
const html = (): string => renderToStaticMarkup(<WorkScreen />)
const count = (text: string, part: string): number => text.split(part).length - 1

describe('the inbox teaches the rule', () => {
  it('says once, over the list, that not every email wants a reply', () => {
    atWork()
    expect(count(html(), MAIL_TIP)).toBe(1)
  })

  it('stamps a wrong call with what the email wanted', () => {
    const s = atWork()
    const e = s.work.emails.find((x) => x.state === 'open' && x.kind === 'approval')!
    dispatch(s, { type: 'work/email', emailId: e.id, action: 'archive' })
    expect(e.state).toBe('wrong')
    expect(html()).toContain(`It wanted ${e.correct === 'approve' ? 'Approve' : 'Deny'}.`)
  })
})

describe('the desktop around the windows', () => {
  it('counts the mailbox in whole items, however fractional the grade tally is', () => {
    const s = atWork()
    s.job.today.handled = 1.829
    s.job.today.fumbled = 1
    expect(html()).toContain('Items: 1,907<')
  })

  it('keeps the Agency Notice where you left it across a glance away, and threatens nothing it will not do', () => {
    const s = atWork()
    memoryOf(s).notice.index = 2
    expect(html()).toContain(NOTICES[2]!.text)
    // The screen unmounts while you look away; the notice is still on the same page when you come back.
    expect(html()).toContain(NOTICES[2]!.text)
    for (const n of NOTICES) expect(`${n.text} ${n.small}`).not.toMatch(/\block/i)
  })
})

describe('the SOC says what an offline system costs', () => {
  it('on the isolated tile, on the restore button and in the status bar, in work hours only', () => {
    const s = atWork()
    s.incident.active = true
    const [imaging, ready] = s.incident.nodes
    imaging!.state = 'isolated'
    imaging!.timer = 20
    ready!.state = 'isolated'
    ready!.timer = 0
    const work = html()
    expect(work).toContain(`title="${imaging!.name}: Offline: costs job security. Restore in 0:20"`)
    expect(work).toMatch(/<span class="wsoc-st">Offline: costs job security<\/span>/)
    expect(work).toMatch(/title="Back online\. Offline, it costs job security in work hours\."/)
    expect(work).toContain('2 offline: costing job security')
    s.clock.minute = 18 * 60
    const evening = html()
    expect(evening).not.toContain('costs job security<')
    expect(evening).not.toContain('costing job security')
  })
})
