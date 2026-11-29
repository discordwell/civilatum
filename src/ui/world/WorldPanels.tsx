// What opens over the world where you stand: the fridge, the phone, going to bed, a shop's counter, a neighbour in
// your doorway with their ask, the errand you owe, and how hungry you are. Digits pick in whatever is open.
import type { ReactNode } from 'react'
import { BOSS } from '../../content/boss'
import { DELIVERY_MENU, GROCERIES } from '../../content/food'
import { foodDef } from '../../sim/systems/economy'
import { caller, fromWhere, neighborDef, openErrand } from '../../sim/systems/neighbors'
import type { GameState, SpotId } from '../../sim/types'
import { fmtClock, fmtMoney } from '../../sim/util'
import type { Spot } from '../../sim/world'
import { Badge, Button, Choice, Meter, Panel, cx, fmtTimer } from '../kit'
import { answers } from '../hallway/DemandPopup'
import { errandWhere, firstName } from '../hallway/facts'
import { hungerWord } from '../shell/model'

const foodName = (id: string): string => foodDef(id)?.name ?? id

/** A panel over the world, with a close button. While one is open it keeps the digit keys (data-digits: the knock band
 * leaves them to it, hallway/DemandPopup). */
export function Popover({ className, title, aside, onClose, children, style }: { className: string; title: string; aside?: ReactNode; onClose: () => void; children: ReactNode; style?: React.CSSProperties }) {
  return (
    <div className={cx('rm-pop', className)} role="dialog" aria-label={title} data-digits style={style}>
      <Panel world="game" title={title} aside={aside} className="rm-pop-panel">
        {children}
      </Panel>
      <button type="button" className="rm-pop-x" aria-label="Close" onMouseDown={(e) => e.preventDefault()} onClick={onClose}>
        ×
      </button>
    </div>
  )
}

export function FridgePanel({ s, onEat, onClose, onPhone }: { s: GameState; onEat: (id: string) => void; onClose: () => void; onPhone: () => void }) {
  const fridge = Object.entries(s.economy.fridge).filter(([, n]) => n > 0)
  return (
    <Popover className="rm-pop-fridge" title="Mini-fridge" onClose={onClose}>
      {fridge.length === 0 ? (
        <div className="rm-empty">
          <p>Just a light and a faint smell.</p>
          <Button size="sm" keyHint="P" onClick={onPhone}>
            Phone
          </Button>
        </div>
      ) : (
        <ul className="rm-list">
          {fridge.map(([id, n], i) => {
            const def = foodDef(id)
            return (
              <li key={id} className="rm-item">
                <div className="rm-item-main">
                  <b className="rm-item-name">
                    {foodName(id)}
                    <Badge tone="warn" showZero>
                      {n}
                    </Badge>
                  </b>
                  {def && <small>{def.blurb}</small>}
                  {def && (
                    <span className="rm-facts">
                      <span className="rm-good">+{def.hunger} hunger</span>
                      {def.eatSec > 0 && <span>{def.eatSec} s</span>}
                    </span>
                  )}
                </div>
                <Button size="sm" variant="primary" keyHint={i < 9 ? String(i + 1) : undefined} onClick={() => onEat(id)}>
                  Eat
                </Button>
              </li>
            )
          })}
        </ul>
      )}
    </Popover>
  )
}

/** The fridge's food, in the order its panel lists it (digit n eats the nth). */
export const fridgeFoods = (s: GameState): string[] => Object.entries(s.economy.fridge).filter(([, n]) => n > 0).map(([id]) => id)

/** How many of your boss's texts the phone shows, the newest last, as a messages app does. */
export const PHONE_TEXTS = 3

