// Gacha Gamblor's window: GachaView drawn from the sim's machine. Every press is an action; the sim charges the bet
// and decides each ball, and the view replays the falls it decided on the sim's clock, so money and ball land
// together. A click on the board spins only when the window already has focus: a click that brings it forward never
// spends (SPEC 10). Keys come through the desk's router while the pane has focus.
import { useEffect, useRef } from 'react'
import { BIG_WIN_SEC } from '../../../gacha/bigwin'
import { GachaView } from '../../../gacha/GachaView'
import type { Cover, GachaViewHandle } from '../../../gacha/GachaView'
import type { SpinCount } from '../../../gacha/types'
import { AUTO_SPIN_TEXT, STAKE_TITLE } from '../../../content/screens'
import { stakeShow, stakeSize } from '../../../sim/systems/audience'
import { GACHA, autoSpinNeeds, betsOpen, bigWinOn, nextBet } from '../../../sim/systems/gacha'
import { duckBed, useGameOut } from '../../audio/engine'
import { besideFace, faceBig, faceBox, slots } from '../../desk/stream'
import { fmtInt } from '../../format'
import { usePaneKeys } from '../../keys'
import { act, getState, useGame } from '../../store'
import type { GameState } from '../../../sim/types'
import { moodOn } from '../facecam/FaceOut'
import type { BodyProps } from '../types'
import { stakeSays } from './stake'
import './toasts'

const clock = (): number => getState().clock.sec

/** One action, and whether the machine took it: a refused spin (no money, chute full) drops no ball. */
function spin(count: SpinCount): boolean {
  const before = getState().gacha.machine.nextId
  act({ type: 'gacha/spin', count })
  return getState().gacha.machine.nextId !== before
}

/** How much of the sticker's width, from its own edge of the stream, is face and not air. */
const FACE_SOLID = 0.9

/**
 * What of the stream the machine has beside it, behind your face, and what stands before it, in its pixels: your face once a
 * light makes it grow, and over a machine as wide as the stream the light's sign.
 */
function overMachine(s: GameState): { cover: Cover | null; beyond: { left: number; right: number }; signOver: boolean } {
  const slot = slots(s).find((x) => x.pane === 'gacha')
  if (!slot) return { cover: null, beyond: { left: 0, right: 0 }, signOver: false }
  const beyond = besideFace(s, slot)
  const f = faceBox(s)
  const w = f.w * FACE_SOLID
  const x = (f.x === 0 ? 0 : f.x + f.w - w) - slot.x - beyond.left
  const inside = faceBig(s) && x + w > 0 && x < slot.w - beyond.left - beyond.right
  return { cover: inside ? { x, y: f.y, w, h: f.h } : null, beyond, signOver: slot.form === 'whole' && moodOn(s) }
}

export default function GachaBody({ pane, focused }: BodyProps) {
  const s = useGame()
  const g = s.gacha
  const view = useRef<GachaViewHandle>(null)
  const audio = useGameOut()
  usePaneKeys(pane, (k) => !k.alt && !k.ctrl && !k.meta && !k.repeat && (view.current?.press(k.key) ?? false))
  // The big win brings its own tune: the stream's bed goes quiet under it, also when the sound comes on halfway.
  const win = bigWinOn(s)
  useEffect(() => {
    if (win && audio) duckBed(0.12, win.at + BIG_WIN_SEC - clock())
  }, [win?.id, audio !== null])
  const next = nextBet(s)
  const size = stakeSize(s)
  return (
    <GachaView
      ref={view}
      drops={g.machine.balls}
      show={win}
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
      {...overMachine(s)}
      audio={audio}
    />
  )
}
