// Where each meeting block sits on the morning brief's day calendar: overlapping meetings share the width.
import { DAY_START_MIN, WORK_END_MIN } from '../../sim/types'
import type { Meeting } from '../../sim/types'

export interface PlacedMeeting {
  meeting: Meeting
  col: number // which lane, from the left
  cols: number // lanes in its overlapping cluster
}

/** Lay meetings out in lanes: a meeting takes the first lane free at its start; a cluster shares its lane count. */
export function layoutMeetings(list: readonly Meeting[]): PlacedMeeting[] {
  const sorted = [...list].sort((a, b) => a.startMin - b.startMin || a.endMin - b.endMin)
  const out: PlacedMeeting[] = []
  let cluster: PlacedMeeting[] = []
  let laneEnds: number[] = []
  let clusterEnd = -Infinity
  const close = () => {
    for (const p of cluster) p.cols = laneEnds.length
    cluster = []
    laneEnds = []
    clusterEnd = -Infinity
  }
  for (const m of sorted) {
    const end = Math.max(m.endMin, m.startMin + 1)
    if (m.startMin >= clusterEnd) close()
    let col = laneEnds.findIndex((e) => e <= m.startMin)
    if (col === -1) {
      col = laneEnds.length
      laneEnds.push(end)
    } else laneEnds[col] = end
    const placed = { meeting: m, col, cols: 1 }
    cluster.push(placed)
    out.push(placed)
    clusterEnd = Math.max(clusterEnd, end)
  }
  close()
  return out
}

/** The hours the calendar shows: the work day, stretched to whole hours around any meeting outside it. */
export function calendarRange(list: readonly Meeting[]): { from: number; to: number } {
  let from = DAY_START_MIN
  let to = WORK_END_MIN
  for (const m of list) {
    from = Math.min(from, Math.floor(m.startMin / 60) * 60)
    to = Math.max(to, Math.ceil(Math.max(m.endMin, m.startMin + 30) / 60) * 60)
  }
  return { from, to }
}
