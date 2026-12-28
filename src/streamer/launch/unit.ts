import type { CSSProperties } from 'react'
import { useGrid } from '../ui/desk/grid'

/** A window less wide than this for its height is a tall one: half of a big screen, or one stood on its end. */
const TALL = 1.25

/**
 * The page after the show and the card, for the window as it is. Both are set in one length, --u: a hundredth of a 16:9
 * window's width, of the biggest that fits into this one, and what is left over goes to their pictures. In a tall window
 * they are folded another way (data-tall) and are `across` of it wide.
 */
export function useUnit(across: number): { style: CSSProperties; 'data-tall'?: true } {
  const { w, h } = useGrid()
  const tall = w / h < TALL
  const u = tall ? w / across : Math.min(w / 100, (h * 16) / 900)
  return { style: { '--u': `${u.toFixed(2)}px` } as CSSProperties, ...(tall && { 'data-tall': true }) }
}
