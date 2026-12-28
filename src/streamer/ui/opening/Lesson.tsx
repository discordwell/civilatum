// (user, 2026-12-22) "Then it'll give you streaming 101: play a game, make exaggerated facial expressions, call out
// superchats / key subscribers." One line at a time where the work row will be, with the key that does it; with nothing to
// say there is no line.
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { LESSON_SAY } from '../../content/waiting'
import type { FaceMood } from '../../senses/avatar/types'
import { isGamePane, shownOn } from '../../sim/systems/desk'
import { LESSONS, allLearned, lessonOf, lessonsOver } from '../../sim/systems/intro'
import type { Lesson as LessonId } from '../../sim/systems/intro/types'
import type { GameState } from '../../sim/types'
import { stillOf } from '../desk/stills'
import { fmtMoney } from '../format'
import { LESSON_GAMES } from '../keys'
import { paneTitle } from '../panes'
import { offerName } from '../say'
import { YouFace } from '../senses/YouFace'
import { act } from '../store'
import { FaceCheck } from './FaceCheck'

const spokenYears = ['', 'a year', 'two years', 'three years', 'four years', 'five years', 'six years']

const keepKeys = (e: { preventDefault(): void }): void => e.preventDefault()

/** One line: its words, small print under them, what does it, and a picture before it. */
interface Says {
  id: string
  look?: 'long' | 'happy' | 'angry' | 'name'
  say: ReactNode
  sub?: string
  pic?: ReactNode
  does?: ReactNode
}

function saysNow(s: GameState, lesson: LessonId | null): Says | null {
  const { face, paid, months } = s.intro
  const r = s.chat.rainbow
  const name = r && <mark>{r.name}</mark>
  if (allLearned(s)) return lessonsOver(s) ? null : { id: 'done', say: "That's streaming." }
  switch (lesson) {
    case 'game':
      // Said once: with a game on, the game says the rest.
      if (shownOn(s.desk).some(isGamePane)) return null
      return { id: 'game', say: 'Play a game.', does: LESSON_GAMES.map((pane, i) => <Game key={pane} s={s} pane={pane} n={i + 1} />) }
    case 'face':
      if (face.step === 'told')
        return {
          id: 'told',
          look: 'long',
          pic: <Phone s={s} />,
          // (user, 2026-12-22) The owner's words, but for the capital.
          say: "Look, people are watching your face in the corner of their phone. There's no such thing as hamming it up too much!",
          sub: 'Just, uh, try not to be mad when you hit the Gacha Gamblor jackpot, or happy about losing your Deadwatch streak.',
          does: (
            <button className="d1-btn" onMouseDown={keepKeys} onClick={() => act({ type: 'intro/read' })}>
              Got it <kbd className="sm-cap">↵</kbd>
            </button>
          ),
        }
      return {
        id: face.step,
        look: face.step,
        say: s.lights.on?.face === 'right' ? 'There it is. Hold it.' : face.step === 'happy' ? 'Green light: you are thrilled.' : 'Red light: you are furious.',
        sub: s.senses.config.camera ? 'Bigger than feels right.' : undefined,
        does: <FaceCheck s={s} />,
      }
    case 'superchat':
      return r && { id: 'superchat', look: 'name', say: <>{name} just paid you {fmtMoney(paid)}. Say the name.</> }
    case 'subscriber':
      return r && { id: 'subscriber', look: 'name', say: <>{name} has subscribed for {spokenYears[Math.floor(months / 12)]}. Say that one too.</> }
    case null:
      return null
  }
}

/** There is a line to read. */
export const teaching = (s: GameState): boolean => saysNow(s, lessonOf(s)) !== null

export function Lesson({ s }: { s: GameState }) {
  const lesson = lessonOf(s)
  // The Say box offers the name's line as it is asked for.
  const r = s.chat.rainbow
  const asked = r && (lesson === 'superchat' || lesson === 'subscriber') ? r.name : null
  useEffect(() => {
    if (asked && (lesson === 'superchat' || lesson === 'subscriber')) offerName(LESSON_SAY[lesson].replace('{name}', asked), asked)
  }, [asked, lesson])
  const now = saysNow(s, lesson)
  if (!now) return null
  const typed = now.look === 'name' && s.senses.config.mic === 'off'
  return (
    <section className={`d1-lesson ${now.look ?? ''}${typed ? ' there' : ''}`} key={now.id} aria-label="Streaming 101" data-says={now.id}>
      {now.pic}
      <div className="d1-say" role="status">
        <header>
          Streaming 101
          <span className="d1-steps">
            {LESSONS.map((x, k) => (
              <i key={x} className={k < s.intro.learned.length ? 'done' : x === lesson ? 'now' : ''} />
            ))}
          </span>
        </header>
        <h2>{now.say}</h2>
        {now.sub && <p>{now.sub}</p>}
      </div>
      {now.does && <div className="d1-do">{now.does}</div>}
    </section>
  )
}

/** A game to pick, as it looks. */
function Game({ s, pane, n }: { s: GameState; pane: 'deadwatch' | 'gacha'; n: number }) {
  return (
    <button className="d1-game" onMouseDown={keepKeys} onClick={() => act({ type: 'desk/show', pane })}>
      <img src={stillOf(pane, s)} alt="" />
      <b>{paneTitle(pane, s).title}</b>
      <kbd className="sm-cap">{n}</kbd>
    </button>
  )
}

/** The faces on the phone, and for how long. */
const HAM: readonly [FaceMood, number][] = [['happy', 1500], ['frustrated', 1500]]

/** What the owner's sentence is about: the stream on a viewer's phone, and your face in its corner. */
function Phone({ s }: { s: GameState }) {
  const [i, next] = useState(0)
  const [mood, ms] = HAM[i % HAM.length]!
  useEffect(() => {
    const t = window.setTimeout(() => next((n) => n + 1), ms)
    return () => window.clearTimeout(t)
  }, [i, ms])
  const on = s.desk.air.find(isGamePane) ?? 'deadwatch'
  return (
    <div className="d1-phone" aria-hidden="true">
      <img src={stillOf(on, s)} alt="" />
      <YouFace cut className="d1-phone-face" mood={mood} label="" />
    </div>
  )
}
