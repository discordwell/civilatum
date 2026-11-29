// The scrolling transcript of one terminal pane. Lines keep their sim tone; tool calls get a bullet and a bold
// verb; the last line is drawn a size up, because at visibility 0 it is the only status the player gets.
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { TermLine } from '../../../sim/types'
import { cx } from '../../kit'
import { isQuestion, parseToolLine } from './model'

function Line({ line, last }: { line: TermLine; last: boolean }) {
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
export function TermLines({ lines, account }: { lines: TermLine[]; account: string }) {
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
        <Line key={i} line={l} last={i === lines.length - 1} />
      ))}
    </div>
  )
}
