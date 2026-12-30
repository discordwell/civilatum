import { fetchRivals } from '../world/places/runner/rival'

// A ride in an address (world/places/runner/rival): what the page does with it. It is fetched after the first picture, or at once by whoever comes with one.

type Post = typeof import('./Post')
let has: Post | null = null
export const post = (): Post | null => has
export const fetchPost = async (): Promise<void> => { if (await fetchRivals()) has ??= await import('./Post') }
/** What stands behind the `#`, where there is more than nothing. */
export const asked = (): string => (location.hash.length > 20 ? location.hash : '')
// Somebody has pasted another one over it. The page begins anew with that, and has kept all there was until then.
window.addEventListener('hashchange', () => { if (asked()) location.reload() })
/** The same, for whoever waits for it before anything is to be seen: where the line is bad the page begins as ever. */
export const fetchSoon = (): Promise<unknown> => Promise.race([fetchPost().catch(() => {}), new Promise((then) => setTimeout(then, 9000))])
