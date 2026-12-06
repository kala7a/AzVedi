import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Where the site lives, so built asset URLs point there. GitHub Pages
  // serves it under the repo name (https://kala7a.github.io/AzVedi/), and
  // azvedi.bg at the root; the azvedi.bg deploy builds with BASE_PATH=/.
  base: process.env.BASE_PATH ?? '/AzVedi/',
  plugins: [react(), tailwindcss()],
})
