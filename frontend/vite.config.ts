import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react-router')) return 'router';
            if (id.includes('@tanstack')) return 'query';
            if (id.includes('react')) return 'react';
            return 'vendor';
          }
          if (id.includes('/src/pages/admin')) return 'admin';
          if (id.includes('/src/pages/manager')) return 'manager';
          if (id.includes('/src/pages/sales')) return 'sales';
          if (id.includes('/src/pages/user')) return 'user';
          if (id.includes('/src/data/data-portal')) return 'portal-data';
          if (id.includes('/src/components/portal-shell')) return 'portal-shell';
        },
      },
    },
  },
});
