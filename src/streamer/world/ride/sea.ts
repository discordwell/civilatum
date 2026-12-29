// The sea's skin, for everybody who swims on it or draws it: the same hill of water at the same time.

const WAVE = { high: 0.175, long: 22, time: 4, dies: 5 }
const K = (2 * Math.PI) / WAVE.long
/** They come from the south-west, and a smaller one from the west. */
const [DX, DZ] = [0.64, -0.77]

/**
 * The height of the sea above its level at (x, z), `t` seconds into the run, where it is `deep` metres deep; it dies out where the
 * water gets shallow. With it how it slopes, metres up for each metre east and south.
 */
export function sea(t: number, x: number, z: number, deep: number): { y: number; dx: number; dz: number } {
  const k = WAVE.high * Math.min(1, Math.max(0, deep / WAVE.dies))
  if (!k) return { y: 0, dx: 0, dz: 0 }
  const w = (2 * Math.PI) / WAVE.time
  const a = (x * DX + z * DZ) * K - t * w
  const b = x * K * 1.7 - t * w * 1.3
  return { y: k * (Math.sin(a) * 0.8 + Math.sin(b) * 0.2), dx: k * K * (Math.cos(a) * DX * 0.8 + Math.cos(b) * 0.34), dz: k * K * Math.cos(a) * DZ * 0.8 }
}
