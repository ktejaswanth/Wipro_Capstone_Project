import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5173,
      // The browser only talks to Vite, which forwards API calls to the gateway.
      proxy: { '/api': env.GATEWAY_URL || 'http://localhost:8090' },
    },
    build: {
      rollupOptions: {
        output: { manualChunks: { charts: ['recharts'], react: ['react', 'react-dom', 'react-router-dom'] } },
      },
    },
  };
});
