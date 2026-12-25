import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  // the folder of the site: `/` on its own domain, `/<repository>/` on GitHub Pages
  base: process.env.BASE_PATH ?? '/',
  plugins: [react()],
});
