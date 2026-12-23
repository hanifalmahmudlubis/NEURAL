import { defineConfig } from 'vite';

export default defineConfig({
  // Path relatif supaya hasil build bisa ditaruh di subfolder mana pun.
  base: './',
  build: { chunkSizeWarningLimit: 800 },
});
