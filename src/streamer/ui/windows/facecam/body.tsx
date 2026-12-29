// Your face with the stream, or a half of it, to itself: just chatting, in the room behind the cartoon. Over anything
// else on the stream it is cut out (FaceOut.tsx).
import { YouFace } from '../../senses/YouFace'
import { useGame } from '../../store'
import { BehindFace, OnFace } from '../../stuff/OnFace'
import { FaceTop, Mood } from './FaceOut'
import { faceNow } from './you'
import './facecam.css'

export default function FacecamBody() {
  const s = useGame()
  const now = faceNow(s)
  return (
    <div className="sm-facecam" data-expr={s.senses.expr}>
      <YouFace className="sm-face" pose={now.pose} mood={now.mood} voice={now.voice} label={now.label} />
      <BehindFace s={s} />
      <FaceTop s={s} now={now} />
      <OnFace s={s} tag={!s.lights.on} />
      <Mood s={s} />
    </div>
  )
}
