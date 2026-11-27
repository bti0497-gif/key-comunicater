import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const websiteDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(websiteDir, '..');
const distDir = path.join(websiteDir, 'dist');
const appOutDir = path.join(distDir, 'app');
const paperOutDir = path.join(distDir, 'paper');

function stagePaperAssets() {
  const paperSrcDir = path.join(repoRoot, 'docs', 'paper');
  fs.rmSync(paperOutDir, { recursive: true, force: true });
  fs.mkdirSync(path.join(paperOutDir, 'charts'), { recursive: true });
  fs.mkdirSync(path.join(paperOutDir, 'data'), { recursive: true });

  for (const filename of ['PAPER_KR.pdf', 'PAPER_KR.html', 'PAPER_KR.md', 'paper.tex']) {
    const src = path.join(paperSrcDir, filename);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(paperOutDir, filename));
    }
  }

  const chartsSrcDir = path.join(paperSrcDir, 'charts');
  if (fs.existsSync(chartsSrcDir)) {
    for (const file of fs.readdirSync(chartsSrcDir)) {
      if (file.endsWith('.svg')) {
        fs.copyFileSync(path.join(chartsSrcDir, file), path.join(paperOutDir, 'charts', file));
      }
    }
  }

  const dataSrcDir = path.join(paperSrcDir, 'data');
  if (fs.existsSync(dataSrcDir)) {
    for (const file of fs.readdirSync(dataSrcDir)) {
      fs.copyFileSync(path.join(dataSrcDir, file), path.join(paperOutDir, 'data', file));
    }
  }
}

console.log('[stage-hosting] Building Key Comunicater Web PWA into /app/ ...');
fs.rmSync(appOutDir, { recursive: true, force: true });
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--base=/app/', '--outDir', appOutDir, '--emptyOutDir'], {
  cwd: repoRoot,
  stdio: 'inherit',
});

console.log('[stage-hosting] Copying paper PDF/HTML/MD/TeX/charts/data into /paper/ ...');
stagePaperAssets();

console.log('[stage-hosting] Done staging website/dist.');
