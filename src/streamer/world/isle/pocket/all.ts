import type { GiftKind } from '../../types'
import { balloon } from './balloon'
import { brick } from './brick'
import { duck } from './duck'
import { firework } from './firework'
import type { Kind } from './kind'
import { pen } from './pen'
import { spring } from './spring'

export const KINDS: Readonly<Record<GiftKind, Kind>> = { spring, firework, balloon, pen, duck, brick }
