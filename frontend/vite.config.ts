import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '');

  const plugins = [react(), tailwindcss()];

  // Add Sentry plugin in production builds if auth token is provided
  if (mode === 'production' && process.env.SENTRY_AUTH_TOKEN) {
    plugins.push(
      sentryVitePlugin({
        org: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        authToken: process.env.SENTRY_AUTH_TOKEN,
        sourcemaps: {
          assets: './dist/assets/**',
        },
        telemetry: false,
      }),
    );
  }

  return {
    plugins,
    define: {
      'import.meta.env.VITE_APP_VERSION': JSON.stringify(
        process.env.npm_package_version,
      ),
    },
    build: {
      sourcemap: true, // Required for Sentry source maps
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
