// (user, 2026-12-22) "Then it'll give you streaming 101: play a game, make exaggerated facial expressions, call out
// superchats / key subscribers." One sentence at a time, big, and the button or the key that does it.
import type { ReactNode } from 'react'
import { LESSONS, lessonOf } from '../../sim/systems/intro'
import { DAY_ONE } from '../../sim/systems/desk/tuning'
import { rectPx } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { fmtMoney } from '../format'
import { Icon } from '../icons'
import { act, getState } from '../store'
import { shoutOut } from '../windows/chat/shout'

const spokenYears = ['', 'a year', 'two years', 'three years', 'four years', 'five years', 'six years']

export function Lesson({ s }: { s: GameState }) {
  const i = s.intro
  const lesson = lessonOf(s)
  const r = s.chat.rainbow
  const box = rectPx({ c: 0, r: DAY_ONE.frame.h, w: DAY_ONE.frame.w, h: 1 })
  const done = i.learned.length >= LESSONS.length
  const name = r ? <mark>{r.name}</mark> : null
  const typed = s.senses.config.mic === 'off'

  let say: ReactNode = null
  let sub: ReactNode = null
  let act1: ReactNode = null
  if (done) {
    say = "That's streaming."
    sub = 'The rest of the day is yours.'
  } else if (lesson === 'game') {
    say = 'Play a game.'
    sub = 'It is why they are here.'
    act1 = (
      <>
        <Game pane="deadwatch" name="Deadwatch" />
        <Game pane="gacha" name="Gacha Gamblor" />
      </>
    )
  } else if (lesson === 'face') {
    say = 'Make a face. A big one.'
    sub = 'Thrilled, then furious. Bigger than feels right.'
    act1 = (
      <>
        <Face on={i.faces.happy} k="=" word="Thrilled" expr="happy" camera={s.senses.config.camera} />
        <Face on={i.faces.frustrated} k="-" word="Furious" expr="frustrated" camera={s.senses.config.camera} />
      </>
    )
  } else if (lesson === 'superchat' && r) {
    say = <>{name} just paid you {fmtMoney(i.paid)}. Say the name.</>
    act1 = typed ? <TypeIt /> : null
  } else if (lesson === 'subscriber' && r) {
    say = <>{name} has subscribed for {spokenYears[Math.floor(i.months / 12)]}. Say that one too.</>
    act1 = typed ? <TypeIt /> : null
  }
  return (
    <section className="d1-lesson" style={{ left: box.x, top: box.y, width: box.width, height: box.height }} aria-label="Streaming 101">
      <header>
        <b>Streaming 101</b>
        <span className="d1-steps">
          {LESSONS.map((x, k) => (
            <i key={x} className={k < i.learned.length ? 'done' : x === lesson ? 'now' : ''} />
          ))}
        </span>
      </header>
      <div className="d1-say" key={done ? 'done' : (lesson ?? 'beat')} role="status">
        {say && <h2>{say}</h2>}
        {sub && <p>{sub}</p>}
      </div>
      <div className="d1-do">{act1}</div>
    </section>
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
    </button>
  )
}

interface FaceProps {
  on: boolean
  k: string
  word: string
  expr: 'happy' | 'frustrated'
  camera: boolean
}

function Face({ on, k, word, expr, camera }: FaceProps) {
  return (
    <button className={`d1-btn${on ? ' on' : ''}`} disabled={camera} onMouseDown={(e) => e.preventDefault()} onClick={() => act({ type: 'stream/emote', expr })}>
      {!camera && <kbd className="sm-key">{k}</kbd>}
      {word}
    </button>
  )
}
