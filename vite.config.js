import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        // React and the router change rarely: a separate vendor chunk keeps the
        // app chunk under the 500 kB warning and stays cached across releases.
        codeSplitting: {
          groups: [{ name: 'vendor-react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|cookie|set-cookie-parser)[\\/]/ }],
        },
      },
    },
  },
  test: {
    // V0.1 tests cover pure logic only (no DOM).
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
