import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  // Use '/' locally / in preview; GitHub Actions sets VITE_BASE_PATH="/<repo-name>/"
  const rawBase = process.env.VITE_BASE_PATH || '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const pathSegmentsToKeep =
    normalizedBase === '/'
      ? 0
      : normalizedBase.replace(/^\/|\/$/g, '').split('/').filter(Boolean).length;

  return {
    base: normalizedBase,
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds under the configured base path. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
      // Stamps dist/404.html with the exact pathSegmentsToKeep matching the build base path
      // so direct hits and refreshes on /admin work seamlessly on GitHub Pages.
      {
        name: 'configure-gh-pages-404',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const dist404 = path.resolve(__dirname, 'dist/404.html');
          if (fs.existsSync(dist404)) {
            const content = fs
              .readFileSync(dist404, 'utf8')
              .replaceAll('__PATH_SEGMENTS_TO_KEEP__', String(pathSegmentsToKeep));
            fs.writeFileSync(dist404, content, 'utf8');
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
