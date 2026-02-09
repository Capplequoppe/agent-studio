import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '');

  return {
    plugins: [react(), tailwindcss()],
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(
        process.env.npm_package_version,
      ),
    },
    server: {
      port: 5173,
      proxy: {
        // Proxy API requests in development to avoid CORS
        '/api': {
          target: env.VITE_API_BASE_URL || 'http://localhost:3005',
          changeOrigin: true,
        },
      },
    },
  };
});
