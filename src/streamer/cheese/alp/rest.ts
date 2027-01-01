import { fetchHim } from '../himLater'

/** What comes with the places besides them: whatever of him and of the game nobody needs in the cellar. */
export const fetchRest = async (): Promise<void> => { await fetchHim(false) }
