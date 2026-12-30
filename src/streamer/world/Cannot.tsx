// For a browser that draws nothing in three dimensions: the drawn title, and what to do about it.
import { TitleCard, still } from '../builds/titles'
import { CANNOT } from './sorry'

export function Cannot() {
  return <div className="world-cannot">
    <TitleCard build="bigCheese" at={still} />
    <CannotLine />
  </div>
}
export const CannotLine = () => <p className="cannot-line" role="alert">{CANNOT}</p>
export default Cannot
