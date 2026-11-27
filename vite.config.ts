import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {writeShell} from './scripts/pwa-shell.mjs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    define: {
      __KC_OFFICIAL_RELEASE__: JSON.stringify(process.env.KC_OFFICIAL_RELEASE === '1'),
    },
    plugins: [react(), tailwindcss(), {
      name: 'key-comunicater-offline-shell',
      apply: 'build',
      enforce: 'post',
      buildStart() {
        execFileSync(process.execPath, ['scripts/build-identity.mjs'], {cwd: __dirname, stdio: 'inherit'});
        this.emitFile({type: 'asset', fileName: 'build-identity.json',
          source: readFileSync(path.join(__dirname, 'src/research/build-identity.json'))});
      },
      writeBundle(options, bundle) {
        writeShell(options.dir!, Object.keys(bundle));
      },
    }],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      outDir: 'build',
      emptyOutDir: false,
    },
  };
});
