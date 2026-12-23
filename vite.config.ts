import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: null, // Lo registra src/updates.ts
      includeAssets: ['favicon.ico', 'icons/*'],
      manifest: {
        name: 'Encaja',
        short_name: 'Encaja',
        description: 'Los muebles que os gustan, en un solo sitio.',
        lang: 'es',
        display: 'standalone',
        start_url: './',
        scope: './',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        share_target: {
          action: './',
          method: 'GET',
          params: { title: 'title', text: 'text', url: 'url' },
        },
        icons: [
          { src: 'icons/encaja-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/encaja-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/encaja-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png}', '**/*-latin-wght-normal*.woff2'],
        navigateFallbackDenylist: [/\/api\//],
      },
    }),
  ],
});
