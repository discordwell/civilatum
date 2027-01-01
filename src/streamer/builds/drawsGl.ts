let can: boolean | null = null
/** Asked before a game draws, which counts on a yes. A page drawn as text (a test) has no canvas to ask. A card that is at something else answers when it has done with that, so it is asked once. */
export const drawsGl = (): boolean =>
  (can ??= typeof document === 'undefined' || document.createElement('canvas').getContext('webgl2') !== null)
