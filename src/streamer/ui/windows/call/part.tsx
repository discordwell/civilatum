// The call layer on the live screen: `?game=streamer&only=ui-windows-call&stage=<call|bye|buzz|invite|read>`.
// call: a guest on call with a line open and code on stream. bye: the call just ended, the goodbye on the tile. buzz:
// the meter and a sponsor's deals on the frame's edge. invite: the guest's email just in, the inbox open. read: an ad
// read under way. `&guest=<n>` brings the roster's nth guest instead of the first. Still unless `&run=1`.
import { useEffect } from 'react'
import { MAIL_BY_ID, ROSTER } from '../../../content/mail'
import { createGame, dispatch, step } from '../../../sim/core'
import { feedAudience } from '../../../sim/systems/audience'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { TICK_SEC } from '../../../sim/types'
import { installKeys } from '../../keys'
import { LiveScreen } from '../../live/LiveScreen'
import { Root } from '../../Root'
import { loadState, startTicker } from '../../store'
import { query } from '../../url'

const tick = (s: GameState, sec: number): void => {
  for (let i = 0; i < Math.round(sec / TICK_SEC); i++) {
    dispatch(s, { type: 'stream/voice', speaking: true, level: 0.6, yell: false })
    step(s, TICK_SEC)
  }
}

/** Open a mail, type its reply out and take its first choice. */
function take(s: GameState, def: string): void {
  deliver(s, def, s.clock.sec)
  const m = s.inbox.mail.at(-1)!
  dispatch(s, { type: 'inbox/open', id: m.id })
  dispatch(s, { type: 'inbox/type', keys: 30 })
  const choice = MAIL_BY_ID[def]!.choices.findIndex((c) => c.verb !== 'archive')
  dispatch(s, { type: 'inbox/choose', id: m.id, choice })
}

function setUp(stage: string): GameState {
  const s = createGame(21)
  s.clock.day = 5
  s.audience.fans = 61_000
  dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
  feedAudience(s, { tier: 3, progress: 0.3 })
  dispatch(s, { type: 'desk/preset', slot: 1 }) // Split: code left, Gacha right
  dispatch(s, { type: 'clock/goLive' })
  tick(s, 40)
  if (stage === 'buzz' || stage === 'read') {
    s.guests.meter = 64
    s.guests.told = 50
    take(s, 'throne-seat')
    take(s, 'juicer-energy')
    tick(s, 6)
    if (stage === 'read') {
      dispatch(s, { type: 'inbox/adRead' })
      tick(s, 2.4)
    }
    return s
  }
  s.guests.meter = 100
  s.guests.next = ROSTER[Number(query().get('guest') ?? 0) % ROSTER.length]!.id
  tick(s, 6)
  const invite = s.inbox.mail.find((m) => m.kind === 'invite')!
  dispatch(s, { type: 'inbox/open', id: invite.id })
  if (stage === 'invite') {
    dispatch(s, { type: 'desk/focus', pane: 'inbox' })
    return s
  }
  dispatch(s, { type: 'inbox/choose', id: invite.id, choice: 0 })
  dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
  tick(s, 30) // the first line goes by unanswered; the second is open now
  if (stage === 'bye') {
    s.guests.visit!.endsAt = s.clock.sec + 0.5
    tick(s, 1)
  }
  return s
}

const q = query()
const s = setUp(q.get('stage') ?? 'call')
// `&frame=c,r,w,h` moves the frame, to see the layer in a small one.
const f = q.get('frame')?.split(',').map(Number)
if (f?.length === 4) dispatch(s, { type: 'desk/frame', rect: { c: f[0]!, r: f[1]!, w: f[2]!, h: f[3]! } })
loadState(s)

export default function CallPart() {
  useEffect(() => installKeys(), [])
  useEffect(() => (q.get('run') === '1' ? startTicker() : undefined), [])
  return (
    <Root>
      <LiveScreen />
    </Root>
  )
}
