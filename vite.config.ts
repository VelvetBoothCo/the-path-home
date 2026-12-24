import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

// './' keeps every address relative, so it works at yourname.github.io/any-repository-name/
export default defineConfig({
  base: './',
  plugins: [VitePWA({
    registerType: 'autoUpdate',
    injectRegister: 'script-defer',
    // skipWaiting and clientsClaim: a new version takes over at once instead of waiting for every tab to close
    workbox: { skipWaiting: true, clientsClaim: true, globPatterns: ['**/*.{js,css,html,woff2,png,txt}'] },
    manifest: {
      name: 'The path home', short_name: 'Path home', description: 'Small steps add up on the way home.',
      start_url: './', scope: './', display: 'standalone', background_color: '#8fcf6a', theme_color: '#2b2230',
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
  })],
});
