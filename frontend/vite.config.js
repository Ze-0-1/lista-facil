import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import istanbul from 'vite-plugin-istanbul';

export default defineConfig(({ mode }) => ({
  plugins: [react(), mode === 'coverage' && istanbul({ include: 'src/**/*', requireEnv: false })],
  server: { watch: { ignored: ['**/coverage/**', '**/.nyc_output/**', '**/cypress/screenshots/**'] } },
}));
