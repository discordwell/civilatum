// The words, as live captions: the whole line has its place from the start, so nothing moves while it is said.
import { Kbd, cx } from '../../kit'

interface CaptionProps {
  who: string
  title: string
  text: string
  said: string
  /** What Space does now: finish the line (talking) or go to the next (waiting). None while there is something to pick. */
  go?: 'talking' | 'waiting' | null
}

export function Caption({ who, title, text, said, go = null }: CaptionProps) {
  return (
    <div className="oc-caption">
      <p className="oc-who">
        <b>{who}</b>
        {title && <span>{title}</span>}
      </p>
      <p className="oc-words" aria-label={text}>
        <span aria-hidden="true">{said}</span>
        <span className="oc-unsaid" aria-hidden="true">
          {[...text].slice([...said].length).join('')}
        </span>
      </p>
      {go && (
        <span className={cx('oc-go', go === 'waiting' && 'oc-on')}>
          <Kbd k=" " size="lg" />
        </span>
      )}
    </div>
  )
}
