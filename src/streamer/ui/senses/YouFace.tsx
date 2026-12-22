// The player's face as viewers see it: the cartoon that follows their webcam, or the VTuber they picked.
import { XqcFace } from '../../senses/avatar/XqcFace'
import type { XqcFaceProps } from '../../senses/avatar/XqcFace'
import { Vtuber } from '../../senses/vtuber/Vtuber'
import { useYou } from './you'

export function YouFace(props: XqcFaceProps) {
  const { see, vtuber } = useYou()
  return see === 'webcam' ? <XqcFace {...props} /> : <Vtuber who={vtuber} {...props} />
}
