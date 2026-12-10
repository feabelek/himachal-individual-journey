import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

const pagesBase = '/himachal-individual-journey/';

function rewriteRuntimeAssetPaths() {
  return {
    name: 'rewrite-runtime-asset-paths',
    closeBundle() {
      const distDirectory = path.resolve('dist');
      const visit = (directory) => {
        fs.readdirSync(directory, { withFileTypes: true }).forEach((entry) => {
          const entryPath = path.join(directory, entry.name);
          if (entry.isDirectory()) {
            visit(entryPath);
            return;
          }
          if (!/\.(?:html|css|js)$/.test(entry.name)) return;
          const contents = fs.readFileSync(entryPath, 'utf8');
          fs.writeFileSync(
            entryPath,
            contents.replace(/(?<!\/himachal-individual-journey)\/data\//g, `${pagesBase}data/`)
          );
        });
      };
      visit(distDirectory);
    }
  };
}

export default defineConfig({
  base: pagesBase,
  plugins: [rewriteRuntimeAssetPaths()]
});
