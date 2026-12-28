// The crash that has a terminal for fifteen seconds, and knows exactly whose fault it was. Claude hangs in the air
// for a moment, then he drops (Guy.tsx) and this comes down behind him. On the stream it leaves your face free; a
// card has its headline on one line and the newest taunt.
import { useRef } from 'react'
import type { Crash as Words } from '../../../../content/coding'
import { useBeforePaint } from '../../../desk/Fit'
import type { Room } from '../view'
import './scenes.css'

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n))
const easeOut = (n: number): number => 1 - (1 - clamp01(n)) ** 3

/** The screen comes down when he does (pixelClaude.ts). */
const DROP = 0.5
/** Beside your face there is this much room for all that is written; with less it stands over the face. */
const WIDE = 300

function restartProgress(sec: number): number {
  if (sec < 10.2) return 0.9 * clamp01(sec / 10.2)
  if (sec < 11.1) return 0.9 - 0.32 * clamp01((sec - 10.2) / 0.9)
  if (sec < 14) return 0.58 + 0.13 * clamp01((sec - 11.1) / 2.9)
  return 1
}

/** One line of a headline is never smaller: a longer one takes two lines of this, in px. */
const LEAST_HEAD = 14

/** The headline as large as it stands on one line, or as its style sheet has it. */
function Head({ text, one }: { text: string; one: boolean }) {
  const el = useRef<HTMLHeadingElement>(null)
  useBeforePaint(() => {
    const h = el.current
    if (!h) return
    Object.assign(h.style, { fontSize: '', whiteSpace: '', width: '' })
    if (!one) return
    const most = parseFloat(getComputedStyle(h).fontSize)
    const box = getComputedStyle(h.parentElement!)
    const room = h.parentElement!.clientWidth - parseFloat(box.paddingLeft) - parseFloat(box.paddingRight)
    const px = Math.floor(Math.min(1, room / h.offsetWidth) * most * 2) / 2
    if (px >= LEAST_HEAD) h.style.fontSize = `${px}px`
    else Object.assign(h.style, { fontSize: `${LEAST_HEAD}px`, whiteSpace: 'normal', width: 'auto' })
  })
  return (
    <h1 ref={el} className={`tmx-crash-head${one ? ' one' : ''}${text.length > 26 ? ' long' : ''}`}>
      {text}
    </h1>
  )
}

/**
 * `sec`: seconds since it went down, 0..15. It stands still while the game is paused. `face`: what your face covers
 * of it.
 */
export function Crash(p: { words: Words; sec: number; card?: boolean; face?: Room | null }) {
  const { words, sec, card = false, face = null } = p
  const t = Math.max(0, Math.min(15, sec))
  const glitch = 1 - clamp01(t / 0.95)
  const lineAt = (index: number): number => 1.15 + index * 2.02
  const said = words.lines.filter((_line, index) => t >= lineAt(index))
  const restart = restartProgress(t)
  const bands: [string, number, string][] = [
    ['one', -7, words.head],
    ['two', 11, words.head],
    ['three', -15, card ? '' : words.code],
  ]
  const free = face && (face.x < WIDE ? { height: face.y } : { width: face.x })
  const cls = `tmx-crash${card ? ' card' : ''}${t < DROP ? ' early' : ''}`
  return (
    <div className={cls} role="alert" aria-label={`${words.head} ${words.code}`}>
      <div className="tmx-crash-tear" aria-hidden style={{ opacity: glitch }}>
        {bands.map(([name, by, text]) => (
          <span
            key={name}
            className={`tmx-crash-tear-band tmx-crash-tear-band-${name}`}
            style={{ transform: `translateX(${glitch * by}cqw)` }}
          >
            {text}
          </span>
        ))}
      </div>
      {t >= DROP && (
        <div className="tmx-crash-safe" style={free ?? undefined}>
          <Head text={words.head} one={card} />
          <div className="tmx-crash-taunts" aria-live="polite">
            {said.map((line, index) => (
              <p
                className={`tmx-crash-taunt${index === said.length - 1 ? ' newest' : ''}`}
                key={line}
                style={{ clipPath: `inset(0 ${100 - easeOut((t - lineAt(index)) / 0.34) * 100}% 0 0)` }}
              >
                {line}
              </p>
            ))}
          </div>
          <div className="tmx-crash-footer">
            {!card && <code>{words.code}</code>}
            <div className="tmx-crash-restart" aria-label={`Restart ${Math.round(restart * 100)} percent`}>
              <span className="tmx-crash-restart-fill" style={{ width: `${restart * 100}%` }} />
            </div>
            <span className="tmx-crash-restart-label">
              {restart === 1 ? 'RESTARTED' : 'RESTARTING'} {Math.round(restart * 100)}%
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
