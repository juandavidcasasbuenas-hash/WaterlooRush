import { defineConfig } from 'vite'
import { devLeaderboard } from './server/dev.js'
export default defineConfig({
  root:'game', base:'./',
  plugins:[devLeaderboard()],
  build:{outDir:'../dist', emptyOutDir:true, target:'es2022', chunkSizeWarningLimit:900}
})
