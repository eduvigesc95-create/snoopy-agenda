import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Inline all small Snoopy PNG sprites as instant data URIs for zero flicker on mobile & offline PWAs
    assetsInlineLimit: 100000,
  },
});
