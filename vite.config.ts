import { readFileSync } from 'node:fs'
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

// base './' so the build runs from any subpath, e.g. discordwell.com/civilatum/
export default defineConfig({
  base: './',
  plugins: [react(), faceTrackerWasm()],
  // A git worktree reaches node_modules through a symlink; the dev server must be allowed to serve files from there.
  server: { fs: { strict: false } },
})
