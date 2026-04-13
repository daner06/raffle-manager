import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const apiBase = env.VITE_API_URL ?? 'http://localhost:8000/api';
  const uploadProxyTarget = apiBase.replace(/\/api\/?$/, '');

  return {
    plugins: [react()],
    server: {
      // Fallback: any request to `/uploads` on the dev server is forwarded to the API.
      proxy: {
        '/uploads': {
          target: uploadProxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
