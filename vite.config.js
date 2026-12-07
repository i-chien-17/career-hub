import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    // V0.1 tests cover pure logic only (no DOM).
    environment: 'node',
    include: ['src/**/*.test.js'],
  },
})
