import { readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { brotliCompress } from 'node:zlib'
import { build, defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * (user, 2026-12-20) "I had originally wanted civilatum and Streamer Mode to be under a single brand, because they're
 * in the same repo and share a lot of DNA, but in retrospect I think each should be its own thing!"
 *
 * So the two games are two pages, and a build is one of them. Each game has its own page and its own static files:
 * Civilatum is index.html with public/civilatum/, released at discordwell.com/civilatum/; Streamer Mode is
 * streamer.html with public/streamer/, released at discordwell.com/streamer/. A build starts from its game's page
 * alone, so the other game's code is never in it, and nothing in a built page reads ?game=.
 * The last game one makes in Streamer Mode has a page too, for whoever comes by a link: Big Cheese is cheese.html with
 * public/cheese/, released at discordwell.com/streamer/cheese/. It is src/streamer/cheese/ round the same world. Since
 * 2027-01-01 that is the finished one, the alp, and the version before, the island, lies under it: island.html, in the
 * folder island/ of the same build, where `?island` leads (cheese.html says how).
 *   pnpm build:streamer    Streamer Mode
 *   pnpm build:cheese      Big Cheese
 *   pnpm build:civilatum   Civilatum
 *   pnpm build             Civilatum too: scripts/deploy.sh on main runs it
 * The dev server holds all: ?game=streamer and ?game=cheese serve those pages, and any other address Civilatum's.
 */
const PAGES = { civilatum: 'index.html', streamer: 'streamer.html', cheese: 'cheese.html', island: 'island.html' } as const
type Game = keyof typeof PAGES
/** The two of them that somebody comes to by a link, and waits for. */
const linked = (game: Game | null): boolean => game === 'cheese' || game === 'island'

function builtGame(): Game {
  const named = process.env.VITE_GAME ?? 'civilatum'
  if (Object.hasOwn(PAGES, named)) return named as Game
  throw new Error(`VITE_GAME=${named}: a build is one of ${Object.keys(PAGES).join(', ')}`)
}

const root = fileURLToPath(new URL('.', import.meta.url))

/**
 * The page a build takes is written out as index.html, so each game's address serves it as its index, and its script
 * is assets/index-*.js, which scripts/deploy.sh on main checks the live page for.
 */
function onePage(game: Game | null): Plugin {
  let outDir = 'dist'
  return {
    name: 'one-page',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = new URL(req.url ?? '/', 'http://dev')
        const asked = url.searchParams.get('game')
        if (/^\/(index\.html)?$/.test(url.pathname) && (asked === 'streamer' || asked === 'cheese'))
          req.url = `/${PAGES[asked === 'cheese' && url.searchParams.has('island') ? 'island' : asked]}${url.search}`
        next()
      })
    },
    writeBundle() {
      const page = game && PAGES[game]
      if (page && page !== 'index.html') renameSync(resolve(outDir, page), resolve(outDir, 'index.html'))
    },
  }
}

/**
 * Streamer Mode's camera sense runs MediaPipe's wasm from our own site, never from a CDN. This copies the two files
 * its module worker loads out of node_modules into Streamer Mode's build at streamer/face/, beside the face model in
 * public/streamer/streamer/face/, and serves them at the same path from the dev server.
 */
function faceTrackerWasm(game: Game | null): Plugin {
  const dir = fileURLToPath(new URL('./node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url))
  const files = ['vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm']
  return {
    name: 'streamer-face-wasm',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = files.find((f) => req.url?.split('?')[0].endsWith(`/streamer/face/${f}`))
        if (!file) return next()
        res.setHeader('Content-Type', file.endsWith('.wasm') ? 'application/wasm' : 'text/javascript')
        res.end(readFileSync(dir + file))
      })
    },
    generateBundle() {
      if (game !== 'streamer') return
      for (const f of files)
        this.emitFile({ type: 'asset', fileName: `streamer/face/${f}`, source: readFileSync(dir + f) })
    },
  }
}

/**
 * Whoever comes to Big Cheese's page by a link sees it before he hears it: nothing may sound until he has pressed something. So what the world sounds like comes after the
 * first picture there (cheese/ears.ts), and not with it, as it does in Streamer Mode.
 */
