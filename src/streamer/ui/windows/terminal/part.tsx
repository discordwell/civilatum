// The terminals on their own: `?game=streamer&only=ui-windows-terminal&fixture=agents&scene=<work|turn|ask|flash|
// broke|kickoff>`. Each scene plays the fixture's sim forward, with nobody at the keys, until what it names is on
// screen, then holds still (`&run=1` keeps the clock going). The four terminals are drawn at the window sizes the desk
// allows, the smallest (3x2) first; terminal 1 has focus, so the keys type into it as they would on the desk.
import { useEffect } from 'react'
import { botActions, makeBot, PROFILES } from '../../../sim/bot'
import { dispatch, drainOutbox, step } from '../../../sim/core'
import { TICK_SEC } from '../../../sim/types'
import type { GameState } from '../../../sim/types'
import { showingTurn } from '../../../sim/systems/agents'
import { installKeys } from '../../keys'
import { Root } from '../../Root'
import { act, getState, refresh, startTicker } from '../../store'
import { query } from '../../url'
import { flashOf } from './events'
import TerminalBody from './body'
import '../../desk/desk.css'

const SCENES = ['work', 'turn', 'ask', 'flash', 'broke', 'kickoff'] as const
type Scene = (typeof SCENES)[number]

/**
 * Step the stream until `done` (at most three game minutes), delivering events as the page would. With `bot`, the
 * headless expert works the terminals meanwhile: it types and sends prompts, answers asks, steers what it notices.
 */
function playUntil(s: GameState, done: (s: GameState) => boolean, bot = false): void {
  const player = makeBot({ ...PROFILES.expert, content: 'keep' }, 3)
  for (let i = 0; i < 1800 && !done(s) && s.clock.phase === 'live'; i++) {
    if (bot) for (const a of botActions(s, player)) dispatch(s, a)
    step(s, TICK_SEC)
    refresh()
  }
}

function setUp(scene: Scene): void {
  const s = getState()
  drainOutbox(s) // what the fixture's earlier days raised is old news: no flashes or toasts for it
  if (s.clock.phase === 'bench') act({ type: 'clock/goLive' })
  while (s.agents.terminals.length < 4) act({ type: 'agents/open' })
  const terms = s.agents.terminals
  switch (scene) {
    case 'turn':
      playUntil(s, (x) => x.agents.terminals.some((t) => showingTurn(t.job)), true)
      break
    case 'ask':
      playUntil(s, (x) => x.agents.terminals.some((t) => t.job?.pass?.ask?.state === 'asking'), true)
      break
    case 'flash':
      // The expert plays until it steers a wrong turn, or something else flashes: STEERED, SENT BACK, BOOM.
      playUntil(s, (x) => x.agents.terminals.some((t) => flashOf(x, t.id)), true)
      break
    case 'broke':
      s.money.balance = 0
      s.money.credit = 0
      playUntil(s, (x) => x.agents.terminals.some((t) => t.job?.wait === 'money'))
      break
    case 'kickoff':
      // The run's very first prompt, half typed: the next letter boxed, the power meter filling.
      for (const t of terms) t.lines = []
      s.agents.everSent = false
      act({ type: 'agents/form', term: 4, form: 'long' })
      act({ type: 'agents/form', term: 4, form: 'short' })
      for (const ch of terms[3]!.prompt.text.slice(0, 18)) act({ type: 'agents/key', term: 4, key: ch })
      break
    case 'work':
      break
  }
  // Whatever the scene found goes in the first, biggest-but-one slot.
  const busy = terms.find((t) => showingTurn(t.job) || t.job?.pass?.ask?.state === 'asking' || flashOf(s, t.id))
  s.desk.focus = `term:${scene === 'kickoff' ? 4 : (busy?.id ?? 1)}` as GameState['desk']['focus']
  refresh()
}

const scene: Scene = (SCENES as readonly string[]).includes(query().get('scene') ?? '')
  ? (query().get('scene') as Scene)
  : 'work'
setUp(scene)

/** One window's body at a size in cells, with a title strip as the desk draws it. */
function Sample({ term, w, h, focused }: { term: number; w: number; h: number; focused: boolean }) {
  const width = 110 * w + 8 * (w - 1)
  const height = 96 * h + 8 * (h - 1)
  return (
    <figure className="tp-sample" style={{ width, height }}>
      <figcaption>
        claude {term} <small>{`${w}x${h}`}</small>
      </figcaption>
      <div className="sm-win-body" style={{ height: height - 32 }}>
        <TerminalBody pane={`term:${term}` as 'term:1'} cells={{ w, h }} onAir={false} focused={focused} />
      </div>
    </figure>
  )
}

export default function TerminalPart() {
  useEffect(() => installKeys(), [])
  useEffect(() => (query().get('run') === '1' ? startTicker() : undefined), [])
  const s = getState()
  const focus = Number(s.desk.focus.slice(5)) || 1
  const others = [1, 2, 3, 4].filter((n) => n !== focus)
  return (
    <Root>
      <div className="sm-screen tp-page">
        <style>{CSS}</style>
        <nav>
          {SCENES.map((x) => (
            <a key={x} className={x === scene ? 'on' : ''} href={`?game=streamer&only=ui-windows-terminal&fixture=agents&scene=${x}`}>
              {x}
            </a>
          ))}
        </nav>
        <div className="tp-row">
          <Sample term={focus} w={4} h={4} focused />
          <Sample term={focus} w={3} h={2} focused />
          <Sample term={others[0]!} w={3} h={3} focused={false} />
          <Sample term={others[1]!} w={3} h={4} focused={false} />
        </div>
        <div className="tp-row">
          <Sample term={others[2]!} w={3} h={2} focused={false} />
          <Sample term={others[0]!} w={6} h={3} focused={false} />
          <Sample term={focus} w={3} h={3} focused />
        </div>
      </div>
    </Root>
  )
}

const CSS = `
.tp-page { padding: 16px 20px; display: flex; flex-direction: column; gap: 14px; overflow: hidden; }
.tp-page nav { display: flex; gap: 6px; }
.tp-page nav a { padding: 4px 10px; border-radius: 6px; color: var(--sm-text-2); text-decoration: none; font-weight: 650;
  background: rgba(214,236,240,.06); }
.tp-page nav a.on { color: var(--sm-text); background: rgba(214,236,240,.16); }
.tp-row { display: flex; gap: 16px; align-items: flex-start; }
.tp-sample { margin: 0; display: flex; flex-direction: column; border-radius: 12px; overflow: hidden;
  background: var(--sm-glass); box-shadow: var(--sm-shadow-window); }
.tp-sample figcaption { height: 32px; flex: none; display: flex; align-items: center; gap: 6px; padding: 0 12px;
  font-weight: 650; color: var(--sm-text-2); background: var(--sm-glass-bar); }
.tp-sample figcaption small { color: var(--sm-text-3); font-weight: 500; }
`
