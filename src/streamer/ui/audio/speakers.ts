// The way out: a limiter, and a soft clip behind it. Whoever plays the desk's games on a page of its own goes the same way, so that one
// and the same ride is as loud there as here.

/**
 * The side games' level against the cues. Gacha Gamblor's part page ran its sounds at 0.9 into a gentle compressor
 * and Deadwatch's at 0.5: this sits them with the desk's cues, so a peg run, a shot and a toast read at one loudness.
 */
export const GAME_GAIN = 0.8

/** A curve that is straight up to 0.8 and bends smoothly to 0.99: nothing that reaches it can clip. */
function softClip(): Float32Array<ArrayBuffer> {
  const n = 4096
  const c = new Float32Array(new ArrayBuffer(n * 4))
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    const a = Math.abs(x)
    c[i] = a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19))
  }
  return c
}

/** Everything goes in at `master`, and `out` is what reaches the speakers. */
export function speakers(ctx: BaseAudioContext, dest: AudioNode = ctx.destination): { master: GainNode; out: AudioNode } {
  const master = ctx.createGain()
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -6
  limiter.knee.value = 3
  limiter.ratio.value = 20
  limiter.attack.value = 0.001
  limiter.release.value = 0.15
  const out = ctx.createWaveShaper()
  out.curve = softClip()
  out.oversample = '2x'
  master.connect(limiter).connect(out).connect(dest)
  return { master, out }
}

/** Where a game goes in that has the page to itself. */
export function gameOnly(ctx: BaseAudioContext): GainNode {
  const { master } = speakers(ctx)
  master.gain.value = GAME_GAIN
  return master
}
