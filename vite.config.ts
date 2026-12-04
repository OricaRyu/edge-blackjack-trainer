import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' keeps the build portable (Netlify, GitHub Pages, any static host).
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173, host: true },
});
