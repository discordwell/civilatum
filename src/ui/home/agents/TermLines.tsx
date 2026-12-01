// The scrolling transcript of one terminal pane. Lines keep their sim tone; tool calls get a bullet and a bold
// verb; the last line is drawn a size up, because at visibility 0 it is the only status the player gets.
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { TermLine } from '../../../sim/types'
import { cx } from '../../kit'
import type { AnswerKeys } from './homeKeys'
import { isQuestion, parseToolLine } from './model'

/**
 * A line as the pane prints it. The sim writes a permission prompt `[y/n]` and the answer `> y` or `> n`; typing the
 * words they are answered with other keys (homeKeys ANSWER_KEYS), and the terminal names those.
 */
export function termText(line: TermLine, keys: AnswerKeys): string {
  if (line.tone === 'warn') return line.text.replace(/\[y\/n\]$/, `[${keys.allow}/${keys.deny}]`)
  if (line.tone === 'user' && (line.text === '> y' || line.text === '> n')) return `> ${line.text === '> y' ? keys.allow : keys.deny}`
  return line.text
}

function Line({ line: raw, last, keys }: { line: TermLine; last: boolean; keys: AnswerKeys }) {
  const line = { ...raw, text: termText(raw, keys) }
  const cls = cx('tl', `tl-${line.tone}`, last && 'tl-last', last && line.tone === 'warn' && isQuestion(line.text) && 'tl-ask')
  if (line.tone === 'user') return <div className={cls}>{line.text.replace(/^>\s?/, '')}</div>
  const tool = line.tone === 'out' || line.tone === 'good' || line.tone === 'bad' ? parseToolLine(line.text) : null
  if (tool) {
    return (
      <div className={cx(cls, 'tl-tool')}>
        <b>{tool.tool}</b>
        <span className="tl-arg">({tool.arg})</span> {tool.rest && <span className="tl-res">{tool.rest}</span>}
      </div>
    )
  }
  return <div className={cls}>{line.text}</div>
}

/** Keeps the newest line in view unless the player has scrolled up to read. */
export function TermLines({ lines, account, keys }: { lines: TermLine[]; account: string; keys: AnswerKeys }) {
  const ref = useRef<HTMLDivElement>(null)
  const stick = useRef(true)
  const tail = lines.length > 0 ? lines[lines.length - 1]!.text : ''
  useLayoutEffect(() => {
    const el = ref.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [lines.length, tail])
  // The pane shrinks when a drawer opens or the fleet grows: keep the last line in view.
  useEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => {
      if (stick.current) el.scrollTop = el.scrollHeight
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div
      ref={ref}
      className="ap-term"
      onScroll={(e) => {
        const el = e.currentTarget
        stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 24
      }}
    >
      <div className="ap-welcome" aria-hidden="true">
        <b>✻ Welcome to Claude Code</b>
        <span>cwd: ~/civilatum</span>
        <span>login: {account}</span>
      </div>
      {lines.map((l, i) => (
        <Line key={i} line={l} last={i === lines.length - 1} keys={keys} />
      ))}
    </div>
  )
}