export function PhonePanel({ s, onOrder, onBuy, onClose }: { s: GameState; onOrder: (id: string) => void; onBuy: (id: string, qty: number) => void; onClose: () => void }) {
  const d = s.economy.delivery
  return (
    <Popover className="rm-pop-phone" title="Phone" aside={<>{fmtMoney(s.economy.money)} on the card</>} onClose={onClose}>
      <section className="rm-phone-sec">
        <h3>
          Delivery
          {d && <span className="rm-eta">{d.eta > 0 ? `${foodName(d.foodId)} in ${fmtTimer(d.eta)}` : 'At the door'}</span>}
        </h3>
        <ul className="rm-list">
          {DELIVERY_MENU.map((f, i) => (
            <li key={f.id} className="rm-item">
              <div className="rm-item-main">
                <b>{f.name}</b>
                <small>{f.blurb}</small>
                <span className="rm-facts">
                  <span className="rm-good">+{f.hunger} hunger</span>
                  <span>{fmtMoney(f.price)}</span>
                </span>
              </div>
              <Button size="sm" variant="primary" keyHint={i < 9 ? String(i + 1) : undefined} disabled={d !== null} onClick={() => onOrder(f.id)}>
                Order
              </Button>
            </li>
          ))}
        </ul>
      </section>
      <section className="rm-phone-sec">
        <h3>Groceries</h3>
        <ul className="rm-list rm-list-tight">
          {GROCERIES.map((f) => (
            <li key={f.id} className="rm-item">
              <div className="rm-item-main">
                <b>{f.name}</b>
                <span className="rm-facts">
                  <span className="rm-good">+{f.hunger} hunger</span>
                  <span>{fmtMoney(f.price)} each</span>
                  <span>have {s.economy.fridge[f.id] ?? 0}</span>
                </span>
              </div>
              <span className="rm-buy">
                <Button size="sm" onClick={() => onBuy(f.id, 1)}>
                  Buy 1
                </Button>
                <Button size="sm" onClick={() => onBuy(f.id, 5)}>
                  Buy 5
                </Button>
              </span>
            </li>
          ))}
        </ul>
      </section>
      <BossThread s={s} />
    </Popover>
  )
}

/**
 * (user, 2026-11-29) "They get a text message from their boss at every threshold". Your boss's last texts, for a
 * player who missed one as it came in (shell/BossText): a short thread, oldest first, each with its day and time.
 * Nothing at all until she has texted. Last in the panel, under the shops, so the food the phone is for stays in view
 * when it opens; the panel scrolls down to it.
 */
