// Gacha Gamblor's window: GachaView drawn from the sim's machine. Every press is an action; the sim charges the bet
// and decides each ball, and the view replays the falls it decided on the sim's clock, so money and ball land
// together. A click on the board spins only when the window already has focus: a click that brings it forward never
// spends (SPEC 10). Keys come through the desk's router while the pane has focus.
import { useRef } from 'react'
import { GachaView } from '../../../gacha/GachaView'
import type { GachaViewHandle } from '../../../gacha/GachaView'
import { useAudio } from '../../../gacha/audio'
import type { SpinCount } from '../../../gacha/types'
import { AUTO_SPIN_TEXT, STAKE_TITLE } from '../../../content/screens'
import { stakeShow, stakeSize } from '../../../sim/systems/audience'
import { GACHA, autoSpinNeeds, betsOpen, nextBet } from '../../../sim/systems/gacha'
import { fmtInt } from '../../format'
import { usePaneKeys } from '../../keys'
import { act, getState, useGame } from '../../store'
import type { BodyProps } from '../types'
import { camCover } from '../camCover'
import { stakeSays } from './stake'
import './toasts'

const clock = (): number => getState().clock.sec

/** One action, and whether the machine took it: a refused spin (no money, chute full) drops no ball. */
function spin(count: SpinCount): boolean {
  const before = getState().gacha.machine.nextId
  act({ type: 'gacha/spin', count })
  return getState().gacha.machine.nextId !== before
}

export default function GachaBody({ pane, focused }: BodyProps) {
  const s = useGame()
  const g = s.gacha
  const view = useRef<GachaViewHandle>(null)
  const audio = useAudio(false, 0.5)
  usePaneKeys(pane, (k) => !k.alt && !k.ctrl && !k.meta && !k.repeat && (view.current?.press(k.key) ?? false))
  const next = nextBet(s)
  const size = stakeSize(s)
  return (
    <GachaView
      ref={view}
      drops={g.machine.balls}
      clock={clock}
      bet={g.bet}
      bets={betsOpen(s)}
      stake={{ says: stakeSays(s), show: stakeShow(s), size, title: STAKE_TITLE[size] }}
      nextBet={next ? { bet: next.bet, needs: `${fmtInt(next.fans / 1000)}k fans` } : undefined}
      onBet={(bet) => act({ type: 'gacha/bet', bet })}
      onSpin={spin}
      money={s.money.balance}
      sale={
        !g.autoOwned && s.money.balance >= GACHA.autoPrice
          ? {
              label: AUTO_SPIN_TEXT.buy,
              price: GACHA.autoPrice,
              title: AUTO_SPIN_TEXT.title,
              onBuy: () => act({ type: 'gacha/buyAuto' }),
            }
          : undefined
      }
      auto={g.autoOwned ? g.auto : undefined}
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
