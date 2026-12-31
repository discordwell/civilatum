// The shop's name and its kettle, whose page it is, and what people say of it all together.
import { SHOP_TEXT } from '../../../content/screens'
import { FINISHED_TITLE } from '../../panes'
import { Kettle, Laurel } from './marks'

export function Head() {
  return (
    <header className="sh-head">
      <Kettle />
      <b className="shop">{SHOP_TEXT.name}</b>
      <b className="game">{FINISHED_TITLE}</b>
      <em>
        <Laurel />
        <span>{SHOP_TEXT.all}</span>
        <Laurel right />
      </em>
    </header>
  )
}
