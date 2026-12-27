import { DECK, HR, HR_MEETING, NO_QUESTIONS } from '../../../content/hr'
import { cx } from '../../kit'
import type { CallProps } from '../look'
import type { CallScript } from '../script'
import { useCall, type CallView } from '../useCall'
import { Harriet } from './Harriet'
import { Patrice } from './Patrice'
import { YouTile } from './YouTile'
import { ChartSlide } from './ChartSlide'
import { GoalsSlide } from './GoalsSlide'
import { NextSlide } from './NextSlide'
import { PieSlide } from './PieSlide'
import { TitleSlide } from './TitleSlide'
import './codex.css'

export { PlanNote, PlanSheet } from './Plan'

const slides = {
  title: TitleSlide, chart: ChartSlide, pie: PieSlide, goals: GoalsSlide,
  next: NextSlide, results: GoalsSlide, thanks: TitleSlide,
}

const boss = 'Harriet Tolliver'

function Caption({ line, said, talking }: CallView) {
  return (
    <div className="cx-caption" aria-live="polite">
      <b className={line.who === 'boss' ? 'cx-boss' : undefined}>
        {line.who === 'boss' ? boss : HR.name}
      </b>
      <div>
        <span className={talking ? 'cx-speaking' : undefined}>{said}</span>
        <span style={{ visibility: 'hidden' }}>{line.text.slice(said.length)}</span>
      </div>
    </div>
  )
}

type Meeting = { script: CallScript; c: CallView }

function Chat({ script, c }: Meeting) {
  return (
    <div className="cx-chat" onClick={e => e.stopPropagation()}>
      <header><b>Chat</b> Questions for {HR.first}</header>
      {script.questions.map((q, i) => c.asked.has(i) ? (
        <div key={q.ask} className={c.answering === i ? 'cx-answering' : undefined}>
          <b>You</b> {q.ask}
        </div>
      ) : (
        <button key={q.ask} onClick={() => c.ask(i)}><kbd>{i + 1}</kbd> {q.ask}</button>
      ))}
      <button onClick={c.leave}>{NO_QUESTIONS}<kbd>Enter</kbd></button>
    </div>
  )
}

function Camera({ line, talking }: Pick<CallView, 'line' | 'talking'>) {
  const shared = Boolean(line.slide)
  return (
    <div className={cx('cx-camera', shared ? line.who === 'hr' && 'cx-live' : 'cx-full')}>
      <Patrice talking={talking && line.who === 'hr'} reading={shared} small={shared} />
      <div><b>{HR.name}</b>{HR.title}</div>
    </div>
  )
}

function Conference({ script, c }: Meeting) {
  const { line, talking, held } = c
  const Slide = line.slide && slides[line.slide]
  const questions = c.stage === 'questions'
  const harriet = line.who === 'boss'
  return (
    <>
      <main className="cx-content">
        {Slide ? <Slide script={script} line={line} /> : <Camera {...c} />}
        <aside className={cx('cx-rail', Slide && 'cx-sharing', questions && 'cx-questions')}>
          {Slide && <Camera {...c} />}
          <div className={cx('cx-camera', harriet && 'cx-live')}>
            {harriet ? <Harriet talking={talking} small /> : <div className="cx-off"><b>HT</b></div>}
            <div><b>{boss}</b>{!Slide && (harriet ? 'Speaking' : 'Camera off')}</div>
          </div>
          <div className="cx-camera">
            <YouTile />
            <div><b>You</b>Muted</div>
          </div>
          {questions && <Chat script={script} c={c} />}
        </aside>
      </main>
      <Caption {...c} />
      <footer className="cx-actions" onClick={e => e.stopPropagation()}>
        {c.skip && (
          <button onClick={c.skip}>
            {script.about === 'review' ? 'Skip to today' : 'Skip to the terms'} <kbd>Esc</kbd>
          </button>
        )}
        <span>{questions ? 'Pick a question or press Enter to leave' : held ? '' : 'Click or press Space'}</span>
        {!questions && !held && (
          <button className="cx-next" onClick={c.next}>
            {talking ? 'Show the rest' : 'Continue'} <kbd>Space</kbd>
          </button>
        )}
      </footer>
    </>
  )
}

export function HrCall({ script, onEnd }: CallProps) {
  const c = useCall(script, onEnd)
  const joining = c.stage === 'joining'
  return (
    <div className={cx('cx-call', c.held && 'cx-held')} onClick={c.next}>
      <header className="cx-top">
        <b>Conferral</b>
        {script.about !== 'phone' && HR_MEETING[script.about]}
        <span>{joining ? 'Connecting' : c.line.slide ? `${HR.first} is sharing / ${DECK.file}` : 'Secure call'}</span>
      </header>
      <div className="cx-classification">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
      {joining ? (
        <div className="cx-joining">
          <div className="cx-camera"><YouTile /><div>Your camera is on</div></div>
          <div>
            <h1>Connecting to Conferral</h1>
            {HR.name} · {HR.title}
          </div>
        </div>
      ) : <Conference script={script} c={c} />}
    </div>
  )
}

export function PhoneCall({ script, onEnd }: CallProps) {
  const c = useCall(script, onEnd)
  const ringing = c.stage === 'ringing'
  return (
    <div className={cx('cx-phone', ringing && 'cx-ringing')} onClick={c.next}>
      <svg className="cx-bed" viewBox="0 0 940 360" aria-hidden="true">
        <path d="M0 360Q51 162 282 210Q524 146 713 255Q887 242 940 360" fill="#415881" />
        <path d="M131 360Q201 258 308 277Q649 178 794 360" fill="#324469" />
        <path d="M218 246q-75-12-131 53" stroke="#59719c" strokeWidth="10" fill="none" />
        <path d="M582 197Q722-21 760 38Q793 82 750 192L610 288Z" fill="#b8785a" />
        <path d="M671 188q108-60 108-105-3-30-27-24l-61 30z" fill="#d29974" />
        <path d="M701 119q5 6 6 21M713 118l5 12" stroke="#a66c51" strokeWidth="3" strokeLinecap="round" />
        <path d="M742 172l106 188H570l6-93z" fill="#266460" />
        <path d="M739 167l23 34-152 120-32-50z" fill="#408883" />
        <path d="M747 183L620 284" stroke="#87b9ae" strokeWidth="5" />
      </svg>
      <section className="cx-handset">
        <header><b>{boss}</b>{ringing ? 'Incoming call' : 'On the line'}</header>
        <Harriet talking={c.talking} scene="corridor" />
        {ringing ? (
          <div className="cx-incoming">Deputy Secretary</div>
        ) : <Caption {...c} />}
        <footer>
          <button className="cx-next">
            {ringing ? 'Pick up' : c.talking ? 'Show the rest' : 'Continue'}
            <kbd>{ringing ? 'Enter' : 'Space'}</kbd>
          </button>
        </footer>
      </section>
    </div>
  )
}
