// Draws Streamer Mode's link preview, public/streamer/og.png, 1200x630, from the game's own look: the studio's petrol,
// the red broadcast frame with its LIVE pill, the cartoon facecam face (drawn by the game's own XqcFace), a prompt with
// its spell chip, chat with a rainbow name, and the name in the game's type, Archivo. No logo, no photograph, and no
// likeness of anyone but the game's own cartoon. Run it again after the face or the look changes:
//
//   node node_modules/tsx/dist/cli.mjs scripts/og-streamer.tsx [out.png]
//
// The name must read in a preview as small as 300 pixels wide, so it is the biggest thing on the card.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { renderToStaticMarkup } from 'react-dom/server'
import { XqcFace } from '../src/streamer/senses/avatar/XqcFace'

const out = process.argv[2] ?? fileURLToPath(new URL('../public/streamer/og.png', import.meta.url))
const W = 1200
const H = 630

/** A font file of the game's, as a data URL for @font-face. */
const font = (pkg: string, file: string): string => {
  const path = fileURLToPath(new URL(`../node_modules/@fontsource-variable/${pkg}/files/${file}`, import.meta.url))
  return `url(data:font/woff2;base64,${readFileSync(path).toString('base64')}) format('woff2-variations')`
}
const ARCHIVO = font('archivo', 'archivo-latin-standard-normal.woff2')
const MARTIAN = font('martian-mono', 'martian-mono-latin-standard-normal.woff2')

const face = renderToStaticMarkup(<XqcFace mood="happy" voice={{ talk: 0.8 }} at={0.6} label="" />)

// Chat as the game draws it: handles in colour, a rainbow name, short lines. Every handle here is made up.
const CHAT: readonly [string, string, string][] = [
  ['#ff8f3f', 'happymage', 'MAXWIN'],
  ['#8fc8ff', 'subagent_steve', 'is it done?'],
  ['rainbow', 'quietwaffle', 'ship it'],
  ['#4fe0a4', 'juicebox_jim', '@claudeus one more'],
]
const chat = CHAT.map(([color, who, line]) => {
  const name = color === 'rainbow' ? `class="who rainbow"` : `class="who" style="color:${color}"`
  return `<p><span ${name}>${who}</span>: ${line}</p>`
}).join('')

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Archivo Variable'; font-weight: 100 900; font-stretch: 62% 125%; src: ${ARCHIVO}; }
@font-face { font-family: 'Martian Mono Variable'; font-weight: 100 800; font-stretch: 75% 112.5%; src: ${MARTIAN}; }
* { box-sizing: border-box; margin: 0; }
body { width: ${W}px; height: ${H}px; overflow: hidden; font-family: 'Archivo Variable', sans-serif; color: #e9eff0;
  background: radial-gradient(120% 120% at 30% 20%, #0b2a30 0%, #041014 60%, #02080a 100%); }
.card { position: relative; display: flex; gap: 44px; width: 100%; height: 100%; padding: 44px; }
.frame { position: relative; flex: none; width: 556px; height: 542px; border: 4px solid #ff3d4a; border-radius: 18px;
  overflow: hidden; box-shadow: 0 0 0 1px rgba(255,61,74,.35), 0 0 60px -10px rgba(255,61,74,.55); }
.frame svg { position: absolute; inset: 0; }
.live { position: absolute; top: 18px; left: 18px; display: flex; align-items: center; gap: 10px; height: 42px;
  padding: 0 16px 0 14px; border-radius: 10px; background: #ff3d4a; color: #fff; font-weight: 800; font-stretch: 112%;
  font-size: 22px; letter-spacing: .04em; box-shadow: 0 8px 24px -8px rgba(255,61,74,.9); }
.live i { width: 11px; height: 11px; border-radius: 50%; background: #fff;
  box-shadow: 0 0 0 4px rgba(255,255,255,.25); }
.prompt { position: absolute; left: 18px; right: 18px; bottom: 18px; display: flex; align-items: center; gap: 14px;
  padding: 14px 16px; border-radius: 12px; background: rgba(13,22,26,.9); border: 1px solid rgba(214,236,240,.15);
  font-family: 'Martian Mono Variable', monospace; font-size: 19px; color: #e9eff0; }
.chip { flex: none; padding: 5px 10px; border-radius: 6px; background: #ffd15c; color: #14201f;
  font-family: 'Archivo Variable', sans-serif; font-weight: 800; font-size: 17px; letter-spacing: .04em; }
.side { display: flex; flex-direction: column; min-width: 0; padding-top: 6px; }
h1 { font-size: 128px; line-height: .9; font-weight: 850; font-stretch: 80%; letter-spacing: -.01em; }
h1 span { display: block; }
h1 .mode { color: #ff3d4a; }
.what { margin-top: 26px; font-size: 30px; line-height: 1.25; font-weight: 600; color: #a2b4b9; }
.what b { color: #e9eff0; font-weight: 700; }
.chat { margin-top: auto; display: flex; flex-direction: column; gap: 10px; padding: 18px 20px; border-radius: 14px;
  background: rgba(13,22,26,.86); border: 1px solid rgba(214,236,240,.08); font-size: 22px; font-weight: 600; }
.chat p { white-space: nowrap; overflow: hidden; }
.chat .who { font-weight: 750; }
.chat .rainbow { background: linear-gradient(90deg, #ff5f6d, #ffb347, #fff275, #6ff7a8, #6fd3ff, #a98bff, #ff7ad9);
  -webkit-background-clip: text; background-clip: text; color: transparent; }
</style></head><body><div class="card">
  <div class="frame">${face}
    <div class="live"><i></i>LIVE</div>
    <div class="prompt"><span class="chip">COOK IT</span><span>make a trunk with a grid</span></div>
  </div>
  <div class="side">
    <h1><span>Streamer</span><span class="mode">Mode</span></h1>
    <p class="what">You are the streamer. <b>Vibe code a Roblox game live</b> and keep chat entertained.</p>
    <div class="chat">${chat}</div>
  </div>
</div></body></html>`

const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
try {
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 })
  await page.setContent(html)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: out, clip: { x: 0, y: 0, width: W, height: H } })
  console.log(`wrote ${out} (${W}x${H})`)
} finally {
  await browser.close()
}
