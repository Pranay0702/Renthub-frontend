import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

/**
 * Tells browsers which addresses the built app may load from or send to, so an injected script cannot run
 * or send data elsewhere. Left out in development, where Vite itself needs inline scripts.
 */
function contentSecurityPolicy(apiUrl) {
  const api = /^https?:/.test(apiUrl || '') ? new URL(apiUrl).origin : ''
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self'",
    "img-src 'self' data: blob: https:",
    `media-src 'self' blob: ${api}`,
    `connect-src 'self' blob: https://nominatim.openstreetmap.org ${api}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' https://rc-epay.esewa.com.np https://epay.esewa.com.np",
  ].map((rule) => rule.trim()).join('; ')
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: policy }, injectTo: 'head-prepend' },
    ],
  }
}

export default defineConfig(({ mode }) => {
  // BACKEND_URL can point the dev server at a backend that is not on port 8080.
  const env = loadEnv(mode, '.', '')
  const target = env.BACKEND_URL || 'http://localhost:8080'
  const proxy = {
    '/api': { target, changeOrigin: true },
    '/uploads': { target, changeOrigin: true },
  }

  return {
    plugins: [react(), contentSecurityPolicy(env.VITE_API_URL)],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 3000,
      proxy,
    },
    preview: { proxy },
    test: { environment: 'jsdom', setupFiles: './src/tests/setup.js', restoreMocks: true, testTimeout: 15000 },
  }
})
