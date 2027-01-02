// For a browser that draws nothing in three dimensions: the drawn title, and what to do about it.
import { TitleCard, still } from '../builds/titles'
import { CANNOT } from './sorry'

/** `map`: the one he would have been on. */
export function Cannot({ map }: { map: string }) {
  return <div className="world-cannot">
    <TitleCard build={map === 'alp' ? 'alp' : 'bigCheese'} at={still} />
    <CannotLine />
  </div>
}
export const CannotLine = () => <p className="cannot-line" role="alert">{CANNOT}</p>
export default Cannot
