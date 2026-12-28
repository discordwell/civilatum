// The crash that has a terminal for fifteen seconds, and knows exactly whose fault it was.
import type { CSSProperties } from 'react'
import type { Crash as Words } from '../../../../content/coding'
import { FACE_HEAD, FACE_WIDE } from '../../../desk/grid'
import type { Cover } from '../../camCover'
import './scenes.css'

const clamp01 = (n: number): number => Math.max(0, Math.min(1, n))
const easeOut = (n: number): number => 1 - (1 - clamp01(n)) ** 3

function restartProgress(sec: number): number {
  if (sec < 10.2) return 0.9 * clamp01(sec / 10.2)
  if (sec < 11.1) return 0.9 - 0.32 * clamp01((sec - 10.2) / 0.9)
  if (sec < 14) return 0.58 + 0.13 * clamp01((sec - 11.1) / 2.9)
  return 1
}

/** What is written stands clear of your face, and at the foot of the sign on its chest: over it in a narrow terminal, else beside it. */
function clearOf(cover: Cover | null, over: boolean): CSSProperties {
  if (!cover) return {}
  const sign = Math.round(cover.h * (FACE_WIDE - FACE_HEAD)) // it is as wide as the sticker, and the head is not
  const { x, w, h } = cover
  const at = over ? { '--foot': `${h}px` } : x > 8 ? { '--free': `${x}px`, '--free-foot': `${x - sign}px` } : { '--from': `${w}px`, '--from-foot': `${w + sign}px` }
  return at as CSSProperties
}

/**
 * `sec`: seconds since it went down, 0..15, about twenty new values a second.
 * It stands still while the game is paused.
 */
export function Crash({ words, sec, cover = null, over = false }: { words: Words; sec: number; cover?: Cover | null; over?: boolean }) {
  const t = Math.max(0, Math.min(15, sec))
  const glitch = t < 0.85 ? 1 - clamp01(t / 0.85) : 0
  const headlineSettle = easeOut(clamp01(t / 0.7))
  const lineAt = (index: number): number => 1.15 + index * 2.02
  const latest = words.lines.reduce((found, _line, index) => (t >= lineAt(index) ? index : found), -1)
  const restart = restartProgress(t)

  return (
    <div className="tmx-crash" style={clearOf(cover, over)} role="alert" aria-label={`${words.head} ${words.code}`}>
      <div className="tmx-crash-tear" aria-hidden style={{ opacity: glitch }}>
        <span
          className="tmx-crash-tear-band tmx-crash-tear-band-one"
          style={{ transform: `translateX(${glitch * -7}cqw)` }}
        >
          {words.head}
        </span>
        <span
          className="tmx-crash-tear-band tmx-crash-tear-band-two"
          style={{ transform: `translateX(${glitch * 11}cqw)` }}
        >
          {words.head}
        </span>
        <span
          className="tmx-crash-tear-band tmx-crash-tear-band-three"
          style={{ transform: `translateX(${glitch * -15}cqw)` }}
        >
          {words.code}
        </span>
      </div>
      <div className="tmx-crash-safe">
        <div
          className="tmx-crash-head"
          style={{ transform: `translateY(${(1 - headlineSettle) * -2}cqh) scale(${0.88 + headlineSettle * 0.12})` }}
        >
          {words.head}
        </div>
        <div className="tmx-crash-taunts" aria-live="polite">
          {words.lines.map((line, index) => {
            const start = lineAt(index)
            const typed = easeOut((t - start) / 0.34)
            const visible = t >= start
            const newest = index === latest
            return (
              <p
                className={`tmx-crash-taunt${newest ? ' tmx-crash-taunt-newest' : ''}`}
                key={`${line}-${index}`}
                style={{
                  opacity: !visible ? 0 : newest ? 1 : 0.62,
                  clipPath: `inset(0 ${100 - typed * 100}% 0 0)`,
                  transform: `translateY(${visible ? 0 : 1.5}cqh)`,
                }}
              >
                {line}
              </p>
            )
          })}
        </div>
        <div className="tmx-crash-footer">
          <code>{words.code}</code>
          <div className="tmx-crash-restart" aria-label={`Restart ${Math.round(restart * 100)} percent`}>
            <span className="tmx-crash-restart-fill" style={{ width: `${restart * 100}%` }} />
          </div>
          <span className="tmx-crash-restart-label">
            {restart === 1 ? 'RESTARTED' : 'RESTARTING'} {Math.round(restart * 100)}%
          </span>
        </div>
      </div>
    </div>
  )
}
