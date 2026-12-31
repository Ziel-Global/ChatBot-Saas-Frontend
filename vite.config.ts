import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// Single flat app — no workspaces, no apps/*, nothing for a host's monorepo detection to
// split into separate projects. The @residual/* aliases are kept because every page imports
// through them; they now resolve inside src/ rather than to sibling workspace packages.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  resolve: {
    alias: {
      '@residual/api-client': path.resolve(__dirname, 'src/api-client/index.ts'),
      '@residual/ui': path.resolve(__dirname, 'src/ui/index.tsx'),
    },
  },
});
