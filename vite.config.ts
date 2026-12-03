import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 3D code (three, R3F, drei, GSAP) is only reached through React.lazy imports,
// so Rollup splits it out of the initial bundle automatically.
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1100 },
  test: { environment: 'jsdom' },
} as never);
