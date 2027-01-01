// You, cut out over the stream like a VTuber, with what you say in a bubble; under a light, the mood it wants.
// (user, 2026-12-14) "This is you": the cartoon wearing the player's expression. The player's video is never drawn.
import type { CSSProperties } from 'react'
import { onAir } from '../../../sim/systems/desk'
import { heldFace } from '../../../sim/systems/lights'
import { fillChannel } from '../../../identity/channel'
import { channel } from '../../../identity/record'
import { onCall } from '../../../sim/systems/guests'
import { askedNow, happeningOn } from '../../../sim/systems/happening'
import { handsOnGame } from '../../../sim/systems/senses'
import { worn } from '../../../sim/systems/stuff'
import type { GameState } from '../../../sim/types'
import { faceBig, faceBox, faceCut, faceSide, slots } from '../../desk/stream'
import type { Box } from '../../desk/stream'
import { leaving } from '../../live/loud'
import { YouFace } from '../../senses/YouFace'
import { HUES, Typed } from '../chat/Line'
import { faceNow } from './you'
import type { FaceNow } from './you'
import { lineNow, tDoes } from '../../line'
import type { LineNow } from '../../line'
import { useSayLine } from '../../say'
import { BehindFace, OnFace } from '../../stuff/OnFace'
import './facecam.css'

