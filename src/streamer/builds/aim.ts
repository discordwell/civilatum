// Where in the window of the game he plays the thing is that he is on his way to, in its pixels: for his face, which stands over a corner of it (ui/windows/deadwatch/hides.ts).
export interface Aim { x: number; y: number }
let aim: Aim | null = null
export const aimNow = (): Aim | null => aim
export function setAim(to: Aim | null): void {
  aim = to
}
