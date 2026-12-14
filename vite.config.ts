import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    server: {
      // HMR WebSocket is not supported in AI Studio Cloud Run iframe preview environment.
      // Explicitly disabling hmr prevents "WebSocket closed without opened. /@vite/client:236:30" error.
      hmr: false,
      watch: {
        ignored: ['**/android/**', '**/dist/**'],
      },
    },
  };
});