function earsLater(game: Game | null): Plugin {
  return {
    name: 'cheese-ears-later',
    enforce: 'pre',
    resolveId(source, importer) {
      if (linked(game) && source === './noise' && importer?.endsWith('/src/streamer/world/view.tsx')) return resolve(root, 'src/streamer/cheese/ears.ts')
    },
  }
}

/** What of him comes later (cheese/himLater.ts): what is asked for, and by whom. */
const HIM: readonly (readonly [what: RegExp, whom: RegExp])[] = [
  [/\/isle\/pocket(\/draw)?$/, /\/streamer\/world\/(ride\/engine|land\/stage|hero\/wheel)\.ts$/],
  [/\/hats(\/(sunday|lost))?$/, /\/streamer\/world\/hero\/(hats|gear)\.ts$/],
  [/\/roll\/glitches$/, /\/streamer\/world\/hero\/(wheel|odd)\.ts$/],
  [/^\.\/car$/, /\/streamer\/world\/(hero\/index|ride\/(engine|fall|state))\.ts$/],
]

/**
 * And he does not wait for the places he cannot see yet, which are more than half of the game: the island's map there has only their ground (world/places/first.ts), and
 * cheese/island.ts fetches the rest. Nor for the rules of the game and for what of him one does not see yet, which nobody needs in the first seconds (cheese/bigLater.ts, cheese/himLater.ts). No module of the game does anything by merely being there, so what only those places take from a common index.ts comes with them too.
 */
function placesLater(game: Game | null): Plugin {
  return {
    name: 'cheese-places-later',
    enforce: 'pre',
    resolveId(source, importer) {
      if (game === 'cheese' && source === './places' && importer?.endsWith('/src/streamer/world/alp/map.ts')) return resolve(root, 'src/streamer/cheese/alp/places.ts')
      if (game === 'island' && source === '../places' && /\/src\/streamer\/world\/land\/(island|nature)\.ts$/.test(importer ?? '')) return resolve(root, 'src/streamer/world/places/first.ts')
      if (linked(game) && HIM.some(([what, whom]) => what.test(source) && whom.test(importer ?? ''))) return resolve(root, 'src/streamer/cheese/himLater.ts')
      // For everybody on the page but the one that fetches it: whoever took it at once brought half of the game into the first picture.
      if (game === 'island' && source === './big' && /\/src\/streamer\/cheese\/(?!bigLater)\w+\.tsx?$/.test(importer ?? '')) return resolve(root, 'src/streamer/cheese/bigLater.ts')
    },
    transform: (_, id) => (linked(game) && /\/src\/streamer\/.*\.tsx?(\?ground)?$/.test(id) && !/\/cheese\/(isle\.)?main\.tsx$/.test(id) ? { moduleSideEffects: false } : null),
  }
}

/** What a place of the alp sets down on its ground, or has somebody else draw there, by the names of types.ts `Place`. */
const SETS = new Set(['build', 'more', 'crown', 'grove', 'runs', 'now', 'Over', 'covers', 'takes', 'hear', 'leads'])
/**
 * The alp's places for its first picture: of each there is its ground, what the ground is made of, its ways and what grows there, for nobody sees more of them from the cellar; and the cellar and the yard are whole
 * (cheese/alp/places.ts). Nobody who builds a place has to know of this: `build` and its like are taken out of a second copy of its index.ts, `?ground`, and with them goes whatever only they need.
 */
function groundOnly(game: Game | null): Plugin {
  const places = resolve(root, 'src/streamer/world/alp/places')
  return {
    name: 'cheese-ground-only',
    enforce: 'pre',
    async resolveId(source, importer) {
      if (game !== 'cheese' || !importer) return
      if (source === '../../world/alp/places' && importer.endsWith('/cheese/alp/places.ts')) return `${places}/index.ts?ground`
      if (!importer.endsWith('?ground')) return
      const it = await this.resolve(source, importer.slice(0, -'?ground'.length), { skipSelf: true })
      return it && importer.startsWith(`${places}/index.ts`) && it.id.startsWith(places) && it.id.endsWith('/index.ts') && !it.id.endsWith('/yard/index.ts') ? `${it.id}?ground` : it
    },
  }
}
function groundOf(): Plugin {
  interface Node { type: string; start: number; end: number; [more: string]: unknown }
  return {
    name: 'cheese-ground-of',
    // After esbuild, for this reads JavaScript.
    transform(code, id) {
      if (!id.endsWith('?ground')) return null
      const cuts: [number, number][] = []
      const look = (n: unknown): void => {
        if (Array.isArray(n)) return n.forEach(look)
        if (!n || typeof n !== 'object') return
        const node = n as Node
        if (node.type === 'ObjectExpression') {
          const all = node.properties as (Node & { key?: { name?: string } })[], out = all.filter((p) => p.type === 'Property' && SETS.has(p.key?.name ?? ''))
          // Only a place has `build`.
          if (out.some((p) => p.key!.name === 'build')) return void cuts.push(...all.flatMap((p, i): [number, number][] => (out.includes(p) ? [[p.start, all[i + 1]?.start ?? p.end]] : [])))
        }
        for (const v of Object.values(node)) look(v)
      }
      look(this.parse(code))
      if (!cuts.length) this.error(`${id}: there is no place in it.`)
      return { code: cuts.sort((a, b) => b[0] - a[0]).reduce((c, [from, to]) => c.slice(0, from) + c.slice(to), code), map: null }
    },
  }
}

