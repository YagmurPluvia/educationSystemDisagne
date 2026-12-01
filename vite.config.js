import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import resultsPlugin from './server/viteResultsPlugin.js'

export default defineConfig({
  plugins: [react(), tailwindcss(), resultsPlugin()],
  server: {
    watch: { ignored: ['**/data/**'] },
  },
})