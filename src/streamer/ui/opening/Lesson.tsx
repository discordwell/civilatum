// (user, 2026-12-22) "Then it'll give you streaming 101: play a game, make exaggerated facial expressions, call out
// superchats / key subscribers." One sentence at a time, big, and the button or the key that does it.
import type { ReactNode } from 'react'
import { LESSONS, lessonOf } from '../../sim/systems/intro'
import type { GameState } from '../../sim/types'
import { fmtMoney } from '../format'
import { Icon } from '../icons'
import { keyCap } from '../KeyCap'
import { act, getState } from '../store'
import { shoutOut } from '../windows/chat/shout'

const spokenYears = ['', 'a year', 'two years', 'three years', 'four years', 'five years', 'six years']

export function Lesson({ s }: { s: GameState }) {
  const i = s.intro
  const lesson = lessonOf(s)
  const r = s.chat.rainbow
  const name = r ? <mark>{r.name}</mark> : null
  const typed = s.senses.config.mic === 'off'

  let say: ReactNode = null
  let sub: ReactNode = null
  let act1: ReactNode = null
  let long = false // two sentences to read: smaller, on two lines
  if (lesson === 'game') {
    say = 'Play a game.'
    sub = 'It is why they are here.'
    act1 = (
      <>
        <Game pane="deadwatch" name="Deadwatch" />
        <Game pane="gacha" name="Gacha Gamblor" />
      </>
    )
  } else if (lesson === 'face') {
    const { step } = i.face
    if (step === 'told') {
      long = true
      // (user, 2026-12-22) The owner's words, but for the capital.
      say = "Look, people are watching your face in the corner of their phone. There's no such thing as hamming it up too much!"
      sub = 'Just, uh, try not to be mad when you hit the Gacha Gamblor jackpot, or happy about losing your Deadwatch streak.'
      act1 = (
        <button className="d1-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => act({ type: 'intro/read' })}>
          Got it
        </button>
      )
    } else {
      say = step === 'happy' ? 'Green light: you are thrilled.' : 'Red light: you are furious.'
      sub = 'Bigger than feels right.'
    }
  } else if (lesson === 'superchat' && r) {
    say = <>{name} just paid you {fmtMoney(i.paid)}. Say the name.</>
    act1 = typed ? <TypeIt /> : null
  } else if (lesson === 'subscriber' && r) {
    say = <>{name} has subscribed for {spokenYears[Math.floor(i.months / 12)]}. Say that one too.</>
    act1 = typed ? <TypeIt /> : null
  }
  return (
    <section className={`d1-lesson${say ? '' : ' beat'}`} aria-label="Streaming 101">
      <header>
        <b>Streaming 101</b>
        <span className="d1-steps">
          {LESSONS.map((x, k) => (
            <i key={x} className={k < i.learned.length ? 'done' : x === lesson ? 'now' : ''} />
          ))}
        </span>
      </header>
      <div className={`d1-say${long ? ' long' : ''}`} key={`${lesson ?? 'beat'} ${i.face.step}`} role="status">
        {say && <h2>{say}</h2>}
        {sub && <p>{sub}</p>}
      </div>
      <div className="d1-do">{act1}</div>
    </section>
  )
}

/** All four are learned: the row has its games back, and this beside them. */
export function Learned() {
  return (
    <div className="sm-place d1-learned" role="status">
      <span className="d1-steps">
        {LESSONS.map((x) => (
          <i key={x} className="done" />
        ))}
      </span>
      <div className="d1-said">
        <h2>That's streaming.</h2>
        <p>The rest of the day is yours.</p>
      </div>
    </div>
  )
}

/** Without a microphone the name goes in the line under chat, and Enter says it. */
function TypeIt() {
  return (
    <button className="d1-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => shoutOut(getState())?.forEach(act)}>
      <Icon name="chat" />
      Type it
    </button>
  )
}

function Game({ pane, name }: { pane: 'deadwatch' | 'gacha'; name: string }) {
  return (
    <button className="d1-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => act({ type: 'desk/show', pane })}>
      <Icon name={pane} />
      {name}
      <kbd className="sm-cap">{keyCap(pane)}</kbd>
    </button>
  )
}
