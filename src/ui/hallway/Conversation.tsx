// The doorstep conversation: who answered, what they said, what you can say back, and how it is going, in a panel
// under the world wherever the visit is (a hallway door, the roof's chess table, the lobby couch, the bodega's
// window). Out here you see neither laptop (world.md), so while you do their favor the column only says they keep
// going without you. Until the reveal (neighbors.revealed) the column shows no number: you read them by their face.
import { NEIGHBOR_TUNING, friendshipToAsk, offeredPitches, shutAgainstYou } from '../../sim/systems/neighbors'
import { planDef, planPrice } from '../../sim/systems/compute'
import type { Conversation as Convo, GameState } from '../../sim/types'
import { fmtMoney } from '../../sim/util'
import { neighborSpot } from '../../sim/world'
import { Button, Choice, Delta, Meter, NumberPop, StatusPill, cx, fmtTimer } from '../kit'
import type { Tone } from '../kit'
import { firstName, friendshipShare, lastPitch, whenOpen } from './facts'
import type { Resident } from './facts'
import { lookOf } from './looks'
import type { Mood } from './looks'
import { Portrait } from './Portrait'
import './Conversation.css'

/** How their face looks at this point in the visit. */
export function moodOf(stage: Convo['stage'], friendship: number, ask: number): Mood {
  if (stage === 'agreed' || stage === 'favor') return 'pleased'
  if (stage === 'refused') return 'cross'
  if (friendship < 0) return 'wary'
  if (friendship >= ask - 1) return 'pleased'
  return 'neutral'
}

const STAGE: Record<Convo['stage'], { text: string; tone: Tone }> = {
  greeting: { text: 'Answered the door', tone: 'neutral' },
  pitching: { text: 'Listening', tone: 'info' },
  favor: { text: 'Wants a favor', tone: 'warn' },
  agreed: { text: 'Said yes', tone: 'good' },
  refused: { text: 'Said no', tone: 'bad' },
}

interface Props {
  s: GameState
  convo: Convo
  who: Resident
  onPitch: (pitchId: string) => void
  onFavor: () => void
  onLeave: () => void
}

