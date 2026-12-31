// His game is out (sim/afterwards.ts): there is nothing to build, and Claude lies in a deck chair where his terminal was. One can still type to him. He answers
// in a line and does nothing, and none of it costs anything.
import { cursorAt, pressKey } from '../../../../ui/typing/model'
import { CHAIR, CHAIR_FIRST } from '../../../content/chair'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { feedAudience } from '../audience'
import { AGENTS } from './tuning'
import type { AgentsAction, Terminal } from './types'
import { fresh, lettersToSend, print } from './words'

const lazy = (): Pick<Terminal, 'feature' | 'job' | 'next' | 'saved' | 'script' | 'event' | 'scene' | 'trust' | 'slip' | 'interrupts' | 'fade' | 'lineLeft'> => ({
  feature: null, job: null, next: null, saved: null, script: null, event: null, scene: null, trust: null, slip: null, interrupts: 0, fade: 0, lineLeft: 0,
})

/** All of them put down what they were at, and one stays. */
export function restsNow(s: GameState): void {
  const a = s.agents
  const [first] = a.terminals
  const t: Terminal = { ...(first ?? { id: 1, idleSec: 0 }), ...lazy(), id: 1, lines: [], prompt: next(s), idleSec: 0 }
  print(t, CHAIR_FIRST, 'reply')
  Object.assign(a, { terminals: [t], fast: false, paused: false, acting: [], title: null, tape: null, guys: 0, everSent: true })
  feedAudience(s, { codeCan: false, codeTyping: false })
}

/** What stands in his line to be typed. */
const next = (s: GameState): Terminal['prompt'] => {
  const { ask } = fresh(s, CHAIR, (x) => x.ask)
  return { text: ask, row: ask, kind: 'more', rung: 'calm', feature: null, at: 0 }
}

/** The keys in his line, and Enter. Every switch he had is gone. */
export function toTheChair(s: GameState, a: AgentsAction): void {
  const [t] = s.agents.terminals
  if (!t || s.clock.phase !== 'live' || !('term' in a) || a.term !== t.id) return
  const p = t.prompt
  switch (a.type) {
    case 'agents/key': {
      const r = pressKey(p.text, p.at, a.key)
      if (r.kind !== 'right' && r.kind !== 'complete') return
      p.at = r.to
      break
    }
    case 'agents/mash':
      if (!(a.keys > 0)) return
      p.at = cursorAt(p.text, Math.min(p.text.length, p.at + Math.floor(a.keys) * AGENTS.mashChars))
      break
    case 'agents/back':
      if (!(a.to >= 0 && a.to < p.at)) return
      p.at = Math.floor(a.to)
      break
    case 'agents/send': {
      if (lettersToSend(p) > 0) return emit(s, { type: 'agents/refused', term: t.id, why: 'Type a little more first.' })
      const { says } = CHAIR.find((x) => x.ask === p.row)!
      print(t, p.text, 'you')
      print(t, says, 'reply')
      emit(s, { type: 'agents/sent', said: p.text })
      t.prompt = next(s)
      break
    }
    default:
      return
  }
  s.agents.lastKeyAt = s.clock.sec
}
