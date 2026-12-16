// The private toasts Gacha Gamblor's system earns. Registered once when the window bodies load, not when the window
// mounts: a bet that opens matters while the machine's window is minimised too.
import { onEvents } from '../../store'
import { toast } from '../../toasts'
import { fmtMoney } from '../../format'

onEvents((ev) => {
  if (ev.type === 'gacha/unlocked') toast({ title: `${fmtMoney(ev.bet)} bets are open`, detail: 'Gacha Gamblor: [ and ] change the bet.', tone: 'good' })
})
