import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development (npm run dev) the control server runs separately on :4545.
const server = 'http://127.0.0.1:4545';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': server, '/files': server, '/report': server },
  },
});
