// Containers: the government's square windows, the home laptop's glowing panes, and a panel for any world.
import type { CSSProperties, ReactNode } from 'react'
import { cx, useWorld, worldClass, WorldProvider } from './world'
import type { Tone, World } from './world'
import './Frame.css'

export interface GovWindowProps {
  title: ReactNode
  /** The little app icon in the title bar. Default: a square. Pass null to hide it. */
  icon?: ReactNode
  /** Draw the _ □ × buttons. Default true. Only × does anything, and only with onClose. */
  controls?: boolean
  onClose?: () => void
  /** An outer ring: 'warn' for amber (a chat that wants you), 'alarm' for ringing red (a call). */
  ring?: 'warn' | 'alarm'
  /** A row of buttons under the title bar. */
  toolbar?: ReactNode
  /** A status bar along the bottom. */
  status?: ReactNode
  className?: string
  bodyClassName?: string
  style?: CSSProperties
  children?: ReactNode
}

/** A square beige window with a navy title bar. Everything inside defaults to the gov world. */
export function GovWindow({ title, icon, controls = true, onClose, ring, toolbar, status, className, bodyClassName, style, children }: GovWindowProps) {
  return (
    <WorldProvider world="gov">
      <section className={cx('k-govwin', 'k-gov', ring && `k-ring-${ring}`, className)} style={style} aria-label={typeof title === 'string' ? title : undefined}>
        <header className="k-govwin-title">
          {icon === undefined ? <span className="k-govwin-icon" aria-hidden="true" /> : icon}
          <span className="k-govwin-ttl">{title}</span>
          {controls && (
            <span className="k-govwin-ctl">
              <button type="button" className="k-winbtn" tabIndex={-1} aria-hidden="true">
                _
              </button>
              <button type="button" className="k-winbtn" tabIndex={-1} aria-hidden="true">
                □
              </button>
              <button type="button" className="k-winbtn" disabled={!onClose} onClick={onClose} aria-label="Close">
                ×
              </button>
            </span>
          )}
        </header>
        {toolbar && <div className="k-govwin-toolbar">{toolbar}</div>}
        <div className={cx('k-govwin-body', bodyClassName)}>{children}</div>
        {status && <footer className="k-govwin-status">{status}</footer>}
      </section>
    </WorldProvider>
  )
}

/** A thin vertical rule between groups of toolbar buttons. */
export function ToolbarSep() {
  return <span className="k-toolbar-sep" aria-hidden="true" />
}

export interface DevPaneProps {
  /** The header row: chips, names, numbers. Omit for a bare pane. */
  header?: ReactNode
  /** The state glow: good = working (mint), warn = waiting (amber), bad = off the rails (coral). */
  glow?: Tone
  /** Breathe the glow: something here is waiting on you. */
  pulse?: boolean
  /** This pane has the keyboard (a lilac outline). */
  focused?: boolean
  onClick?: () => void
  label?: string
  className?: string
  bodyClassName?: string
  style?: CSSProperties
  children?: ReactNode
}

/** A rounded, blurred, glowing pane on the home laptop. Everything inside defaults to the dev world. */
export function DevPane({ header, glow, pulse, focused, onClick, label, className, bodyClassName, style, children }: DevPaneProps) {
  return (
    <WorldProvider world="dev">
      <section
        className={cx('k-devpane', worldClass('dev', glow), glow && 'k-glow', pulse && 'k-pulse', focused && 'k-focused', onClick && 'k-clickable', className)}
        style={style}
        aria-label={label}
        onClick={onClick}
      >
        {header && <header className="k-devpane-head">{header}</header>}
        <div className={cx('k-devpane-body', bodyClassName)}>{children}</div>
      </section>
    </WorldProvider>
  )
}

export interface PanelProps {
  world?: World
  title?: ReactNode
  /** Right side of the header: a count, a price, a hint. */
  aside?: ReactNode
  /** A colour edge: an urgency flag at work, a category stripe at home, a lit ring in the game. */
  accent?: Tone
  className?: string
  bodyClassName?: string
  style?: CSSProperties
  children?: ReactNode
}

/** A box of related things: a group box at work, a card at home, a glass panel in the game layer. */
export function Panel({ world, title, aside, accent, className, bodyClassName, style, children }: PanelProps) {
  const w = useWorld(world)
  return (
    <WorldProvider world={w}>
      <section className={cx('k-panel', worldClass(w, accent), accent && 'k-accent', className)} style={style}>
        {(title || aside) && (
          <header className="k-panel-head">
            {title && <span className="k-panel-title">{title}</span>}
            {aside && <span className="k-panel-aside">{aside}</span>}
          </header>
        )}
        <div className={cx('k-panel-body', bodyClassName)}>{children}</div>
      </section>
    </WorldProvider>
  )
}
