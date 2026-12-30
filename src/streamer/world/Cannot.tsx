// For a browser that draws nothing in three dimensions: the drawn title, and what to do about it.
import { TitleCard, still } from '../builds/titles'

export function Cannot() {
  return <div className="world-cannot">
    <TitleCard build="bigCheese" at={still} />
    <CannotLine />
  </div>
}
export const CannotLine = () => <p className="cannot-line" role="alert">Your browser can’t show this one. Update it, or turn on graphics acceleration in its settings.</p>
export default Cannot