/** The keys that help, at the foot of the bubble's place. T is an empty bubble that waits for his words. */
function FaceHint({ hint, does }: { hint: FaceNow['hint']; does?: string }) {
  if (!hint) return null
  if (hint === 'faces')
    return (
      <span className="sm-face-hint">
        <kbd className="sm-key">=</kbd> grin <kbd className="sm-key">-</kbd> rage
      </span>
    )
  if (hint === 'here')
    return (
      <span className="sm-face-hint" data-t="here">
        <kbd className="sm-cap">T</kbd>
        {does}
      </span>
    )
  if (hint === 'ad' || hint === 'guest' || hint === 'name')
    return (
      <span className="sm-face-hint" data-t={hint}>
        <kbd className="sm-cap">T</kbd>
        {hint === 'ad' ? <b className="sm-qa-ad">#ad</b> : hint === 'guest' ? 'answers' : 'shout out'}
      </span>
    )
  return (
    <span className="sm-face-hint opens" data-t="line">
      <kbd className="sm-cap">T</kbd>
      talk
      <i className="sm-caret" />
    </span>
  )
}

/** Silent for so long in a game, its T asks for his hand. */
const UNHEARD_SEC = 9

/** A line of more letters than this is long. */
const LONG_LINE = 50

/** The line that T opened: his own words as he types them, or the ready-made ones in grey. */
function TypedLine({ line: { typed, ready, picked, name, to } }: { line: LineNow }) {
  const at = name && ready ? ready.indexOf(name) : -1
  return (
    <span className={`sm-line${picked ? ' picked' : ''}${typed.length > LONG_LINE ? ' long' : ''}`} data-line>
      <span>
        {to && <><b className="sm-rb">{to}</b>{'! '}</>}
        {typed}
        {!picked && <i className="sm-caret" />}
        {ready !== null && (
          <span className={picked ? undefined : 'ready'}>
            {at < 0 ? ready : <>{ready.slice(0, at)}<b className="sm-rb">{name}</b>{ready.slice(at + name!.length)}</>}
          </span>
        )}
      </span>
      <kbd className="sm-cap">{typed ? '↵' : 'T'}</kbd>
    </span>
  )
}

function FaceBubble({ now }: { now: FaceNow }) {
  const b = now.bubble
  return b && <span className={`sm-face-says ${b.kind}${b.shout ? ' shout' : ''}`} data-caption={b.kind === 'typed' || undefined} data-callout={b.kind === 'callout' || undefined}>{b.text}</span>
}

/** A name of more letters than this is set narrow, to stand on one row, and an answer smaller, to stand on three. */
const LONG_NAME = 18
const LONG_ANSWER = 40
/** And under a question of more the key has a row of its own. */
const LONG_ASK = 34

/** What a viewer types, as it stands over your head. */
function Viewer({ s, who, text, id, back, t, grin }: { s: GameState; who: { from: string; hue: number }; text: string; id: number; back?: boolean; t?: string | null; grin?: boolean }) {
  const name = fillChannel(who.from, channel())
  return (
    <span className={`sm-qa-q${back ? ' back' : ''}${text.length > LONG_ASK ? ' long' : ''}`}>
      <span className="who">
        <b className={name.length > LONG_NAME ? 'long' : undefined} style={{ color: HUES[who.hue % HUES.length] }}>
          {name}
        </b>{' '}
        <Typed text={text} at={{ seed: s.seed, id }} />
      </span>
      {t && (
        // Nobody has heard him for a while, and it costs him: chat cheered at his new game while Interest went from 57 to 30, and he did not see why (a newcomer, 2026-12-29).
        <span className="sm-qa-t" data-t="answer" data-now={(handsOnGame(s) !== null && s.senses.silentSec > UNHEARD_SEC) || undefined}>
          <span>
            <kbd className="sm-cap">T</kbd>
            {t}
          </span>
          {grin && (
            <span>
              <kbd className="sm-cap">=</kbd>
              smile
            </span>
          )}
        </span>
      )}
    </span>
  )
}

/**
 * Under your head is a terminal as wide as you: what you type into it stands right over you, so you talk to the side. So you do with a guest over you, whose face
 * it would lie on (a stranger, 2026-12-29).
 * While chat leaves nobody types there, and the side has the seconds left (desk/StreamView.tsx Last).
 */
function toTheSide(s: GameState): boolean {
  if (!faceCut(s) || (leaving(s) !== null && handsOnGame(s) !== 'deadwatch')) return false
  if (onCall(s)) return true
  const f = faceBox(s)
  return slots(s).some((x) => x.pane.startsWith('term:') && x.form === 'narrow' && x.x < f.x + f.w && f.x < x.x + x.w)
}

/**
 * Who asks, your answer as you say it, and what they make of that: over your head, where somebody who only sees the stream
 * has all of the joke. Under a light its word has that place, and a guest says his own line himself.
 */
function Answering({ s, now }: { s: GameState; now: FaceNow }) {
  const { answer: e, asked } = now
  const types = s.senses.line.open !== null
  const at = `sm-qa${toTheSide(s) ? ' side' : ''}`
  if (asked && !s.lights.on) return <span className={at} data-cover><Viewer s={s} who={asked} text={asked.text} id={asked.id} t={types || (asked.does === 'answers' && tDoes(s) !== 'answer') ? null : asked.does} grin={asked.grin} /></span>
  if (!e || types) return null
  // Nor over a guest's face: chat's words stand in chat then.
  const who = s.lights.on || onCall(s) ? null : e.asker
  // With a guest or a light's word over your head a sponsor's sign goes into the bubble.
  const low = onCall(s) || s.lights.on !== null
  const sign = e.ad && <span className="sm-qa-ad">#ad</span>
  return (
    <span className={`${at}${low ? ' low' : ''}`} data-answer data-cover>
      {who && <Viewer key={String(e.back)} s={s} who={who} text={e.back ? who.back : who.asked} id={0} back={e.back} />}
      {!low && sign}
      <span className={`sm-qa-a${e.says.length > LONG_ANSWER ? ' long' : ''}`}>
        {low && sign}
        {e.says.slice(0, e.upto)}
        <i>{e.says.slice(e.upto)}</i>
      </span>
    </span>
  )
}

/** What he wears takes room over his head: his hat, more when it takes him along, and a horse, while it is up there. */
function hatted(s: GameState): string | undefined {
  const { hat, horse } = s.stuff.acts
  const on = worn(s)
  const age = s.clock.sec - (horse?.at ?? 0)
  const ridden = horse?.kind === 'walk' && age > 3 && age < 10 + on.filter((x) => x === 'horse').length
  const up = hat?.kind === 'lift'
  // Right under a light's word nothing goes higher.
  if (faceBig(s)) return ridden ? 'under' : on.includes('hat') ? 'on' : undefined
  return ridden ? (up ? 'both' : 'horse') : up ? 'up' : on.includes('hat') ? 'on' : undefined
}

/** Over your head, or beside it: what you say, or what helps. */
export function FaceTop({ s, now }: { s: GameState; now: FaceNow }) {
  useSayLine(s)
  const line = lineNow(s)
  const aside = toTheSide(s)
  const says = line ? (
    <TypedLine line={line} />
  ) : (
    <>
      <FaceBubble now={now} />
      {/* One thing at a time: his answer had "T answers" across it, or over its tail (three newcomers, 2026-12-29). */}
      <FaceHint hint={now.answer ? null : now.hint} does={askedNow(s)?.does} />
    </>
  )
  return (
    <span className="sm-face-top" data-expr={s.senses.expr} data-hat={hatted(s)} data-bird={worn(s).includes('parrot') || undefined}>
      <Answering s={s} now={now} />
      {aside ? <span className="sm-face-beside">{says}</span> : says}
    </span>
  )
}

/** What the light is about, where it is off the stream: a newcomer was to be THRILLED over the mail and had no idea at what (2026-12-29). */
function about(s: GameState): string | null {
  const l = s.lights.on
  if (l?.cue !== 'crash' && l?.cue !== 'oneshot') return null
  const t = s.agents.terminals.find((x) => x.scene)
  return !t || (onAir(s.desk).panes[`term:${t.id}`] ?? 0) > 0 ? null : `claude ${t.id} ${l.cue === 'crash' ? 'crashed' : 'did it in one'}`
}

const WANTS = { happy: { word: 'THRILLED', key: '=' }, angry: { word: 'FURIOUS', key: '–' } } as const

/**
 * The face a light wants, large, and a ring that fills while yours is the one: full, it is nailed. It had shown the seconds left, and a stranger who held her face
 * waited for it to fill (2026-12-29). Over your head at the stream's top,
 * or worn on your chest where something else has the top. `over` is your face on the stream.
 */
export function Mood({ s, over, worn = false }: { s: GameState; over?: Box; worn?: boolean }) {
  const l = s.lights.on
  if (!l || l.cue === 'lesson') return null
  const w = WANTS[l.feeling], why = about(s)
  const at = over && ({ '--mid': `${over.x + over.w / 2}px`, '--over': `${over.w}px` } as CSSProperties)
  const held = heldFace(l), nailed = held >= 1
  return (
    <div className={`sm-mood ${l.feeling}${l.face === 'right' ? ' right' : ''}${over ? ' over' : ''}${worn ? ' worn' : ''}${nailed ? ' nailed' : ''}`} style={at} role="status" data-mood={l.feeling}>
      <i className="sm-ring" style={{ '--left': held.toFixed(3) } as CSSProperties} />
      <span>
        {nailed ? 'NAILED IT' : l.face === 'right' ? 'HOLD IT' : w.word}
        {why && <small>{why}</small>}
      </span>
      {l.face !== 'right' && !nailed && <kbd className="sm-cap">{w.key}</kbd>}
    </div>
  )
}

export function FaceOut({ s }: { s: GameState }) {
  const now = faceNow(s)
  return (
    <>
      <BehindFace s={s} />
      <YouFace className="sm-face" cut left={faceSide(s) === 'left'} pose={now.pose} mood={now.mood} voice={now.voice} label={now.label} />
      <FaceTop s={s} now={now} />
      <OnFace s={s} tag={!s.lights.on && !happeningOn(s) && !s.build.launch} />
    </>
  )
}
