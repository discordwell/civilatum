// Before a stream. Day 1: your stream window and your chat, and setting up in it. Day 2: the cutscene about the new model.
// Every later day goes straight on.
import { useEffect } from 'react'
import { NewModel } from '../cutscene/NewModel'
import { act, useGame } from '../store'
import { SetUp } from './SetUp'

const goLive = (): void => void act({ type: 'clock/goLive' })

export function Offline() {
  const { day } = useGame().clock
  useEffect(() => {
    if (day > 2) goLive()
  }, [day])
  if (day === 1) return <SetUp onReady={goLive} />
  return day === 2 ? <NewModel onDone={goLive} /> : null
}
