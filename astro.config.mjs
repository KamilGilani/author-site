import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'server',
  adapter: process.env.NETLIFY ? netlify() : undefined,
  vite: { plugins: [tailwindcss()] },
});