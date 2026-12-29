type Biquad = readonly [b0: number, b1: number, b2: number, a1: number, a2: number]
function filtered(x: Float32Array, [b0, b1, b2, a1, a2]: Biquad): Float32Array {
  const y = new Float32Array(x.length)
  let [x1, x2, y1, y2] = [0, 0, 0, 0]
  for (let i = 0; i < x.length; i++) {
    const v = x[i]!
    const out = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2
    x2 = x1
    x1 = v
    y2 = y1
    y1 = out
    y[i] = out
  }
  return y
}

/** As an ear weighs it (ITU-R BS.1770): deep bass hardly counts, and what lies over 1.5 kHz counts for more. */
export function weighed(x: Float32Array, rate: number): Float32Array {
  const [k, q, v] = [Math.tan((Math.PI * 1681.97) / rate), 0.70718, 10 ** (4 / 20)]
  const [m, a0] = [v ** 0.49967, 1 + k / q + k * k]
  const shelf: Biquad = [(v + (m * k) / q + k * k) / a0, (2 * (k * k - v)) / a0, (v - (m * k) / q + k * k) / a0, (2 * (k * k - 1)) / a0, (1 - k / q + k * k) / a0]
  const [h, p] = [Math.tan((Math.PI * 38.135) / rate), 0.50033]
  const c0 = 1 + h / p + h * h
  return filtered(filtered(x, shelf), [1, -2, 1, (2 * (h * h - 1)) / c0, (1 - h / p + h * h) / c0])
}
