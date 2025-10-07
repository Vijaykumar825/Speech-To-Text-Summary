import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // This is the fix: We are setting the build target to a modern
  // JavaScript version that supports 'import.meta.env'.
  build: {
    target: 'esnext'
  },
  esbuild: {
    target: 'esnext'
  }
})
