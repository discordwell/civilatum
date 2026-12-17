// The shop, a section of the bench (SPEC section 10's contract: default export, `title`, `order`). Upgrades are bought
// here before a stream with money (economy.md "Upgrades"). Each card says exactly what it does, with the number the
// simulation uses; buying is the mods/buy action, and what cannot be bought says why. Nothing moves when something is
// bought: its row stays where it was, marked Owned, until the bench is left, so a second click never lands on the
// next row's Buy (play-w3d: a click meant for the Tester bought the Climbing Harness).
import { BET_TEXT, SHOP_TEXT, UPGRADE_TEXT } from '../../../../content/screens'
import type { UpgradeId } from '../../../../content/screens'
import { shopItems } from '../../../../sim/systems/agents'
import type { UnlockId } from '../../../../sim/systems/agents/shop'
import { MODS, UPGRADES, betUnlocked, cannotBuy, owns, workerCap } from '../../../../sim/systems/upgrades'
import type { GameState } from '../../../../sim/types'
import { fmtInt, fmtMoney } from '../../../format'
import { act, useGame } from '../../../store'
import './shop.css'

export const title = SHOP_TEXT.title
export const order = 40

/** How many things the money buys now, for the rail's jump bar: a player who never scrolled still sees the shop. */
export function badge(s: GameState): string | null {
  const tech = shopItems(s).filter((u) => u.status === 'open' && u.price <= s.money.balance).length
  const mods = (Object.keys(UPGRADES) as UpgradeId[]).filter((id) => cannotBuy(s, id) === null).length
  return tech + mods > 0 ? String(tech + mods) : null
}

const LADDER: UpgradeId[] = ['workers8', 'workers16', 'workers32']
const SINGLES: UpgradeId[] = ['autoSpin', 'caching']

function BuyButton({ s, id }: { s: GameState; id: UpgradeId }) {
  const why = cannotBuy(s, id)
  const price = UPGRADES[id].price
  if (why === 'owned') return <span className="sm-shop-owned">{SHOP_TEXT.owned}</span>
  const label =
    why === 'locked'
      ? SHOP_TEXT.locked.replace('{name}', UPGRADE_TEXT[UPGRADES[id].after!].name)
      : why === 'money'
        ? SHOP_TEXT.short.replace('{price}', fmtMoney(price)).replace('{amount}', fmtMoney(price - s.money.balance))
        : why === 'live'
          ? SHOP_TEXT.live
          : `${SHOP_TEXT.buy} ${fmtMoney(price)}`
  return (
    <button
      className={`sm-shop-buy${why ? ' no' : ''}`}
      aria-disabled={why !== null}
      onClick={() => why === null && act({ type: 'mods/buy', id })}
      data-buy={id}
    >
      {label}
    </button>
  )
}

function Card({ s, id }: { s: GameState; id: UpgradeId }) {
  const t = UPGRADE_TEXT[id]
  return (
    <article className={`sm-shop-card${owns(s, id) ? ' owned' : ''}`} data-upgrade={id}>
      <h3>{t.name}</h3>
      <p className="effect">{t.effect}</p>
      <p className="flavor">{t.flavor}</p>
      <BuyButton s={s} id={id} />
    </article>
  )
}

/**
 * The worker cap ladder as one card: the rungs, the cap now, and a row per rung with its own button, so buying one
 * leaves the next where it was. The next rung's line of his sits at the foot, where its length moves nothing.
 */
