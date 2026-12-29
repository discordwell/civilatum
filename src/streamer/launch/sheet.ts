/** The sheet on which the title and the counter stand, as wide as the window and in its middle (`xMinYMid meet`). */
export const SHEET = {
  w: 1066, h: 600,
  /** How large its units are in a window, in pixels, and where it begins. */
  at(w: number, h: number): { m: number; y: number } {
    const m = Math.min(w / this.w, h / this.h)
    return { m, y: (h - this.h * m) / 2 }
  },
} as const
