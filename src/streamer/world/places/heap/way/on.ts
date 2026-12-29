/** The new way up (`?way`, and WAY=1 in Node): off until all seven acts stand. */
export const WAY: boolean = typeof location !== 'undefined' ? new URLSearchParams(location.search).has('way')
  : !!(globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.WAY
