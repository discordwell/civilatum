import '../../world/games/alp/over.css'
import { Name } from '../../world/games/alp/Name'
import picture from './alp.webp'
import './alp.css'

/** The finished game where it stands still: on the card after Publish, in its window until the first live picture is there, on a tile of the work row, on the shop's page, in the night's clip. It is taken from the game itself: `node
 * src/streamer/launch/strips/shoot.mjs <address> card` takes it again, and `card` in launch/strips/alp.ts says from where. */
export { picture }

/** And with its name, which goes by itself once `gone` is true: it lies over the living one for as long as one needs to read it. */
export function Alp({ gone = false }: { gone?: boolean }) {
  return <div className="tc-alp" data-gone={gone || undefined}>
    <img src={picture} alt="" draggable={false}/>
    <Name/>
  </div>
}
