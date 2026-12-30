export interface Rect { left: number; right: number; top: number; bottom: number }

/**
 * Small square pictures that want to lie at points of a map on which other things lie already: how far each has to move so that it lies on none of them and on no other
 * picture. The nearest place there is; and where there is none, the one where the least is hidden.
 */
export function aparts(mine: readonly { x: number; y: number; half: number }[], taken: readonly Rect[]): [number, number][] {
  const all: Rect[] = [...taken]
  return mine.map(({ x, y, half }) => {
    const hides = (dx: number, dy: number): number => all.reduce((sum, b) => sum +
      Math.max(0, Math.min(x + dx + half, b.right) - Math.max(x + dx - half, b.left)) * Math.max(0, Math.min(y + dy + half, b.bottom) - Math.max(y + dy - half, b.top)), 0)
    let [to, least]: [[number, number], number] = [[0, 0], hides(0, 0)]
    for (let far = half / 2; far < half * 8 && least > 0; far += half / 2) for (let i = 0; i < 16 && least > 0; i++) {
      const way: [number, number] = [Math.cos((i * Math.PI) / 8) * far, Math.sin((i * Math.PI) / 8) * far]
      const much = hides(...way)
      if (much < least - 1 || !much) [to, least] = [way, much]
    }
    all.push({ left: x + to[0] - half, right: x + to[0] + half, top: y + to[1] - half, bottom: y + to[1] + half })
    return to
  })
}