/** What the shaders say to whoever reads them stays at home. It runs after esbuild, which has taken the other comments out: then a grave accent begins a text and nothing else. */
function bareShaders(game: Game | null): Plugin {
  const bare = (glsl: string): string => glsl.replace(/\/\/(?:\\.|[^\n`\\])*/g, '').replace(/[ \t]*\n\s*/g, '\n')
  return {
    name: 'cheese-bare-shaders',
    transform: (code, id) => (linked(game) && /\/src\/streamer\/world\/draw\/.+\.ts$/.test(id) ? { code: code.replace(/`(?:\\.|[^`\\])*`/g, (text) => (/\b(vec[234]|float|uniform)\b/.test(text) ? bare(text) : text)), map: null } : null),
  }
}

/**
 * Beside each file of Big Cheese's page lies the same one packed as small as it gets (.br), for a server that hands those out as they are (Caddy: `file_server { precompressed br }`). One that packs while
 * somebody waits does it in haste: 513 kB of the first script were sent, and these are 413 (2026-12-31). It costs the build a few seconds. A server that knows nothing of them goes on as ever.
 */
function packed(game: Game | null): Plugin {
  let outDir = 'dist'
  return {
    name: 'cheese-packed',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    async closeBundle() {
      if (!linked(game)) return
      const files = readdirSync(outDir, { recursive: true, encoding: 'utf8' }).filter((f) => /\.(html|js|css|svg)$/.test(f)).map((f) => resolve(outDir, f)).filter((f) => statSync(f).size > 1000)
      await Promise.all(files.map(async (f) => writeFileSync(`${f}.br`, await promisify(brotliCompress)(readFileSync(f)))))
    },
  }
}

/** The island comes along with Big Cheese's own page, in a folder of its own. VITE_ALONE=1 leaves it out, for whoever only looks at the other one. */
function withIsland(game: Game | null): Plugin {
  let outDir = 'dist'
  return {
    name: 'cheese-with-island',
    configResolved(config) { outDir = resolve(config.root, config.build.outDir) },
    async closeBundle() {
      if (game !== 'cheese' || process.env.VITE_ALONE) return
      process.env.VITE_GAME = 'island'
      try { await build({ configFile: fileURLToPath(import.meta.url), build: { outDir: resolve(outDir, 'island'), emptyOutDir: true } }) } finally { process.env.VITE_GAME = 'cheese' }
    },
  }
}

export default defineConfig(({ command }) => {
  const game = command === 'build' ? builtGame() : null // the dev server holds all
  return {
    // base './' so the build runs from any subpath, e.g. discordwell.com/streamer/
    base: './',
    // public/<game>/ is copied whole to the root of that game's build. The dev server serves Streamer Mode's: only
    // its camera fetches a file of them while playing (Civilatum's og.png is read by link previews alone).
    publicDir: game !== 'island' && `public/${game ?? 'streamer'}`,
    ...(game && { build: { rollupOptions: { input: { index: resolve(root, PAGES[game]) } } } }),
    plugins: [react(), onePage(game), faceTrackerWasm(game), earsLater(game), placesLater(game), groundOnly(game), groundOf(), bareShaders(game), withIsland(game), packed(game)],
    // A git worktree reaches node_modules through a symlink; the dev server must be allowed to serve files from there.
    server: { fs: { strict: false } },
  }
})
