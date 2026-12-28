// The cutscene that opens day 2, alone: `?game=streamer&only=newmodel`, with `&who=chum` as that VTuber or `&who=webcam`. Go live
// plays it again from the start.
import { useEffect, useState } from 'react'
import { installAudio } from '../ui/audio/engine'
import { NewModel } from '../ui/cutscene/NewModel'
import { Board, Root } from '../ui/Root'
import { setYou } from '../ui/senses/you'

const who = new URLSearchParams(location.search).get('who')
if (who) setYou(who === 'webcam' ? { see: 'webcam' } : { see: 'vtuber', vtuber: who })

export default function NewModelPart() {
  const [take, setTake] = useState(0)
  useEffect(() => installAudio(), [])
  return (
    <Root>
      <Board>
        <NewModel key={take} onDone={() => setTake(take + 1)} />
      </Board>
    </Root>
  )
}
