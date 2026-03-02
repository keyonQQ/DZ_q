import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

const frontendPort = Number(process.env.FRONTEND_PORT || 5173);
const apiProxyTarget = process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000';

export default defineConfig({
  plugins: [vue()],
  server: {
    port: frontendPort,
    proxy: {
      '/api': {
        target: apiProxyTarget,
        changeOrigin: true
      }
    }
  }
});