function BossThread({ s }: { s: GameState }) {
  const texts = s.job.boss.texts.slice(-PHONE_TEXTS)
  if (texts.length === 0) return null
  return (
    <section className="rm-phone-sec rm-texts" aria-label={`Texts from ${BOSS.name}`}>
      <h3>
        {BOSS.name}
        <span className="rm-texts-title">{BOSS.title}</span>
      </h3>
      <ol className="rm-thread">
        {texts.map((t) => (
          <li key={t.id} className="rm-text">
            <time>
              Day {t.day}, {fmtClock(t.minute)}
            </time>
            <p>{t.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

export function BedPanel({ s, onSleep, onClose }: { s: GameState; onSleep: () => void; onClose: () => void }) {
  return (
    <Popover className="rm-pop-bed" title={`End day ${s.clock.day}?`} onClose={onClose}>
      <div className="rm-bed-acts">
        <Button variant="primary" keyHint="Enter" onClick={onSleep}>
          Sleep
        </Button>
        <Button keyHint="Z" onClick={onClose}>
          Stay up
        </Button>
      </div>
    </Popover>
  )
}

/** A shop's counter: what it sells, for how much, and whether you eat it here or it goes to your fridge. */
export function ShopPanel({ s, at, left, onBuy, onClose }: { s: GameState; at: Spot; left: number; onBuy: (foodId: string) => void; onClose: () => void }) {
  const title = at.id === 'street/bodega' ? 'Fogbottom Provisions' : 'Nibbletron'
  return (
    <Popover className="rm-pop-shop wv-shop" title={title} aside={<>{fmtMoney(s.economy.money)} on the card</>} onClose={onClose} style={{ left }}>
      <ul className="rm-list rm-list-tight">
        {at.stock.map((l, i) => {
          const def = foodDef(l.foodId)
          return (
            <li key={l.foodId} className="rm-item">
              <div className="rm-item-main">
                {/* In person there is no delivery: the bodega's burrito is just a burrito. */}
                <b>{foodName(l.foodId).replace(/^Delivery /, '')}</b>
                <span className="rm-facts">
                  {def && <span className="rm-good">+{def.hunger} hunger</span>}
                  <span>{fmtMoney(l.price)}</span>
                  <span>{l.ready ? 'Eat here' : `To the fridge, have ${s.economy.fridge[l.foodId] ?? 0}`}</span>
                </span>
              </div>
              <Button size="sm" variant="primary" keyHint={i < 9 ? String(i + 1) : undefined} disabled={s.economy.money < l.price} onClick={() => onBuy(l.foodId)}>
                Buy
              </Button>
            </li>
          )
        })}
      </ul>
    </Popover>
  )
}

/**
 * Someone in your open doorway: their words in a speech bubble over them, and your answers under it (1-2 for an
 * ask, 1-3 for a demand). `keyed`: the digits answer here (else the bubble is a click).
 */
export function Doorway({ s, x, y, keyed, onAnswer }: { s: GameState; x: number; y: number; keyed: boolean; onAnswer: (i: number) => void }) {
  const c = caller(s)
  if (!c || !c.knock.open) return null
  const said = c.kind === 'ask' ? c.ask.text : c.demand.text
  return (
    <div className="wv-bubble" role="dialog" aria-label={`${firstName(c.neighbor)} in your doorway`} style={{ left: x, top: y }}>
      <p className="wv-bubble-who">
        {firstName(c.neighbor)} from {fromWhere(c.neighbor)}
      </p>
      <p className="wv-bubble-said">{said}</p>
      <div className="wv-bubble-acts">
        {answers(c, s).map((o, i) => (
          <Choice key={i} k={keyed && i < 9 ? String(i + 1) : undefined} label={o.label} detail={o.detail && <span className={`k-tone-${o.tone} dp-effect`}>{o.detail}</span>} disabled={s.player.busy !== null} onClick={() => onAnswer(i)} />
        ))}
      </div>
    </div>
  )
}

/** The errand you said Sure to: what to do and where, until you do it. A click on it walks you there and does it, as a
 * click on a spot does. */
export function ErrandNote({ s, onGo }: { s: GameState; onGo: (spot: SpotId) => void }) {
  const owed = openErrand(s)
  if (!owed || owed.errand.doing) return null
  return (
    <button
      type="button"
      className="wv-errand"
      data-spot={owed.errand.spot}
      tabIndex={-1}
      aria-label={`For ${firstName(neighborDef(owed.ask.who))}: ${owed.ask.errand.do}, ${errandWhere(owed.ask)}`}
      disabled={s.player.busy !== null}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => onGo(owed.errand.spot)}
    >
      <b>{owed.ask.errand.do}</b>
      <span>{errandWhere(owed.ask)}</span>
    </button>
  )
}

/** How hungry you are, and the food on its way. */
export function HungerChip({ s }: { s: GameState }) {
  const h = hungerWord(s.economy.hunger)
  const d = s.economy.delivery
  return (
    <div className={cx('wv-hunger', h.tone === 'bad' && 'wv-hunger-bad')} aria-label={`Hunger: ${h.word}`}>
      <span className={`rm-word-${h.tone}`}>{h.word}</span>
      <Meter value={s.economy.hunger / 100} tone={h.tone === 'good' ? 'good' : h.tone === 'warn' ? 'warn' : 'alarm'} size="sm" label="Hunger" marks={[{ at: 0.25, tone: 'bad' }]} />
      {d && (
        <span className="wv-food">
          <i className="rm-scooter" aria-hidden="true" />
          {d.eta > 0 ? fmtTimer(d.eta) : 'At the door'}
        </span>
      )}
    </div>
  )
}
