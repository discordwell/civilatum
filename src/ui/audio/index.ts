// The game's sound, synthesized with the Web Audio API: no files, no dependencies.
//   initAudio()            call once from a user gesture; plays every sim event from then on
//   sfx(name, side)        the UI's own sounds: key, send, click, deny, step (a footfall; side = where you walk), open, close
//   setMuted / isMuted     remembered in this browser; useMuted() for a toggle
// Sim events map to sounds in cues.ts, the mix (panning, muffling) is mix.ts, the music is music.ts.
// `?only=audio` is the sound bench: a button per sound, the music's knobs, and the offline level check.

/** Sounds the UI plays directly (sim events are handled inside the audio module through onEvents). */
export type { SfxName } from './engine'
/** Call once from a user gesture (browsers block audio before one). Subscribes to sim events. Safe to call again. */
export { initAudio } from './engine'
/** Play a UI sound, panned to the side it belongs to. Does nothing before initAudio or while muted. */
export { sfx } from './engine'
/** Play one of the sim's sounds by hand: the pile landing when you sit back down (work/WorkScreen.tsx). */
export { playSound } from './engine'
export type { SoundId } from './sounds'
/** Mute or unmute everything; remembered in localStorage. */
export { setMuted, isMuted } from './engine'
/** The mute state as React state, for a mute toggle anywhere. */
export { useMuted } from './engine'
