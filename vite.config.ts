/*
 * File: vite.config.ts
 * Author: Nipuna Lakruwan
 * Date: 2026-11-28
 * Action: Added (new file; previously none)
 * Description: Configures Vite 6 with React, Tailwind CSS v4, relative base path ("./") for
 *              zero-config GitHub Pages subpath hosting, manual UI chunking, and Vitest test settings.
 */
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // Relative base ensures assets resolve reliably on GitHub Pages project subpaths.
  // Author: Nipuna Lakruwan | Date: 2026-11-28
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          ui: ['lucide-react'],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
