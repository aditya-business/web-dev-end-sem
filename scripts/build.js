import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

async function copyRecursive(src, dest) {
  const entries = await fs.readdir(src, { withFileTypes: true });
  await fs.mkdir(dest, { recursive: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyRecursive(srcPath, destPath);
    } else if (!entry.name.endsWith('.test.js')) {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function build() {
  await fs.rm(DIST_DIR, { recursive: true, force: true });
  await fs.mkdir(DIST_DIR, { recursive: true });

  await fs.copyFile(path.join(ROOT_DIR, 'index.html'), path.join(DIST_DIR, 'index.html'));
  await fs.writeFile(path.join(DIST_DIR, '.nojekyll'), '');

  await copyRecursive(path.join(ROOT_DIR, 'css'), path.join(DIST_DIR, 'css'));
  await copyRecursive(path.join(ROOT_DIR, 'js'), path.join(DIST_DIR, 'js'));
  await copyRecursive(path.join(ROOT_DIR, 'assets'), path.join(DIST_DIR, 'assets'));

  console.log('Static site built cleanly into ./dist (ready for GitHub Pages).');
}

build().catch((err) => {
  console.error('Build failed:', err);
  process.exitCode = 1;
});
