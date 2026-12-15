// The body of a window whose app is not built yet: what it is, honestly, and nothing that pretends to work.
import { kindOf } from '../../sim/systems/desk'
import { Icon } from '../icons'
import { iconOf, paneTitle } from '../panes'
import { useGame } from '../store'
import type { BodyProps } from './types'

export function Placeholder({ pane }: BodyProps) {
  const s = useGame()
  const { title } = paneTitle(pane, s)
  return (
    <div className="sm-placeholder" data-kind={kindOf(pane)}>
      <Icon name={iconOf(pane)} size={28} />
      <b>{title}</b>
      <span>Not built yet</span>
    </div>
  )
}
