// A key cap. Keys are game-layer objects: the same cream cap with a lamp-amber lip on every screen, which is
// how a panicking player finds the action inside either laptop.
import { cx } from './world'
import './Kbd.css'

const LABELS: Record<string, string> = {
  Enter: '↵',
  Escape: 'Esc',
  Esc: 'Esc',
  ArrowLeft: '←',
  ArrowRight: '→',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ' ': 'Space',
  Space: 'Space',
  Tab: 'Tab',
  Backspace: '⌫',
}

/** What a key cap shows for a KeyboardEvent.key value or a short name ('Enter' -> '↵', 'y' -> 'Y'). */
export function keyLabel(k: string): string {
  return LABELS[k] ?? (k.length === 1 ? k.toUpperCase() : k)
}

export type KbdSize = 'sm' | 'md' | 'lg'

/** A key cap: `<Kbd k="Enter" />`. `invert` swaps to a dark cap, for use on a lamp-amber surface. */
export function Kbd({ k, size = 'md', invert, className }: { k: string; size?: KbdSize; invert?: boolean; className?: string }) {
  const label = keyLabel(k)
  return (
    <kbd className={cx('k-kbd', `k-kbd-${size}`, invert && 'k-kbd-invert', label.length > 1 && 'k-kbd-word', className)} title={`Key: ${k === ' ' ? 'Space' : k}`}>
      {label}
    </kbd>
  )
}
