// A cell of the top bar that flashes when its number moves by `min`, and shakes when it moves the wrong way.
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { cx } from '../kit'

/** Counts changes of at least `min` (smaller ones add up), so a cell can react once per real move. */
function useJolt(value: number, min: number): { n: number; up: boolean } {
  const base = useRef(value)
  const [jolt, setJolt] = useState({ n: 0, up: true })
  useEffect(() => {
    const d = value - base.current
    if (Math.abs(d) < min) return
    base.current = value
    setJolt((j) => ({ n: j.n + 1, up: d > 0 }))
  }, [value, min])
  return jolt
}

const SHAKE: Keyframe[] = [
  { transform: 'none' },
  { transform: 'translateX(-4px)' },
  { transform: 'translateX(4px)' },
  { transform: 'translateX(-2px)' },
  { transform: 'translateX(1px)' },
  { transform: 'none' },
]

export function JoltCell({ value, min, upIs, hype, className, children }: { value: number; min: number; upIs: 'good' | 'bad'; hype?: boolean; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const jolt = useJolt(value, min)
  const good = jolt.up === (upIs === 'good')
  useEffect(() => {
    if (jolt.n === 0 || good || !ref.current?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    ref.current.animate(SHAKE, { duration: 380, easing: 'linear' })
  }, [jolt.n, good])
  return (
    <div ref={ref} className={cx('hud-cell', className)}>
      {children}
      {jolt.n > 0 && <i key={jolt.n} className={cx('hud-jolt', hype ? 'hud-jolt-hype' : good ? 'hud-jolt-good' : 'hud-jolt-bad')} aria-hidden="true" />}
    </div>
  )
}
