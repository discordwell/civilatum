// React's view of a voice sense: the latest reading, status and calibration, re-rendered as they change.
import { useSyncExternalStore } from 'react'
import type { Calibration, VoiceReading, VoiceSense, VoiceStatus } from './types'

// The sense's getters return a new object only when the value changes, as useSyncExternalStore needs.
const useFollow = <T>(sense: VoiceSense, get: () => T): T => useSyncExternalStore(sense.subscribe, get, get)

export const useVoiceReading = (sense: VoiceSense): VoiceReading | null => useFollow(sense, sense.reading)
export const useVoiceStatus = (sense: VoiceSense): VoiceStatus => useFollow(sense, sense.status)
export const useCalibration = (sense: VoiceSense): Calibration => useFollow(sense, sense.calibration)