export function Conversation({ s, convo, who, onPitch, onFavor, onLeave }: Props) {
  const { def, state: neighbor } = who
  const look = lookOf(def.id)
  const ask = friendshipToAsk(def)
  const friendship = neighbor.friendship
  const shown = s.neighbors.revealed
  const mood = moodOf(convo.stage, friendship, ask)
  const said = convo.stage === 'greeting' ? undefined : lastPitch(def, neighbor)
  const offered = offeredPitches(s)
  const used = neighbor.usedPitches.length
  const total = used + Math.max(0, convo.pitchesLeft)
  const busy = s.player.busy
  // Once you start their favor the sim marks it done; until your hands are back you are doing it.
  const doing = convo.stage === 'favor' && neighbor.favorDone && busy?.kind === 'favor' ? busy : null
  const over = convo.stage === 'agreed' || convo.stage === 'refused'
  const lines = convo.line.split('\n').filter(Boolean)
  const need = ask - friendship
  const first = firstName(def)
  const account = neighbor.accountId ? s.compute.accounts.find((a) => a.id === neighbor.accountId) : undefined
  const plan = planDef(account?.plan ?? NEIGHBOR_TUNING.plan)
  const price = planPrice(s, plan.id)
  // Behind a hallway door, or a regular met at their spot (the roof, the lobby couch, the bodega's window).
  const atDoor = neighborSpot(def.id)?.place === 'hallway'
  const note = friendshipNote(convo.stage, shown ? need : null, convo.pitchesLeft)

  return (
    <section className={cx('hw-convo', `hw-convo-${convo.stage}`, doing && 'hw-convo-doing')} aria-label={`Talking to ${first} in ${def.unit}`}>
      <div className="hw-face" style={{ ['--room' as string]: look.room }}>
        <Portrait key={convo.stage} look={look} mood={mood} className="hw-face-art" />
        {convo.stage === 'agreed' && <span className="hw-stamp hw-stamp-yes">Deal</span>}
        {convo.stage === 'refused' && <span className="hw-stamp hw-stamp-no">Nope</span>}
        <div className="hw-face-name">
          <b>{first}</b>
          <small>
            {def.unit}, {def.archetype}
          </small>
        </div>
      </div>

      {doing ? (
        <div className="hw-talk">
          <StatusPill tone="warn" solid pulse className="hw-stage">
            Doing the favor
          </StatusPill>
          <blockquote className="hw-line hw-line-task" key="task">
            <span className="hw-line-narr">{def.favor.ask}</span>
          </blockquote>
          <p className="hw-doing-note">No backing out now. {first} is watching you do it.</p>
        </div>
      ) : (
        <div className="hw-talk">
          <StatusPill tone={STAGE[convo.stage].tone} solid={convo.stage === 'agreed'} className="hw-stage">
            {convo.stage === 'greeting' && !atDoor ? 'Looked up' : STAGE[convo.stage].text}
          </StatusPill>
          {said && (
            <p className="hw-you">
              <span>You:</span> “{said.text}” {shown && <Delta value={said.friendship} suffix=" friendship" />}
            </p>
          )}
          {!said && convo.stage === 'greeting' && <p className="hw-you">{atDoor ? 'You knocked.' : 'You said hello.'}</p>}
          <blockquote className="hw-line" key={convo.line}>
            {convo.stage === 'agreed' && neighbor.favorDone && <span className="hw-line-narr">{def.favor.doneLine}</span>}
            {lines.map((l, i) => (
              <span key={i} className={cx(lines.length > 1 && i < lines.length - 1 && 'hw-line-dim')}>
                {l}
              </span>
            ))}
          </blockquote>
          {/* Who they are, the hint at what lands, in the writers' words and no advice (user, 2026-11-28: "Too many
              words. Having words at the beginning makes it hard."). */}
          <aside className="hw-gossip">
            <b>Word in the building</b>
            {def.bio}
          </aside>
        </div>
      )}

      {doing ? (
        <div className="hw-rapport hw-rapport-behind">
          <p className="hw-behind-note">Both laptops keep going without you.</p>
        </div>
      ) : (
        <div className="hw-rapport">
          {shown && (
            <>
              <div className="hw-rap-head">
                <span>Friendship</span>
                <b className="k-hype-num">
                  <NumberPop value={friendship} at="below" format={fmtSigned} formatDelta={(a) => String(Math.round(a))} />
                  <small> / {ask}</small>
                </b>
              </div>
              <Meter
                value={friendshipShare(friendship, def)}
                tone={friendship >= ask ? 'good' : friendship < 0 ? 'bad' : 'hype'}
                size="lg"
                label={`Friendship with ${first}: ${friendship}. They ask a favor at ${ask}.`}
                marks={[
                  { at: friendshipShare(0, def), tone: 'neutral' },
                  { at: 1, tone: 'warn' },
                ]}
              />
              <div className="hw-rap-scale">
                <span>Door shuts at {fmtSigned(NEIGHBOR_TUNING.shutAt)}</span>
                <span className="hw-rap-goal">Favor at {ask}</span>
              </div>
            </>
          )}
          <div className="hw-pips" aria-label={`${convo.pitchesLeft} pitches left`}>
            <span>Pitches left</span>
            <span className="hw-pip-row">
              {Array.from({ length: total }, (_, i) => (
                <i key={i} className={cx(i < convo.pitchesLeft && 'hw-pip-on')} />
              ))}
            </span>
          </div>
          {note && <p className="hw-rap-note">{note}</p>}
          {!over && (
            <Button size="sm" keyHint="l" className="hw-leave" onClick={onLeave} disabled={busy !== null} title="Walk off. Their door stays shut today.">
              Walk off
            </Button>
          )}
        </div>
      )}

      <div className="hw-act">
        {(convo.stage === 'greeting' || convo.stage === 'pitching') &&
          (offered.length > 0 ? (
            <div className="hw-pitches">
              {offered.slice(0, 3).map((p, i) => (
                <Choice key={p.id} k={String(i + 1)} label={p.text} disabled={busy !== null} onClick={() => onPitch(p.id)} />
              ))}
            </div>
          ) : (
            <p className="hw-empty">You are out of things to say.</p>
          ))}

        {convo.stage === 'favor' &&
          (doing ? (
            <div className="hw-doing">
              <div className="hw-doing-head">
                <b>Back at your laptops in</b>
                <span className="k-hype-num">{fmtTimer(doing.remaining)}</span>
              </div>
              <Meter value={1 - doing.remaining / Math.max(0.01, doing.total)} tone="warn" size="lg" label="Favor progress" />
            </div>
          ) : (
            <div className="hw-favor">
              <div className="hw-favor-ask">
                <small>The favor</small>
                <b>{def.favor.ask}</b>
                <span className="hw-favor-cost">
                  Takes {def.favor.seconds} s. Both laptops keep going without you. Then the account is yours.
                </span>
              </div>
              <Button variant="primary" size="lg" keyHint="Enter" onClick={onFavor} disabled={busy !== null}>
                Do it
              </Button>
            </div>
          ))}

        {convo.stage === 'agreed' && (
          <div className="hw-result hw-result-yes">
            <div>
              <b className="k-hype-num">+1 Claude account</b>
              <span>
                {plan.name}: +{account?.cap ?? plan.cap} usage a day for your agents. You pay {fmtMoney(price)} a day for it, at bedtime.
              </span>
            </div>
            <Button variant="primary" size="lg" keyHint="Enter" onClick={onLeave}>
              Say goodbye
            </Button>
          </div>
        )}

        {convo.stage === 'refused' && (
          <div className="hw-result hw-result-no">
            <div>
              <b className="k-hype-num">Door shut</b>
              <span>
                {/* Fallen as far as a shut door, a morning does not open it again: only doing something for them does. */}
                {shutAgainstYou(s, def.id)
                  ? `${first} won't open that door to you again in a hurry.`
                  : `${first} will hear you out again ${whenOpen(Math.max(1, Math.ceil(neighbor.cooldownDays)))}.`}
              </span>
            </div>
            <Button size="lg" keyHint="Enter" onClick={onLeave}>
              Back away slowly
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

function fmtSigned(n: number): string {
  const r = Math.round(n)
  return r < 0 ? `−${Math.abs(r)}` : String(r)
}

/**
 * The note under the column. `need` is null before the reveal: no number, and no advice either, since nothing
 * says friendship matters until then (world.md "Nothing says it matters"): their face says how it goes.
 */
function friendshipNote(stage: Convo['stage'], need: number | null, left: number): string | null {
  switch (stage) {
    case 'greeting':
      return need === null ? null : `Win ${need} friendship and they ask for a favor.`
    case 'pitching':
      if (left <= 1) return 'Last pitch.'
      if (need === null) return null
      return need === 1 ? 'One more good line.' : `${need} more friendship to go.`
    case 'favor':
      return 'They are in. Do the favor and the account is yours.'
    case 'agreed':
      return 'Expect a knock at your door later. They always come back.'
    case 'refused':
      return 'They will tell the building.'
  }
}
