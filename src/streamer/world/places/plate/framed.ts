import type { Eye } from '../../types'

/** What was composed for 16 to 9 keeps its place from left to right, beside the streamer's face, however narrow the picture is. */
export const framed = (e: Eye, shape: number): Eye => ({ ...e, wide: 2 * Math.atan(Math.tan(e.wide / 2) * Math.max(1, 16 / 9 / shape)) })
