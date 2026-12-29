import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'serve-itchio-zip',
        configureServer(server) {
          server.middlewares.use('/forsazh-neba-itchio.zip', (_req, res, next) => {
            const zipPath = '/tmp/forsazh-neba-itchio.zip';
            if (!fs.existsSync(zipPath)) {
              next();
              return;
            }
            const stat = fs.statSync(zipPath);
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', 'attachment; filename="forsazh-neba-itchio.zip"');
            res.setHeader('Content-Length', String(stat.size));
            fs.createReadStream(zipPath).pipe(res);
          });
        },
        configurePreviewServer(server) {
          server.middlewares.use('/forsazh-neba-itchio.zip', (_req, res, next) => {
            const zipPath = '/tmp/forsazh-neba-itchio.zip';
            if (!fs.existsSync(zipPath)) {
              next();
              return;
            }
            const stat = fs.statSync(zipPath);
            res.setHeader('Content-Type', 'application/zip');
            res.setHeader('Content-Disposition', 'attachment; filename="forsazh-neba-itchio.zip"');
            res.setHeader('Content-Length', String(stat.size));
            fs.createReadStream(zipPath).pipe(res);
          });
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'lucide-react',
        'three',
        'three/addons/environments/RoomEnvironment.js',
        'three/addons/loaders/GLTFLoader.js',
        'three/addons/postprocessing/EffectComposer.js',
        'three/addons/postprocessing/RenderPass.js',
        'three/addons/postprocessing/UnrealBloomPass.js',
        'three/addons/postprocessing/OutputPass.js',
      ],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Allow AI Studio / Cloud Run preview hostnames when Vite 8 host checking is active.
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true,
      host: '0.0.0.0',
      port: 3000,
    },
  };
});