function Ladder({ s }: { s: GameState }) {
  const next = LADDER.find((id) => !owns(s, id))
  const cap = workerCap(s)
  return (
    <article className="sm-shop-card ladder" data-upgrade="workers">
      <div className="rungs" aria-label={SHOP_TEXT.cap}>
        {[MODS.baseWorkers, ...LADDER.map((id) => UPGRADES[id].workers!)].map((n) => (
          <span key={n} className={`rung${n <= cap ? ' on' : ''}`}>
            {n}
          </span>
        ))}
      </div>
      <p className="cap">
        {SHOP_TEXT.cap}: <b>{cap}</b> · {SHOP_TEXT.guests}
      </p>
      {LADDER.map((id) => (
        <div key={id} className={`rung-row${owns(s, id) ? ' owned' : ''}`} data-rung={id}>
          <span className="what">
            <b>{UPGRADE_TEXT[id].name}</b> {UPGRADE_TEXT[id].effect}
          </span>
          <BuyButton s={s} id={id} />
        </div>
      ))}
      <p className="flavor">{UPGRADE_TEXT[next ?? 'workers32'].flavor}</p>
    </article>
  )
}

function Bets({ s }: { s: GameState }) {
  const open = betUnlocked(s)
  return (
    <div className="sm-shop-bets">
      <b>{BET_TEXT.title}</b>
      {MODS.bets.slice(1).map((bet, i) => {
        const level = i + 1
        const name = fmtMoney(bet)
        return (
          <span key={bet} className={level <= open ? 'on' : ''}>
            {level <= open
              ? BET_TEXT.open.replace('{bet}', name)
              : BET_TEXT.line.replace('{bet}', name).replace('{fans}', fmtInt(MODS.betFans[level]!))}
          </span>
        )
      })}
    </div>
  )
}

/** The tech rows shown on one bench, in the order they first showed there. */
let shown: { bench: string; ids: UnlockId[] } = { bench: '', ids: [] }

/**
 * The harness tech rows this bench shows: what is for sale, and what was for sale here and has been bought since, each
 * where it first showed. One that opens meanwhile (a strap bought opens the next) goes last. A new bench starts over.
 */
export function techRows(s: GameState): UnlockId[] {
  const bench = `${s.seed}:${s.clock.day}:${s.clock.phase}`
  if (shown.bench !== bench) shown = { bench, ids: [] }
  for (const u of shopItems(s)) if (u.status === 'open' && !shown.ids.includes(u.id)) shown.ids.push(u.id)
  return shown.ids
}

/**
 * Harness tech (harness.md 7): the cards, straps and harnesses the build has opened, which the binder sends here. Each
 * is an agents/buy; what the money does not cover says how short it is; what was bought here says Owned.
 */
function Tech({ s }: { s: GameState }) {
  const items = shopItems(s)
  const rows = techRows(s).map((id) => items.find((u) => u.id === id)!)
  if (rows.length === 0) return null
  return (
    <div className="sm-shop-tech" aria-label={SHOP_TEXT.tech}>
      <b>{SHOP_TEXT.tech}</b>
      {rows.map((u) => {
        const short = u.price - s.money.balance
        return (
          <div key={u.id} className={`item${u.status === 'owned' ? ' owned' : ''}`} data-unlock={u.id}>
            <span className="what">
              <b>{u.name}</b> {u.blurb}
            </span>
            {u.status === 'owned' ? (
              <span className="sm-shop-owned">{SHOP_TEXT.owned}</span>
            ) : (
              <button
                className={`sm-shop-buy${short > 0 ? ' no' : ''}`}
                aria-disabled={short > 0}
                onClick={() => short <= 0 && act({ type: 'agents/buy', id: u.id })}
                data-buy={u.id}
              >
                {short > 0
                  ? SHOP_TEXT.short.replace('{price}', fmtMoney(u.price)).replace('{amount}', fmtMoney(short))
                  : `${SHOP_TEXT.buy} ${fmtMoney(u.price)}`}
              </button>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function ShopSection() {
  const s = useGame()
  return (
    <section className="sm-shop" data-section="shop">
      <Tech s={s} />
      <div className="sm-shop-grid">
        {SINGLES.map((id) => (
          <Card key={id} s={s} id={id} />
        ))}
        <Ladder s={s} />
      </div>
      <Bets s={s} />
    </section>
  )
}
