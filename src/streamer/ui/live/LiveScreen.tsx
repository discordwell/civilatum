// The live stream: the top bar over the desk. Everything a stream day shows is under these two.
import { Desk } from '../desk/Desk'
import { useGame } from '../store'
import { TopBar } from './TopBar'
import '../desk/desk.css'
import './live.css'

export function LiveScreen() {
  const s = useGame()
  return (
    <div className="sm-screen sm-live">
      <TopBar s={s} />
      <Desk />
    </div>
  )
}
