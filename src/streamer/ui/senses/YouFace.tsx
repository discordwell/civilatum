// The player's face as viewers see it: the cartoon that follows their webcam, or the VTuber they picked, with what he has
// bought for himself in this run.
import { XqcFace } from '../../senses/avatar/XqcFace'
import type { XqcFaceProps } from '../../senses/avatar/XqcFace'
import { Vtuber } from '../../senses/vtuber/Vtuber'
import { useGame } from '../store'
import { wears, wornNow } from '../stuff/worn'
import { useYou } from './you'

export function YouFace(props: XqcFaceProps) {
  const { see, vtuber } = useYou()
  const on = { wears: wears(useGame()), worn: wornNow }
  return see === 'webcam' ? <XqcFace {...on} {...props} /> : <Vtuber who={vtuber} {...on} {...props} />
}
