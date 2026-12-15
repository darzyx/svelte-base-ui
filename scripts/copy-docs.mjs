import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const srcDocs = path.join(repoRoot, 'docs');
const destDocs = path.join(repoRoot, 'packages', 'svelte-base-ui', 'docs');

fs.rmSync(destDocs, { recursive: true, force: true });
fs.mkdirSync(destDocs, { recursive: true });

function copyDir(src, dest) {
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDir(srcPath, destPath);
    } else if (entry.name.endsWith('.md') || entry.name.endsWith('.txt')) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

if (fs.existsSync(srcDocs)) {
  copyDir(srcDocs, destDocs);
}

// Copy LICENSE, README, and CHANGELOG into package root for publishing
fs.copyFileSync(
  path.join(repoRoot, 'LICENSE'),
  path.join(repoRoot, 'packages', 'svelte-base-ui', 'LICENSE'),
);
const repoBlobBase = 'https://github.com/darzyx/svelte-base-ui/blob/main/';
const repoTreeBase = 'https://github.com/darzyx/svelte-base-ui/tree/main/';
const rootReadme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8');
const npmReadme = rootReadme.replace(/\]\(\.\/([^)]+)\)/g, (_match, relPath) => {
  const base = relPath.endsWith('/') ? repoTreeBase : repoBlobBase;
  return `](${base}${relPath})`;
});
fs.writeFileSync(path.join(repoRoot, 'packages', 'svelte-base-ui', 'README.md'), npmReadme);
fs.copyFileSync(
  path.join(repoRoot, 'CHANGELOG.md'),
  path.join(repoRoot, 'packages', 'svelte-base-ui', 'CHANGELOG.md'),
);

// Strip test harnesses, co-located test files, and __fixtures__ from dist/ before publishing
const distDir = path.join(repoRoot, 'packages', 'svelte-base-ui', 'dist');
function stripTestArtifacts(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '__fixtures__' || (dir === distDir && entry.name === 'test')) {
        fs.rmSync(full, { recursive: true, force: true });
      } else {
        stripTestArtifacts(full);
      }
    } else if (/\.(test|spec)\.(js|d\.ts|ts|mjs|cjs|svelte|svelte\.d\.ts)$/.test(entry.name)) {
      fs.rmSync(full, { force: true });
    }
  }
}
stripTestArtifacts(distDir);
