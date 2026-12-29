// The terminals on their own: `?game=streamer&only=ui-windows-terminal&fixture=agents&scene=<work|turn|ask|own|flash|
// broke|kickoff>`. Each scene plays the fixture's sim forward, with nobody at the keys, until what it names is on
// screen, then holds still (`&run=1` keeps the clock going). They are drawn as on the stream and as cards of the work row;
// the first has focus, so the keys type into it as they would on the desk.
import { useEffect } from 'react'
import { botActions, makeBot, PROFILES } from '../../../sim/bot'
import { dispatch, drainOutbox, step } from '../../../sim/core'
import { TICK_SEC } from '../../../sim/types'
import type { GameState } from '../../../sim/types'
import { showingTurn } from '../../../sim/systems/agents'
import { ALLOWED_BY_ID } from '../../../content/allowed'
import { slip } from '../../../sim/systems/agents/own'
import { suggest } from '../../../sim/systems/agents/words'
import { installKeys } from '../../keys'
import { Root } from '../../Root'
import { act, getState, refresh, startTicker } from '../../store'
import { query } from '../../url'
import { flashOf } from './events'
import { Place, Sample } from '../../desk/Sample'
import type { TermId } from '../../../sim/systems/desk/types'
import { TermCard } from './card'

const SCENES = ['work', 'turn', 'ask', 'own', 'flash', 'broke', 'kickoff'] as const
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
  if (s.clock.phase === 'offline') act({ type: 'clock/goLive' })
  for (let i = 0; i < 4 && s.agents.terminals.length < 4; i++) act({ type: 'agents/open' }) // day 1 has no Claude to open
  const terms = s.agents.terminals
  switch (scene) {
    case 'turn':
      playUntil(s, (x) => x.agents.terminals.some((t) => showingTurn(t.job)), true)
      break
    case 'ask':
      playUntil(s, (x) => x.agents.terminals.some((t) => t.job?.pass.ask?.state === 'asking'), true)
      break
    case 'own':
      // Nobody has to be asked: a short one, a long one and a middling one, just stamped (`&say=<id>`: this one everywhere).
      playUntil(s, (x) => x.agents.terminals.every((t) => t.job && !t.scene), true)
      terms.forEach((t, i) => {
        t.trust = { at: s.clock.sec, next: 1e3 }
        slip(s, t, ALLOWED_BY_ID[query().get('say') ?? ['tests', 'cancelled', 'pond', 'cookies'][i]!]!.says)
      })
      playUntil(s, (x) => x.clock.sec - x.agents.terminals[0]!.slip!.at > 0.9)
      break
    case 'flash':
      // The expert plays until it steers a wrong turn, or something else flashes: STEERED, BOOM.
      playUntil(s, (x) => x.agents.terminals.some((t) => flashOf(x, t.id)), true)
      break
    case 'broke':
      s.money.balance = 0
      s.money.credit = 0
      playUntil(s, (x) => x.agents.terminals.some((t) => t.job?.held))
      break
    case 'kickoff':
      // The run's very first prompt, half typed: the next letter boxed, the power meter filling.
      for (const t of terms) t.lines = []
      s.agents.everSent = false
      terms[3]!.prompt = suggest(s, terms[3]!, null)
      for (const ch of terms[3]!.prompt.text.slice(0, 18)) act({ type: 'agents/key', term: 4, key: ch })
      break
    case 'work':
      break
  }
  // Whatever the scene found goes in the first, biggest-but-one slot.
  const busy = terms.find((t) => showingTurn(t.job) || t.job?.pass.ask?.state === 'asking' || flashOf(s, t.id))
  s.desk.focus = `term:${scene === 'kickoff' ? 4 : (busy?.id ?? 1)}` as GameState['desk']['focus']
  refresh()
}

const scene: Scene = (SCENES as readonly string[]).includes(query().get('scene') ?? '')
  ? (query().get('scene') as Scene)
  : 'work'
setUp(scene)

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
          <Sample pane={`term:${focus}` as TermId} form="half" focused k={0.8} />
          <Sample pane={`term:${others[0]!}` as TermId} form="half" k={0.8} />
          <Sample pane={`term:${others[1]!}` as TermId} form="narrow" k={0.8} />
        </div>
        <div className="tp-row">
          {others.map((n) => (
            <Place key={n}>
              <TermCard s={s} pane={`term:${n}` as TermId} loud={n === others[0]} onLift={() => {}} />
            </Place>
          ))}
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
`
