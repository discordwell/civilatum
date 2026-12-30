// How the world sounds. `const ear = ears()`, then once a frame, after the rules: `ear.listen(state, world, out, look)`, with `out`
// from the desk's gameOut(), or null on autopilot, off the air and in a pause. `look` is the picture's own Look, and what else
// Hearing lists. What happens is told by moments: how to name them is at the top of moments.ts. All of it on buttons:
// ?game=streamer&only=world-noise.
export { ears, type Hearing } from './ear'
export type { BandId } from './rig'
export { NOTES, PARTS, TUNE, UP } from './tune'
export { SOUND_IDS, type SoundId } from './sounds'
