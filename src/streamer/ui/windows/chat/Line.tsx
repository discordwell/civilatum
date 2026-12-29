// One line of chat as Twitch draws it: a coloured name, the message with its emote words as faces. Lines never
// change once posted, so each is drawn once and memoized by identity: at 20 lines a second React touches only the new.
import { memo } from 'react'
import type { ReactNode } from 'react'
import { fillChannel } from '../../../identity/channel'
import type { LineKey } from '../../../identity/channel'
import { useChannel } from '../../../identity/record'
import { calledNow } from '../../stuff/sign'
import type { ChatAlert, ChatLine } from '../../../sim/systems/chat/types'
import { fmtMoney } from '../../format'
import { MOM, Stamp } from '../inbox/signs'
import { letterOf } from '../inbox/mailText'
import { donationSize } from './donations'
import { Badge as FromBadge, Emote, isEmoteWord, isShouted } from './emotes'
import { fillHeard } from './heard'

/**
 * Name colours, one per hue index (CHAT.hues): Twitch's fifteen defaults in spirit, lifted to read on graphite. The
 * rainbow and the guests have their own paint.
 */
export const HUES = [
  '#ff7a7a',
  '#6fb8ff',
  '#5fe08a',
  '#ff9a5c',
  '#c3e86b',
  '#ff6f4f',
  '#4fd1a5',
  '#f2c14e',
  '#e0a074',
  '#7fc7d6',
  '#7d9bff',
  '#ff7ad9',
  '#b49bff',
  '#6ff7c1',
]

/**
 * The badge Claude has made himself: it says what it is. Nobody else wears one, names in colour say who is who and a badge a line
 * is a wall of badges.
 */
const OwnBadge = () => <i className="sm-chat-own-badge">BADGE</i>

/**
 * The message's words, with each emote word as its face: large in a line of nothing else, small in a sentence. A word
 * that is shouted to be read stays, with its face beside the first of it: in front where it starts the line, behind it
 * anywhere else. The channel's tokens are filled with the player's channel as they are drawn (identity/channel.ts):
 * `at`, the run and the line, lets a line call it by a nickname, the same line the same way every time. An emote is
 * known by its word as written, so the channel's own ({chemote}W, {chemote}L) is one whatever the name.
 */
export function Words({ text, at }: { text: string; at?: LineKey }) {
  useChannel()
  const channel = calledNow()
  const parts = text.split(/(\s+)/)
  const alone = parts.every((p) => !p.trim() || (isEmoteWord(p) && !isShouted(p)))
  const out: ReactNode[] = []
  let plain = ''
  parts.forEach((p, i) => {
    if (!isEmoteWord(p)) {
      plain += fillChannel(p, channel, at)
      return
    }
    if (plain) out.push(plain)
    plain = ''
    if (!isShouted(p)) {
      out.push(<Emote key={i} word={p} alone={alone} />)
      return
    }
    const word = <b key={i} className="sm-shouted">{p}</b>
    const face = parts.indexOf(p) === i ? <Emote key={`${i}f`} word={p} /> : null
    out.push(...(!face ? [word] : i === 0 ? [face, '\u00a0', word] : [word, '\u00a0', face]))
  })
  if (plain) out.push(plain)
  return <>{out}</>
}

/** What Telly's viewers type: a stretch of ░ is snow, as wide as it is long. */
function Snow({ text, at }: { text: string; at?: LineKey }) {
  return (
    <>
      {text.split(/(░+)/).map((p, i) =>
        p.startsWith('░') ? <i key={i} className="sm-snow" style={{ width: `${p.length * 0.72}em` }} /> : <Words key={i} text={p} at={at} />,
      )}
    </>
  )
}

/** A message as it was typed, his own words in it and all. */
export const Typed = ({ text, at }: { text: string; at?: LineKey }) => (text.includes('░') ? <Snow text={fillHeard(text)} at={at} /> : <Words text={fillHeard(text)} at={at} />)

const ALERT_GEM: Record<ChatAlert['alert'], string> = {
  prime: '★',
  primeRenew: '★',
  sub: '★',
  resub: '★',
  gift: '♥',
  giftBomb: '♥',
  watchStreak: '◆',
  donation: '$',
  giftSubs: '♥',
  raid: '»',
  hypeTrain: '⚡',
}

function Alert({ line, at, held }: { line: ChatAlert; at: LineKey; held: boolean }) {
  const channel = useChannel()
  const donation = line.alert === 'donation'
  return (
    <div
      className="sm-chat-alert"
      data-alert={line.alert}
      data-size={donation ? donationSize(line.amount) : undefined}
      data-held={held || undefined}
    >
      <i className="gem">{ALERT_GEM[line.alert]}</i>
      <span className="what">
        {donation ? `${fillChannel(line.from, channel)} donated ` : fillChannel(line.text, channel, at)}
        {line.amount > 0 && <b className="amt">{`${donation ? '' : '+'}${fmtMoney(line.amount)}`}</b>}
      </span>
      {line.message && (
        <q>
          <Words text={line.message} at={at} />
        </q>
      )}
    </div>
  )
}

/**
 * One line of chat, under what he said if it answers that; `seed` is the run's, which with the line's id picks how the line calls the channel. `held`: it stops
 * at the top of the feed (donations.ts).
 */
export const Line = memo(function Line({ line, seed, held = false }: { line: ChatLine; seed: number; held?: boolean }) {
  const channel = useChannel()
  const at = { seed, id: line.id }
  if (line.kind === 'notice') return <div className="sm-chat-notice">{line.text}</div>
  if (line.kind === 'alert') return <Alert line={line} at={at} held={held} />
  const hue = HUES[line.hue % HUES.length]!
  const letter = line.paint === 'letter' ? (letterOf(line.from) ?? MOM) : undefined
  return (
    <div className="sm-chat-msg" data-paint={line.paint} data-held={held || undefined} data-look={line.look}>
      {line.re && <span className="sm-chat-re">{fillChannel(fillHeard(line.re), channel)}</span>}
      {letter && <Stamp d={letter} />}
      {line.look ? <FromBadge of={line.look} /> : line.badge === 'claude' && <OwnBadge />}
      {line.paint === 'guest' && <span className="sm-chat-guest">Guest</span>}
      <b className="u" style={line.paint === 'rainbow' || line.look ? undefined : { color: line.badge === 'claude' ? '#f09a74' : hue }}>
        {fillChannel(line.from, channel) /* a handle made of the channel's, {chtag}watcher_2019 */}
      </b>
      <span className="colon">: </span>
      <Typed text={line.text} at={at} />
    </div>
  )
})
