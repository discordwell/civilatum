// The three looks every kit component comes in, and the tone words they share.
import { createContext, useContext } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import './world.css'

/** gov = the work laptop, dev = the home laptop, game = the player's own layer (HUD, room, hallway, screens). */
export type World = 'gov' | 'dev' | 'game'

/** What a color means. Each world draws a tone in its own palette (gov `bad` is a dull red, dev `bad` is coral). */
export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'hype' | 'alarm'

const WorldContext = createContext<World>('game')

/** The world a component draws in: its own `world` prop, else the nearest WorldScope / GovWindow / DevPane. */
export function useWorld(world?: World): World {
  const scoped = useContext(WorldContext)
  return world ?? scoped
}

/** Join class names, skipping falsy ones. */
export function cx(...names: (string | false | null | undefined)[]): string {
  return names.filter(Boolean).join(' ')
}

/** The classes that give an element its world's palette and, optionally, a tone (`--tone`, `--tone-ink`). */
export function worldClass(world: World, tone?: Tone): string {
  return tone ? `k-${world} k-tone-${tone}` : `k-${world}`
}

export function WorldProvider({ world, children }: { world: World; children: ReactNode }) {
  return <WorldContext.Provider value={world}>{children}</WorldContext.Provider>
}

/**
 * Sets the world for everything inside it: kit components default to it, and text inherits that world's font,
 * size and color. Takes no space unless `fill` (then it is a 100% x 100% block).
 */
export function WorldScope({ world, fill, className, style, children }: { world: World; fill?: boolean; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <WorldContext.Provider value={world}>
      <div className={cx('k-world', `k-${world}`, fill && 'k-world-fill', className)} style={style} data-world={world}>
        {children}
      </div>
    </WorldContext.Provider>
  )
}
