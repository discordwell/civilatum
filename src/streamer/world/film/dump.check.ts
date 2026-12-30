import { trackAt } from '../places/rally/line'
import { GRID } from '../places/rally/marks'
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
const w = buildNow(MAPS.island!)
console.log(JSON.stringify(trackAt(GRID[4]![0] + 0.6, GRID[4]![1])), w.rails.filter((r) => r.keen).map((r) => `${r.id} ${r.keen}`).join(', '))
