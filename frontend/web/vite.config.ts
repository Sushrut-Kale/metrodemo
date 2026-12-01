import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function getCommitSha(): string {
  const vercelSha = process.env.VERCEL_GIT_COMMIT_SHA?.trim();
  if (vercelSha) return vercelSha.slice(0, 7);
  try {
    return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch {
    return 'local-dev';
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  define: {
    __NIRBHAYA_COMMIT__: JSON.stringify(getCommitSha()),
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom', '@tanstack/react-query'],
          firebase: ['firebase/app', 'firebase/auth'],
          maps: ['leaflet', 'react-leaflet'],
          charts: ['recharts'],
          three: ['three'],
        },
      },
    },
  },
  server: {
    host: true,
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8082',
        changeOrigin: true,
      },
      '/prototype': {
        target: 'http://127.0.0.1:8082',
        changeOrigin: true,
      },
      '/prototype-assets': {
        target: 'http://127.0.0.1:8082',
        changeOrigin: true,
      },
      '/evidence': {
        target: 'http://127.0.0.1:8082',
        changeOrigin: true,
      },
      '/legacy': {
        target: 'http://127.0.0.1:8082',
        changeOrigin: true,
      },
    },
  },
});
