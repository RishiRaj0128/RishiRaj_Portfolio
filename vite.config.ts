import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const resumeAvailable = fs.existsSync(path.resolve(rootDir, 'public/resume.pdf'));

// Collect real proof media files in public/proof/ at build time (prevents 404 console errors).
const proofRoot = path.resolve(rootDir, 'public/proof');
const proofFiles: string[] = [];
if (fs.existsSync(proofRoot)) {
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(webp|png|jpe?g)$/i.test(entry.name)) {
        const rel = path.relative(path.resolve(rootDir, 'public'), full).split(path.sep).join('/');
        proofFiles.push(rel);
      }
    }
  };
  walk(proofRoot);
}

export default defineConfig({
  base: '/',
  plugins: [react(), tailwindcss()],
  define: {
    __RESUME_AVAILABLE__: JSON.stringify(resumeAvailable),
    __PROOF_FILES__: JSON.stringify(proofFiles),
  },
});
