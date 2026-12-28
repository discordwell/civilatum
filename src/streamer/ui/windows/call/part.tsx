// A visit and the mail's deals: `?game=streamer&only=ui-windows-call&stage=<name>`. The visit: invite, the guest's email
// just in; come, they drop in; call, their line is on and they say it; wait, doze, no answer yet; glad, lost, cross, how
// they take an answer, one that misheard them and none; bye, the wave; sink, they go. buzz: the meter and a sponsor's deals at
// the foot of chat. read: an ad read under way. `&guest=<n>` brings the roster's nth guest instead of the first,
// `&line=<n>` their nth line. Still unless `&run=1`.
// Scroll below the desk to see the four guests. Choose an expression to enlarge it.
import { useEffect, useState } from 'react'
import { MAIL_BY_ID, ROSTER } from '../../../content/mail'
import type { FaceMood, FaceVoice, PoseInput } from '../../../senses/avatar/types'
import { Vtuber } from '../../../senses/vtuber/Vtuber'
import { createGame, dispatch, step } from '../../../sim/core'
import { feedAudience } from '../../../sim/systems/audience'
import { GUESTS_TUNING, openLine } from '../../../sim/systems/guests'
import { deliver } from '../../../sim/systems/inbox'
import type { GameState } from '../../../sim/types'
import { TICK_SEC } from '../../../sim/types'
import { installKeys } from '../../keys'
import { LiveScreen } from '../../live/LiveScreen'
import { Root } from '../../Root'
import { loadState, startTicker } from '../../store'
import { query } from '../../url'
import './part.css'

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
  dispatch(s, { type: 'clock/skipTutorial' }) // day 2, with a terminal
  s.clock.day = 5
  s.audience.fans = 61_000
  dispatch(s, { type: 'stream/senses', mic: 'level', camera: false })
  feedAudience(s, { tier: 3, progress: 0.3 })
  dispatch(s, { type: 'desk/layout', slot: 1 }) // half Gacha, half code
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
  s.guests.said[s.guests.next] = Number(query().get('line') ?? 0)
  tick(s, 6)
  const invite = s.inbox.mail.find((m) => m.kind === 'invite')!
  dispatch(s, { type: 'inbox/open', id: invite.id })
  if (stage === 'invite') return s
  dispatch(s, { type: 'inbox/choose', id: invite.id, choice: 0 })
  dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
  if (stage === 'come') return s
  tick(s, 3)
  dispatch(s, { type: 'guests/answer', id: s.guests.visit!.open!.id, option: 1 })
  tick(s, SECONDS[stage] ?? SECONDS.call!) // since the greeting; their first line opens at 15
  const open = openLine(s)
  if (open && (stage === 'glad' || stage === 'lost'))
    dispatch(s, { type: 'guests/answer', id: open.id, option: (stage === 'lost' ? open.def.ask.misheard : (open.def.ask.misheard + 1) % 3) as 0 | 1 | 2 })
  if (stage === 'glad' || stage === 'lost') tick(s, 1)
  if (stage === 'bye' || stage === 'sink') {
    s.guests.visit!.endsAt = s.clock.sec
    tick(s, stage === 'bye' ? 1 : GUESTS_TUNING.byeSec - 0.8)
  }
  return s
}
/** How long after the greeting was answered each stage of the visit is. */
const SECONDS: Record<string, number> = { hello: 0.5, watch: 8, call: 16.6, wait: 22, doze: 31, glad: 18, lost: 18, cross: 36, bye: 1, sink: 1 }

const q = query()
const s = setUp(q.get('stage') ?? 'call')
// Nobody has been at the keys: chat is still here all the same.
s.audience.interest = 58
s.audience.deadSec = 0
loadState(s)

type Expression = { name: string; mood: FaceMood; pose?: PoseInput; voice?: FaceVoice }
const shut = { openScreenLeft: 0, openScreenRight: 0 }
const wide = { openScreenLeft: 1, openScreenRight: 1 }
const talking: Expression = { name: 'Talking', mood: 'neutral', voice: { talk: 1 } }
const expressions: Expression[] = [
  { name: 'At rest', mood: 'neutral', pose: { mouth: { open: 0, smile: 0.25 } } },
  { name: 'Happy', mood: 'happy', pose: { eyes: shut, mouth: { open: 1, smile: 1 }, head: { pitch: -8 } } },
  {
    name: 'Angry',
    mood: 'frustrated',
    pose: { eyes: wide, brows: { furrow: 1 }, mouth: { open: 0.95, frown: 0 } },
  },
  {
    name: 'Surprised',
    mood: 'neutral',
    pose: {
      eyes: wide,
      brows: { raiseScreenLeft: 1, raiseScreenRight: 1, furrow: 0 },
      mouth: { open: 0.85, smile: 0, pucker: 0.94 },
    },
  },
  {
    name: 'Asleep',
    mood: 'bored',
    pose: { eyes: shut, mouth: { open: 0, frown: 0.2 }, head: { roll: 10, pitch: 12 } },
  },
  talking,
]

function GuestGallery() {
  const [large, setLarge] = useState(talking)
  return (
    <section className="call-gallery" aria-label="Call guests" onKeyDown={(e) => e.stopPropagation()}>
      <div className="call-lineup">
        {ROSTER.map(({ id, color }) => (
          <figure key={id} style={{ color }}>
            <div>
              <Vtuber who={id} cut label={`${id} ${large.name}`} {...large} />
            </div>
            <figcaption>{id}</figcaption>
          </figure>
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">Guest</th>
            {expressions.map((e) => (
              <th scope="col" key={e.name}>
                <button type="button" aria-pressed={large === e} onClick={() => setLarge(e)}>
                  {e.name}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ROSTER.map(({ id, color }) => (
            <tr key={id}>
              <th scope="row" style={{ color }}>{id}</th>
              {expressions.map((e) => (
                <td key={e.name}>
                  <div>
                    <Vtuber who={id} cut label={`${id} ${e.name}`} {...e} at={e === talking ? undefined : 0.5} />
                  </div>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

export default function CallPart() {
  useEffect(() => installKeys(), [])
  useEffect(() => (q.get('run') === '1' ? startTicker() : undefined), [])
  return (
    <div className="call-part">
      <Root>
        <LiveScreen />
      </Root>
      <GuestGallery />
    </div>
  )
}
