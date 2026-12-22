// Your boss on the phone, over the day, which stands still in the dark behind it: her picture and her name, ringing in
// your hand; you pick up; she says it, big, beside the phone; she hangs up.
// (user, 2026-12-22) "If you're on a rapidly decreasing trajectory, I even think it would be fine to have a call from
// your manager or from somebody where they're like, 'Hey what's going on?'"
import { BOSS } from '../../../content/boss'
import { Kbd, cx } from '../../kit'
import { YOU } from '../../world/Avatar'
import type { CallProps } from '../look'
import { useSmoothCall } from './useSmoothCall'
import { visemeOf } from './acting'
import { Caption } from './Caption'
import { HarrietVideo } from './Harriet'
import './HrCall.css'
import './PhoneCall.css'

export function PhoneCall({ script, onEnd }: CallProps) {
  const c = useSmoothCall(script, onEnd)
  const ringing = c.stage === 'ringing'
  // What she wants is the last thing she says before she goes: she leans on that one.
  const pressing = c.stage === 'lines' && c.index === script.lines.length - 1
  return (
    <div className={cx('op', ringing ? 'op-ringing' : 'op-talking', !c.ready && 'oc-keys-wait')} onClick={c.next} role="dialog" aria-label={`Phone call from ${BOSS.name}`}>
      <div className="op-hand">
        <PalmBehind />
        <div className="op-phone">
          <div className="op-screen">
            <HarrietVideo viseme={visemeOf(c.line.text, c.said, c.talking)} mood={pressing ? 'pressing' : 'level'} moving={!ringing} />
            <i className="op-shade" />
            <p className="op-name">
              <b>{BOSS.name}</b>
              <span>{ringing ? 'calling you' : BOSS.title}</span>
            </p>
            {ringing ? (
              <button type="button" className="op-answer" onMouseDown={(e) => e.preventDefault()} onClick={(e) => (e.stopPropagation(), c.next())}>
                <i>
                  <Handset />
                </i>
                <span>
                  Pick up <Kbd k=" " />
                </span>
              </button>
            ) : null}
          </div>
        </div>
        <FingersInFront />
      </div>
      {!ringing && <Caption who={BOSS.name.split(' ')[0]!} title="" text={c.line.text} said={c.said} go={c.talking ? 'talking' : 'waiting'} />}
    </div>
  )
}

function Handset() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M5.6 2.2 7.9 5c.4.5.4 1.2 0 1.7L6.7 8.1a10.4 10.4 0 0 0 5.2 5.2l1.4-1.2c.5-.4 1.2-.4 1.7 0l2.8 2.3c.5.4.6 1.2.1 1.7l-1.2 1.3c-.8.9-2.1 1.2-3.2.8A16.3 16.3 0 0 1 2.8 7.4c-.4-1.1-.1-2.4.8-3.2L4 3.9z" />
    </svg>
  )
}

// Your hand round the phone, in the bathrobe's sleeve. Drawn in the phone's own box, 380 x 690, in two layers.
function PalmBehind() {
  return (
    <svg className="op-palm" viewBox="0 0 380 690" overflow="visible" aria-hidden="true">
      <path d="M70 700 C24 672 -28 640 -30 560 C-30 530 -26 506 -18 486 L200 470 L240 700 Z" fill={YOU.skin} />
      <path d="M200 470 H360 C404 480 412 570 380 630 L340 720 H220 Z" fill={YOU.skinDark} />
      <path d="M52 700 L22 990 H400 L372 690 C300 664 130 664 52 700 Z" fill={YOU.robe} />
      <path d="M40 688 C120 648 306 648 384 684 L392 742 C300 708 126 710 32 746 Z" fill={YOU.robeLight} />
    </svg>
  )
}
function FingersInFront() {
  return (
    <svg className="op-fingers" viewBox="0 0 380 690" overflow="visible" aria-hidden="true">
      {/* the thumb on one side, the fingers' ends round the other */}
      <path d="M0 616 C-28 590 -34 532 -20 488 C-9 452 2 424 14 402 C27 384 50 394 44 418 C36 448 30 478 25 512 C21 552 13 590 0 616 Z" fill={YOU.skin} />
      <path d="M19 407 C27 399 38 404 36 416" stroke={YOU.skinDark} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M-6 520 C-2 502 4 486 10 474" stroke={YOU.skinDark} strokeWidth="4" fill="none" strokeLinecap="round" />
      {[402, 450, 498, 546].map((y, i) => (
        <g key={y}>
          <rect x={352 - (i === 3 ? -6 : 0)} y={y} width="48" height="40" rx="20" fill={YOU.skin} />
          <path d={`M${366 - (i === 3 ? -6 : 0)} ${y + 30} q12 6 24 0`} stroke={YOU.skinDark} strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  )
}
