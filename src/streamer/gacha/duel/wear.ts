// What Gamblor hides behind while somebody calls his balls, and who he is after he has been closed. Every drawing is in
// his own units: his middle at 0, 0, his edge at 1, up is minus y; his eyes at (±0.33, -0.22), 0.235 large, his mouth
// round (0, 0.46), ±0.66 wide with all his teeth in it. A drawing is all of what `o` says and of nothing else: no clock,
// no dice, no memory. `t` is in seconds, for what lives a little by itself; it stands still for less motion.

/** Left or right as the player sees it, or neither. */
export type Way = -1 | 0 | 1

export interface Wear {
  /**
   * Sunglasses over his eyes. `on`: 0 they are still above him, 1 they sit. `glint`: the glass in which a light flashes,
   * `flash` how brightly now, 0 to 1.
   */
  shades(c: CanvasRenderingContext2D, o: { on: number; glint: Way; flash: number; t: number }): void
  /** He has turned his back: what is on it, over the bare ball or over what he wears. */
  sticker(c: CanvasRenderingContext2D, o: { t: number }): void
  /**
   * And his two gloved hands behind it. One of them points to the side `point`, `out` 0 to 1 of the way there; `crossed`: the fingers of
   * the hand that points are crossed.
   */
  hands(c: CanvasRenderingContext2D, o: { point: Way; out: number; crossed: boolean; t: number }): void
  /** Sweat on his face, `much` 0 to 1. */
  sweat(c: CanvasRenderingContext2D, o: { much: number; t: number }): void
  /** A gloved hand with a handkerchief over his forehead, `k` 0 to 1 from one side to the other and away. */
  wipe(c: CanvasRenderingContext2D, o: { k: number; t: number }): void
  /** The new management, one after the other. */
  moustache(c: CanvasRenderingContext2D, o: Worn): void
  wig(c: CanvasRenderingContext2D, o: Worn): void
  bag(c: CanvasRenderingContext2D, o: Worn): void
}

/** `hop`: how fast he is going up or down, -1 to 1, for what is loose on him. `behind`: one sees it from behind. */
export interface Worn {
  hop: number
  t: number
  behind?: boolean
}

export interface Shop {
  /**
   * The shutter over the whole machine, `w` by `h` pixels, `down` 0 to 1 of the way, `t` seconds since it hit the floor
   * (under 0 before). `peep`: 0 to 1, a slat is lifted and his eyes look out, to the side `look` (-1 to 1). `kicks`: how
   * often he has bumped into it from inside, a dent each, the last one `since` seconds ago.
   */
  shutter(
    c: CanvasRenderingContext2D,
    o: { w: number; h: number; down: number; t: number; peep: number; look: number; kicks: number; since: number },
  ): void
  /** A banner across the top of the machine, `w` pixels wide: UNDER NEW MANAGEMENT. `on` 0 to 1, as it is unrolled. */
  banner(c: CanvasRenderingContext2D, o: { w: number; h: number; on: number; t: number }): void
}
