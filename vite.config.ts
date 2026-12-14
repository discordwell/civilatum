import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the build runs from any subpath, e.g. discordwell.com/civilatum/
export default defineConfig({
  base: './',
  plugins: [react()],
  // A git worktree reaches node_modules through a symlink; the dev server must be allowed to serve files from there.
  server: { fs: { strict: false } },
})
