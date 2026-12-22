// The guest's email answered from wherever the keys are (play-w3d defect 10). On day 12 the trq212 email's 60 s ran
// out during a Last Exit playtest: every key was the build's, the inbox was out of sight, and the email lapsed unseen.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CLOCK } from '../../../sim/systems/clock'
import { GUESTS_TUNING } from '../../../sim/systems/guests'
import { onCall } from '../../../sim/systems/guests'
import { createGame, dispatch } from '../../../sim/core'
import { rectPx, windowOf } from '../../../sim/systems/desk'
import { fixtureState } from '../../../sim/fixtures'
import { playSec, playUntil } from '../../../sim/testkit'
import type { GameState } from '../../../sim/types'
import { liveKey } from '../../keys'
import type { KeyPress } from '../../keys'
import { loadState } from '../../store'
import { alertsBox } from '../../desk/Frame'
import { meets } from '../../desk/geometry'
import { CallLayer } from './CallLayer'
import { CARD_SEC, inviteSpot } from './InviteCard'

/** Day 3, keys only, the guest's email just in, and a playtest of the build under way in the focused Roblox window. */
function invitedWhilePlaying(): GameState {
  const s = createGame(12)
  dispatch(s, { type: 'stream/senses', mic: 'off', camera: false })
  s.clock.day = 3
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'build/playtest' })
  dispatch(s, { type: 'desk/show', pane: 'roblox' })
  s.guests.meter = 99.99
  playUntil(s, (x) => x.inbox.mail.some((m) => m.kind === 'invite'), undefined, 30)
  return s
}

const press = (s: GameState, k: KeyPress): boolean => {
  const out = liveKey(k, s)
  for (const a of out ?? []) dispatch(s, a)
  return out !== null
}
const altY: KeyPress = { code: 'KeyY', key: 'y', alt: true }
const altN: KeyPress = { code: 'KeyN', key: 'n', alt: true }

const draw = (s: GameState): string => {
  loadState(s)
  return renderToStaticMarkup(<CallLayer s={s} />)
}

describe("the guest's email while a game has the keys", () => {
  it('is accepted with Alt+Y from inside a playtest, and the guest comes on call', () => {
    const s = invitedWhilePlaying()
    expect(s.desk.focus).toBe('roblox')
    expect(s.build.playtest).not.toBeNull()
    expect(press(s, altY)).toBe(true)
    expect(onCall(s)).toBe(true)
    expect(s.inbox.mail.find((m) => m.kind === 'invite')!.state).toBe('done')
  })

  it('is turned down with Alt+N from inside a playtest: the meter falls to half', () => {
    const s = invitedWhilePlaying()
    press(s, altN)
    expect(onCall(s)).toBe(false)
    expect(s.guests.meter).toBe(50)
    expect(s.inbox.mail.find((m) => m.kind === 'invite')!.state).toBe('done')
  })

  it('leaves Alt+Y and Alt+N to the browser when no email waits', () => {
    const s = invitedWhilePlaying()
    press(s, altY)
    expect(press(s, altY)).toBe(false)
    expect(press(s, altN)).toBe(false)
  })

  it('shows over the window being played with its clock and both keys, and not once it is answered', () => {
    const s = invitedWhilePlaying()
    const html = draw(s)
    expect(html).toContain('data-invite="invite-')
    expect(html).toMatch(/Accept<kbd class="sm-key">(⌥|Alt )Y<\/kbd>/)
    expect(html).toMatch(/Not now<kbd class="sm-key">(⌥|Alt )N<\/kbd>/)
    expect(html).toMatch(/class="left">(1:00|0:5\d)</) // its 60 s, just begun
    press(s, altY)
    expect(draw(s)).not.toContain('data-invite')
  })

  // verify-keysplay-w3e-r1: over the playtest, the card lay on two donation alerts, their ends showing past it.
  it('keeps clear of the facecam and of the stream alerts over the window being played', () => {
    for (const fixture of ['playtest', 'midRun'] as const) {
      const s = fixtureState(fixture, 7)
      dispatch(s, { type: 'desk/show', pane: fixture === 'playtest' ? 'roblox' : 'deadwatch' })
      const at = inviteSpot(s)
      const card = { x: at.x, y: at.y, width: at.width, height: 108 }
      expect(meets(card, alertsBox(s.desk)), fixture).toBe(false)
      expect(meets(card, rectPx(windowOf(s.desk, 'facecam')!.rect)), fixture).toBe(false)
      expect(meets(card, rectPx(windowOf(s.desk, s.desk.focus)!.rect)), fixture).toBe(true)
    }
  })

  // verify-keysplay-w3e-r3: for up to 60 s the card lay over the top-left readout of the game being played (the
  // build's distance and timer, Deadwatch's score).
  it("folds after its first seconds into a strip on the frame's bottom edge, still answered by Alt+Y", () => {
    const s = invitedWhilePlaying()
    expect(draw(s)).toContain('data-invite="invite-')
    playSec(s, CARD_SEC + 0.5)
    const html = draw(s)
    expect(html).not.toContain('data-invite="')
    const tags = html.slice(html.indexOf('class="sm-edge-tags"'))
    expect(tags).toContain('data-invite-strip="invite-')
    expect(tags).toMatch(/Accept<kbd class="sm-key">(⌥|Alt )Y<\/kbd>/)
    expect(tags).toMatch(/Not now<kbd class="sm-key">(⌥|Alt )N<\/kbd>/)
    expect(tags).not.toContain('sm-edge-tag buzz') // the strip takes the meter's place
    expect(press(s, altY)).toBe(true)
    expect(onCall(s)).toBe(true)
    expect(draw(s)).not.toContain('data-invite-strip')
  })

  it('gives way to the inbox while the inbox shows that email with its own buttons', () => {
    const s = invitedWhilePlaying()
    const m = s.inbox.mail.find((x) => x.kind === 'invite')!
    dispatch(s, { type: 'desk/focus', pane: 'inbox' })
    expect(draw(s)).toContain('data-invite')
    dispatch(s, { type: 'inbox/open', id: m.id })
    expect(draw(s)).not.toContain('data-invite')
  })
})

describe('a guest meter full too late in the stream', () => {
  it('says why the guest writes next stream', () => {
    const s = createGame(12)
    dispatch(s, { type: 'clock/goLive' })
    playSec(s, CLOCK.liveSec - GUESTS_TUNING.inviteFits + 5)
    s.guests.meter = 100
    playSec(s, 1)
    expect(s.guests.invite).toBe('due')
    expect(draw(s)).toContain(`${s.guests.next} writes next stream: too late today for a visit`)
  })
})

describe("a guest's open line", () => {
  // play-w3d defect 4: the replies showed no key, though chat's asks do.
  // play-w3f defect 3: in a playtest the card named only Alt+1, which takes the keys from the car.
  it("names the keyboard's way to answer: T in the playtest, the key that reaches the Say box elsewhere", () => {
    const s = invitedWhilePlaying()
    press(s, altY)
    playUntil(s, (x) => x.guests.visit?.open != null, undefined, 30)
    expect(draw(s)).toContain('T sends the reply marked T')
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    expect(draw(s)).toMatch(/or (⌥|Alt )1 and send the Say line to them/)
  })
})
