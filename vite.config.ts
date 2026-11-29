import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' so the build runs from any subpath, e.g. discordwell.com/civilatum/
export default defineConfig({
  base: './',
  plugins: [react()],
})
