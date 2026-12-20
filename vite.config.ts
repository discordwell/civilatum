import { readFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Streamer Mode's camera sense runs MediaPipe's wasm from our own site, never from a CDN. This copies the two files
 * its module worker loads out of node_modules into the build at streamer/face/, beside the face model in
 * public/streamer/face/, and serves them at the same path from the dev server.
 */
function faceTrackerWasm(): Plugin {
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
      for (const f of files)
        this.emitFile({ type: 'asset', fileName: `streamer/face/${f}`, source: readFileSync(dir + f) })
    },
  }
}

/**
 * A build of one game (VITE_GAME, see src/front/pick.ts ONLY_GAME) gets that game's own page: its title, its
 * description and its link preview, with nothing of the shared front screen. (user, 2026-12-20) "each should be its
 * own thing". Streamer Mode has no preview image of its own yet, so its page names none and Civilatum's is left out.
 */
const PAGES: Record<string, { title: string; about: string; url: string; image: boolean }> = {
  streamer: {
    title: 'Streamer Mode',
    about:
      'You are xQc, vibe coding a Roblox game live on stream. Keep chat entertained, because chat pays for the agents. Publish VIBESLOP.',
    url: 'https://discordwell.com/streamer/',
    image: false,
  },
  civilatum: {
    title: 'Civilatum',
    about:
      'You are a government CIO whose bureau is being hacked while your agents build a strategy game. One more turn. One more breach.',
    url: 'https://discordwell.com/civilatum/',
    image: true,
  },
}

function gamePage(): Plugin {
  const page = PAGES[process.env.VITE_GAME ?? '']
  let outDir = 'dist'
  return {
    name: 'one-game-page',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    transformIndexHtml(html) {
      if (!page) return html
      let out = html
        .replaceAll('Legends of Vibe Coding', page.title)
        .replace(/(<meta name="description" content=")[^"]*"/, `$1${page.about}"`)
        .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${page.about}"`)
        .replace(/(<meta property="og:url" content=")[^"]*"/, `$1${page.url}"`)
      if (!page.image) out = out.replace(/\s*<meta property="og:image[^>]*>/g, '').replace('summary_large_image', 'summary')
      return out
    },
    closeBundle() {
      if (page && !page.image) rmSync(resolve(outDir, 'og.png'), { force: true }) // public/ is copied whole
    },
  }
}

// base './' so the build runs from any subpath, e.g. discordwell.com/civilatum/
export default defineConfig({
  base: './',
  plugins: [react(), faceTrackerWasm(), gamePage()],
  // A git worktree reaches node_modules through a symlink; the dev server must be allowed to serve files from there.
  server: { fs: { strict: false } },
})
