// Gacha Gamblor's window: GachaView drawn from the sim's machine. Every press is an action; the sim charges the bet
// and decides each ball, and the view replays the falls it decided on the sim's clock, so money and ball land
// together. A click on the board spins only when the window already has focus: a click that brings it forward never
// spends (SPEC 10). Keys come through the desk's router while the pane has focus.
import { useRef } from 'react'
import { GachaView } from '../../../gacha/GachaView'
import type { GachaViewHandle } from '../../../gacha/GachaView'
import { useAudio } from '../../../gacha/audio'
import type { SpinCount } from '../../../gacha/types'
import { STAKE_TEXT } from '../../../content/screens'
import { stakeHeat } from '../../../sim/systems/audience'
import { GACHA, autoSpinNeeds, betsOpen, nextBet } from '../../../sim/systems/gacha'
import { owns } from '../../../sim/systems/upgrades'
import type { GameState } from '../../../sim/types'
import { fmtInt, fmtMoney } from '../../format'
import { usePaneKeys } from '../../keys'
import { act, getState, useGame } from '../../store'
import type { BodyProps } from '../types'
import { camCover } from '../camCover'
import './toasts'

const clock = (): number => getState().clock.sec

/** One action, and whether the machine took it: a refused spin (no money, chute full) drops no ball. */
function spin(count: SpinCount): boolean {
  const before = getState().gacha.machine.nextId
  act({ type: 'gacha/spin', count })
  return getState().gacha.machine.nextId !== before
}

/** What the machine says of the bet: how this chat takes a ball of that size. */
function stakeOf(s: GameState) {
  const heat = stakeHeat(s)
  const tone = heat < GACHA.smallHeat ? 'dull' : heat < GACHA.bigHeat ? 'fair' : 'hot'
  const title = STAKE_TEXT.title.replace('{bet}', fmtMoney(s.gacha.bet)).replace('{fans}', fmtInt(s.audience.fans))
  return { says: STAKE_TEXT[tone], heat, tone, title } as const
}

export default function GachaBody({ pane, focused }: BodyProps) {
  const s = useGame()
  const g = s.gacha
  const view = useRef<GachaViewHandle>(null)
  const audio = useAudio(false, 0.5)
  usePaneKeys(pane, (k) => !k.alt && !k.ctrl && !k.meta && !k.repeat && (view.current?.press(k.key) ?? false))
  const next = nextBet(s)
  return (
    <GachaView
      ref={view}
      drops={g.machine.balls}
      clock={clock}
      bet={g.bet}
      bets={betsOpen(s)}
      stake={stakeOf(s)}
      nextBet={next ? { bet: next.bet, needs: `${fmtInt(next.fans / 1000)}k fans` } : undefined}
      onBet={(bet) => act({ type: 'gacha/bet', bet })}
      onSpin={spin}
      money={s.money.balance}
      auto={owns(s, 'autoSpin') ? g.auto : undefined}
      onAuto={(on) => act({ type: 'gacha/auto', on })}
      autoNeeds={autoSpinNeeds(s)}
      boardSpins={focused}
      ownKeys={false}
      keys={focused}
      cover={camCover(s, pane)}
      audio={audio}
    />
  )
}
