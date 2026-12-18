import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Trägt beim Bauen eine neue Versionsnummer und die Liste aller Dateien in den
// Service Worker (dist/sw.js) ein. So lädt das Handy Updates automatisch und
// die App funktioniert schon nach dem ersten Öffnen offline.
function serviceWorkerManifest(): Plugin {
  let files: string[] = [];
  return {
    name: 'sw-manifest',
    apply: 'build',
    generateBundle(_options, bundle) {
      files = Object.keys(bundle);
    },
    writeBundle(options) {
      const dir = options.dir ?? 'dist';
      const swPath = join(dir, 'sw.js');
      const precache = ['./', ...files.filter((f) => !f.endsWith('.map')).map((f) => `./${f}`)];
      const sw = readFileSync(swPath, 'utf8')
        .replaceAll('__VERSION__', Date.now().toString(36))
        .replace("'__PRECACHE__'", precache.map((f) => JSON.stringify(f)).join(', '));
      writeFileSync(swPath, sw);
    },
  };
}

// base: './' sorgt dafür, dass die App auch in einem Unterordner (z. B. GitHub Pages) läuft.
export default defineConfig({
  base: './',
  plugins: [react(), serviceWorkerManifest()],
});
