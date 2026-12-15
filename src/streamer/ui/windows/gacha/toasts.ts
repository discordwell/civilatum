// The private toasts Gacha Gamblor's system earns. Registered once when the window bodies load, not when the window
// mounts: auto-spin spending off stream matters most while the machine's window is minimised.
import { onEvents } from '../../store'
import { toast } from '../../toasts'
import { fmtMoney } from '../../format'

onEvents((ev) => {
  if (ev.type === 'gacha/unlocked') toast({ title: `${fmtMoney(ev.bet)} bets are open`, detail: 'Gacha Gamblor: [ and ] change the bet.', tone: 'good' })
  else if (ev.type === 'gacha/autoOffAir')
    toast({ title: 'Auto-spin is spending off stream', detail: 'Nobody sees the machine. Put it on air or switch Auto off.', tone: 'wait' })
})
