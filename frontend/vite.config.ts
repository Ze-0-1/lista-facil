import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import istanbul from 'vite-plugin-istanbul'

const apiTarget = process.env.API_TARGET || 'http://127.0.0.1:8000'
const djangoProxy = { target: apiTarget, changeOrigin: false }

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    tailwindcss(),
    mode === 'coverage' && istanbul({ include: 'src/**/*', requireEnv: false }),
  ],
  server: {
    cors: false,
    headers: {
      'Cross-Origin-Resource-Policy': 'same-origin',
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data:",
        "connect-src 'self' ws://127.0.0.1:* ws://localhost:*",
        "object-src 'none'",
        "base-uri 'none'",
        "frame-ancestors 'none'",
      ].join('; '),
    },
    proxy: {
      '/api': djangoProxy,
      '/health': djangoProxy,
    },
  },
}))
