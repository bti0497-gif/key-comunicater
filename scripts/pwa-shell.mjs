import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import path from 'node:path';

export function writeShell(directory, outputs) {
  const files = [...new Set([...outputs, 'index.html', 'icon.svg', 'manifest.webmanifest'])].sort();
  const digest = createHash('sha256');
  const template = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
  digest.update(template);
  for (const name of files) {
    digest.update(JSON.stringify(name));
    digest.update(createHash('sha256').update(readFileSync(path.join(directory, name))).digest());
  }
  const header = `const BUILD_REVISION = "${digest.digest('hex')}";\nconst BUILD_FILES = ${JSON.stringify(files)};\n`;
  writeFileSync(path.join(directory,'sw.js'), header + template);
}
