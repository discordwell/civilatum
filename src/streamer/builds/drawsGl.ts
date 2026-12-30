/** Asked before a game draws, which counts on a yes. A page drawn as text (a test) has no canvas to ask. */
export const drawsGl = (): boolean =>
  typeof document === 'undefined' || document.createElement('canvas').getContext('webgl2') !== null
