// One review: a slip of paper with a thumb, who wrote it and how long he has had it on, and his line.
import { fillChannel } from '../../../identity/channel'
import { channel } from '../../../identity/record'
import { SHOP_TEXT } from '../../../content/screens'
import type { Review } from '../../../sim/systems/shop/types'
import { Fit } from '../../desk/Fit'
import { Thumb } from './marks'

/** One decimal under ten hours, as the shop writes it, and thousands with a comma. */
const hours = (h: number): string => `${h.toLocaleString('en-US', { maximumFractionDigits: h < 100 ? 1 : 0, minimumFractionDigits: h < 100 ? 1 : 0 })} ${SHOP_TEXT.hours}`

/** `most`: the largest type of its line. `ago`: seconds since he wrote it. */
export function Slip({ r, most, className = '', ago, read = false }: { r: Review; most?: number; className?: string; ago?: number; read?: boolean }) {
  const text = fillChannel(r.text, channel())
  return (
    <article className={`sh-slip ${r.up ? '' : 'down '}${read ? 'read ' : ''}${className}`} data-review={r.id}>
      <Thumb up={r.up} />
      <div className="said">
      <small>
        <b>{fillChannel(r.from, channel())}</b>
        <span>{hours(r.hours)}</span>
        {read && (
          <span className="sh-read">
            <kbd className="sm-cap">↵</kbd>
            {SHOP_TEXT.read}
          </span>
        )}
        {ago !== undefined && <time>{ago < 4 ? SHOP_TEXT.now : SHOP_TEXT.ago.replace('{sec}', String(Math.round(ago)))}</time>}
      </small>
      {most === undefined ? <p>{text}</p> : <Fit text={text} most={most} className="line" />}
      </div>
    </article>
  )
}
