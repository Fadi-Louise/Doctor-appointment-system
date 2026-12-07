import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React app is served under /app/. In development, API calls go to the Express backend.
export default defineConfig({
  base: '/app/',
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
});
