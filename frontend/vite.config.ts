import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { sentryVitePlugin } from '@sentry/vite-plugin';
import { defineConfig, loadEnv } from 'vite';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, process.cwd(), '');

  const plugins = [react(), tailwindcss()];

  // Add bundle analyzer in build mode
  if (mode !== 'development') {
    plugins.push(
      visualizer({
        filename: './dist/stats.html',
        open: false,
        gzipSize: true,
        brotliSize: true,
      }),
    );
  }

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
      target: 'es2020',
      sourcemap: true, // Required for Sentry source maps
      rollupOptions: {
        output: {
          // Manual chunking strategy
          manualChunks: {
            // Vendor chunks
            'react-vendor': ['react', 'react-dom', 'react-router-dom'],
            'query-vendor': ['@tanstack/react-query'],
            'ui-vendor': ['lucide-react'],

            // Heavy dependencies in separate chunks
            markdown: ['react-markdown', 'remark-gfm', 'rehype-sanitize'],
          },

          // Optimize chunk file names
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
        },
      },

      // Minification settings
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: mode === 'production', // Remove console.log in production only
          drop_debugger: true,
        },
      },

      // Chunk size warnings
      chunkSizeWarningLimit: 500, // Warn if chunk >500KB
    },

    // Optimize dependencies
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-router-dom'],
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
