// Screenshots of the mail unit's screens and part pages, for looking at them: the inbox, the call layer, the shop,
// the summary and the endings. Each shot also fails loudly on a page error.
//
//   npx vite --port 5444 &
//   node scripts/shoot-mail.mjs http://localhost:5444/ <out dir> [name ...]
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://localhost:5444/'
const out = process.argv[3] ?? '.'
const only = process.argv.slice(4)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const errors = []

/** name -> [query, what to do before the shot] */
const SHOTS = {
  'inbox-invite': ['only=ui-windows-inbox&open=invite-trq212'],
  'inbox-sponsor': ['only=ui-windows-inbox&open=throne-seat&typed=14'],
  'inbox-scam': ['only=ui-windows-inbox&open=scam-billion-tokens'],
  'call-on': ['only=ui-windows-call&stage=call'],
  'call-buzz': ['only=ui-windows-call&stage=buzz'],
  'call-read': ['only=ui-windows-call&stage=read'],
  'call-invite': ['only=ui-windows-call&stage=invite'],
  'call-small': ['only=ui-windows-call&stage=call&frame=0,0,4,5'],
  'call-wide': ['only=ui-windows-call&stage=call&frame=0,0,8,8'],
  'summary': ['only=ui-screens&show=summary'],
  'summary-dead': ['only=ui-screens&show=dead'],
  'end-early': ['only=ui-screens&show=early'],
  'end-ontime': ['only=ui-screens&show=onTime'],
  'end-late': ['only=ui-screens&show=late'],
  'end-late-37': ['only=ui-screens&show=late&day=37'],
  'end-late-120': ['only=ui-screens&show=late&day=120'],
  'shop': ['only=ui-bench-sections-shop'],
  'shop-poor': ['only=ui-bench-sections-shop&money=4000&fans=30000'],
  'shop-bought': ['only=ui-bench-sections-shop&money=60000', async (p) => {
    await p.click('[data-buy="caching"]')
    await p.click('[data-buy="workers8"]')
    await p.waitForTimeout(200)
  }],
}

for (const [name, [query, before]] of Object.entries(SHOTS)) {
  if (only.length > 0 && !only.includes(name)) continue
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.on('pageerror', (e) => errors.push(`${name}: ${e}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`))
  await page.goto(`${base}?game=streamer&${query}`)
  await page.waitForTimeout(900)
  await page.evaluate(() => document.fonts.ready)
  if (before) await before(page)
  await page.screenshot({ path: `${out}/${name}.png` })
  await page.close()
}
await browser.close()
if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log('ok')
