// The shared UI kit. Every component comes in three worlds: 'gov' (work laptop), 'dev' (home laptop) and
// 'game' (HUD, room, hallway, screens). Pass `world`, or let GovWindow / DevPane / WorldScope set it for
// everything inside. See README.md for props and `?only=kit` for the live gallery.
import '../theme'

/** 'gov' | 'dev' | 'game': which look a component draws in. */
export type { World, Tone } from './world'
/** Sets the world (and its font and colors) for everything inside; takes no space unless `fill`. */
export { WorldScope } from './world'
/** The world a component should draw in: its own prop, else the nearest scope. */
export { useWorld } from './world'
/** Join class names, skipping falsy ones. */
export { cx } from './world'

/** The fixed 1440x900 board, scaled to the window and letterboxed. Safe to nest. */
export { Stage, useStageScale, fitStage, STAGE_W, STAGE_H, HUD_H } from './Stage'

/** A key cap hint: <Kbd k="Enter" /> draws ↵. Same cream cap in every world. */
export { Kbd, keyLabel } from './Kbd'

/** A button: variant = default | primary | danger | warn | good, size = sm | md | lg, optional keyHint. */
export { Button } from './Button'
export type { ButtonProps, ButtonVariant, ButtonSize } from './Button'
/** Press and hold to call onFire `rate` times a second: mouse-only typing. */
export { HoldButton } from './Button'
/** A numbered option row (k="1", label, detail): ping replies, decision options, pitches. */
export { Choice } from './Button'

/** A square government window with title bar, optional toolbar and status bar. Sets world 'gov' inside. */
export { GovWindow, ToolbarSep } from './Frame'
/** A glowing rounded home-laptop pane with a header row; glow = state tone. Sets world 'dev' inside. */
export { DevPane } from './Frame'
/** A box of related things: group box (gov), card (dev), glass panel (game). */
export { Panel } from './Frame'

/** A 0..1 bar with optional ghost preview, threshold marks, right-anchored or striped fill. */
export { Meter } from './Meter'
export type { MeterMark } from './Meter'
/** A bar of blocks; segments can have weights (the tier ladder); filled = blocks full, fractional ok. */
export { SegmentedMeter } from './Meter'
/** Time used (or left) on a deadline, calm to amber to red, striped when overdue; optional time label. */
export { DeadlineBar } from './Meter'
/** A draining ring with seconds in the middle; rings red in its last quarter. */
export { CountdownRing } from './Meter'

/** A status label: chip (dev), square tag (gov), soft pill (game). */
export { StatusPill } from './Pill'
/** A count badge (hides at 0) or short word like LIVE. */
export { Badge } from './Pill'

/** Controlled tabs with optional count badges and key hints. */
export { TabBar } from './TabBar'
export type { TabDef } from './TabBar'

/** One toast in a world's style. */
export { Toast, SIDE_WORLD } from './Toast'
/** Renders the sim's `state.toasts` (filter by side), fading each out at the end of its ttl. */
export { ToastStack } from './Toast'

/** A number that counts to its new value, bumps, and floats its signed change: money, heat, rapport. */
export { NumberPop } from './NumberPop'
/** A signed, coloured change: <Delta value={-24} format={fmtMoney} /> reads −$24 in the bad colour. */
export { Delta } from './NumberPop'

/** "0:09" from seconds, rounding up. */
export { fmtTimer } from './format'
/** "+12" / "−$24" with a real minus sign. */
export { signed } from './format'
/** The tone of a change, given whether up is good, bad, neutral or a gamble. */
export { deltaTone } from './format'
/** The tone of a countdown from the share of time left. */
export { deadlineTone } from './format'
export type { UpIs } from './format'
