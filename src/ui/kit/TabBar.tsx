// A row of tabs: property-sheet tabs at work, glowing drawer tabs at home, pills in the game layer.
import type { ReactNode } from 'react'
import { Badge } from './Pill'
import { Kbd } from './Kbd'
import { cx, useWorld, worldClass } from './world'
import type { Tone, World } from './world'
import './TabBar.css'

export interface TabDef<T extends string = string> {
  id: T
  label: ReactNode
  /** A count badge after the label ("37", "12 new"). 0 hides it. */
  count?: number | string
  countTone?: Tone
  keyHint?: string
  disabled?: boolean
}

export interface TabBarProps<T extends string> {
  tabs: TabDef<T>[]
  value: T
  onChange: (id: T) => void
  world?: World
  /** Extra content at the right end of the bar. */
  aside?: ReactNode
  label?: string
  className?: string
}

/** Tabs. Controlled: you hold `value` (or read it from the game state) and act on `onChange`. */
export function TabBar<T extends string>({ tabs, value, onChange, world, aside, label, className }: TabBarProps<T>) {
  const w = useWorld(world)
  return (
    <div className={cx('k-tabs', worldClass(w), className)} role="tablist" aria-label={label}>
      {tabs.map((t) => {
        const on = t.id === value
        return (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={on}
            disabled={t.disabled}
            className={cx('k-tab', on && 'k-on')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => onChange(t.id)}
          >
            {t.keyHint && w === 'game' && <Kbd k={t.keyHint} invert={on} />}
            <span className="k-tab-label">{t.label}</span>
            {t.count !== undefined && (
              <Badge world={w} tone={t.countTone ?? (w === 'dev' ? 'neutral' : 'bad')}>
                {t.count}
              </Badge>
            )}
            {t.keyHint && w !== 'game' && <Kbd k={t.keyHint} size="sm" />}
          </button>
        )
      })}
      {aside && <span className="k-tabs-aside">{aside}</span>}
    </div>
  )
}
