// One line of chat as Twitch draws it: a badge, a coloured name, the message with its emote words as chips. Lines never
// change once posted, so each is drawn once and memoized by identity: at 20 lines a second React touches only the new.
import { memo } from 'react'
import type { ReactNode } from 'react'
import { EMOTES } from '../../../content/chat'
import { fillChannel } from '../../../identity/channel'
import type { LineKey } from '../../../identity/channel'
import { useChannel } from '../../../identity/record'
import type { Badge, ChatAlert, ChatLine } from '../../../sim/systems/chat/types'
import { fmtMoney } from '../../format'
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

/** The badge before a name: small original glyphs, not Twitch's. */
function BadgeIcon({ badge, hue }: { badge: Badge; hue: string }) {
  switch (badge) {
    case 'sub':
      return (
        <svg className="sm-chat-badge" viewBox="0 0 12 12" aria-label="subscriber">
          <rect x="0.5" y="0.5" width="11" height="11" rx="3" fill={hue} opacity="0.9" />
          <path d="M6 2.6 7.1 5h2.4L7.6 6.6l.7 2.6L6 7.8 3.7 9.2l.7-2.6L2.5 5h2.4Z" fill="#0b1a1e" opacity="0.8" />
        </svg>
      )
    case 'og':
      return (
        <svg className="sm-chat-badge" viewBox="0 0 12 12" aria-label="long-time subscriber">
          <rect x="0.5" y="0.5" width="11" height="11" rx="3" fill="#ffd15c" />
          <path d="M6 2.6 7.1 5h2.4L7.6 6.6l.7 2.6L6 7.8 3.7 9.2l.7-2.6L2.5 5h2.4Z" fill="#5a3a00" />
        </svg>
      )
    case 'gifter':
      return (
        <svg className="sm-chat-badge" viewBox="0 0 12 12" aria-label="gifter">
          <rect x="1" y="4.5" width="10" height="7" rx="1.5" fill="#ff7ad9" />
          <rect x="0.5" y="3" width="11" height="2.6" rx="1" fill="#ffb3ea" />
          <path d="M6 3v8.5" stroke="#5a0b40" strokeWidth="1.3" />
        </svg>
      )
    case 'vip':
      return (
        <svg className="sm-chat-badge" viewBox="0 0 12 12" aria-label="VIP">
          <path d="M6 1 11 5.2 6 11 1 5.2Z" fill="#ff5fb0" />
          <path d="M3.4 5.2h5.2" stroke="#fff" strokeWidth="0.9" opacity="0.7" />
        </svg>
      )
    case 'mod':
      return (
        <svg className="sm-chat-badge" viewBox="0 0 12 12" aria-label="moderator">
          <rect x="0.5" y="0.5" width="11" height="11" rx="3" fill="#2fbf71" />
          <path d="m3 9 5-5M7 3h2v2M3.6 7.2l1.2 1.2" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )
  }
}

/**
 * The message's words, with each emote word drawn as a tinted chip. Emotes are words here, never the real images. The
 * channel's tokens are filled with the player's channel as they are drawn (identity/channel.ts): `at`, the run and the
 * line, lets a line call it by a nickname, the same line the same way every time. An emote is known by its word as
 * written, so the channel's own ({chemote}L) is one whatever the name.
 */
export function Words({ text, at }: { text: string; at?: LineKey }) {
  const channel = useChannel()
  const parts = text.split(/(\s+)/)
  const out: ReactNode[] = []
  let plain = ''
  parts.forEach((p, i) => {
    const mood = EMOTES[p]
    const shown = fillChannel(p, channel, at)
    if (mood === undefined) {
      plain += shown
      return
    }
    if (plain) out.push(plain)
    plain = ''
    out.push(
      <i key={i} className="sm-em" data-m={mood}>
        {shown}
      </i>,
    )
  })
  if (plain) out.push(plain)
  return <>{out}</>
}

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

function Alert({ line, at }: { line: ChatAlert; at: LineKey }) {
  const channel = useChannel()
  return (
    <div className="sm-chat-alert" data-alert={line.alert}>
      <i className="gem">{ALERT_GEM[line.alert]}</i>
      <span className="what">
        {fillChannel(line.text, channel, at)}
        {line.amount > 0 && line.alert !== 'donation' && <b className="amt">+{fmtMoney(line.amount)}</b>}
      </span>
      {line.message && <q>{fillChannel(line.message, channel, at)}</q>}
    </div>
  )
}

/** One line of chat; `seed` is the run's, which with the line's id picks how the line calls the channel. */
export const Line = memo(function Line({ line, seed }: { line: ChatLine; seed: number }) {
  const channel = useChannel()
  const at = { seed, id: line.id }
  if (line.kind === 'notice') return <div className="sm-chat-notice">{line.text}</div>
  if (line.kind === 'alert') return <Alert line={line} at={at} />
  const hue = HUES[line.hue % HUES.length]!
  return (
    <div className="sm-chat-msg" data-paint={line.paint}>
      {line.badge && <BadgeIcon badge={line.badge} hue={hue} />}
      {line.paint === 'guest' && <span className="sm-chat-guest">Guest</span>}
      <b className="u" style={line.paint === 'rainbow' ? undefined : { color: hue }}>
        {fillChannel(line.from, channel) /* a handle made of the channel's, {chtag}watcher_2019 */}
      </b>
      <span className="colon">: </span>
      <Words text={fillHeard(line.text)} at={at} />
    </div>
  )
})
