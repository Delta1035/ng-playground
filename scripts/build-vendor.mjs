/**
 * Bundles Angular + peer dependencies into flat ESM files for the preview iframe.
 * Output: public/vendor/
 *
 * Usage: node scripts/build-vendor.mjs
 */

import { build } from 'esbuild';
import { mkdirSync, copyFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const OUT_DIR = join(ROOT, 'public', 'vendor');

mkdirSync(OUT_DIR, { recursive: true });

// ── Zone.js (UMD, loaded before any ES module) ───────────────────────────────

copyFileSync(
  join(ROOT, 'node_modules', 'zone.js', 'bundles', 'zone.umd.min.js'),
  join(OUT_DIR, 'zone.js'),
);
console.log('✓ zone.js (copied)');

// ── ESM packages ─────────────────────────────────────────────────────────────
//
// Each package is bundled as a standalone ESM file. Cross-package references
// are marked as external so they stay as `import` statements and get resolved
// via the importmap at runtime in the iframe.

/** @type {Array<{ entry: string; out: string; external?: string[] }>} */
const PACKAGES = [
  {
    entry: 'tslib',
    out: 'tslib.js',
    external: [],
  },
  {
    entry: 'rxjs',
    out: 'rxjs.js',
    external: ['tslib'],
  },
  {
    entry: 'rxjs/operators',
    out: 'rxjs__operators.js',
    external: ['tslib', 'rxjs'],
  },
  {
    entry: '@angular/core',
    out: 'angular__core.js',
    external: ['rxjs', 'rxjs/operators', 'tslib'],
  },
  {
    entry: '@angular/compiler',
    out: 'angular__compiler.js',
    external: ['@angular/core', 'tslib'],
  },
  {
    entry: '@angular/common',
    out: 'angular__common.js',
    external: ['@angular/core', 'rxjs', 'rxjs/operators', 'tslib'],
  },
  {
    entry: '@angular/common/http',
    out: 'angular__common__http.js',
    external: ['@angular/core', '@angular/common', 'rxjs', 'rxjs/operators', 'tslib'],
  },
  {
    entry: '@angular/platform-browser',
    out: 'angular__platform-browser.js',
    external: ['@angular/core', '@angular/common', 'rxjs', 'tslib'],
  },
  {
    entry: '@angular/forms',
    out: 'angular__forms.js',
    external: ['@angular/core', '@angular/common', '@angular/platform-browser', 'rxjs', 'rxjs/operators', 'tslib'],
  },
  {
    entry: '@angular/router',
    out: 'angular__router.js',
    external: ['@angular/core', '@angular/common', '@angular/platform-browser', 'rxjs', 'rxjs/operators', 'tslib'],
  },
];

let failed = false;

for (const pkg of PACKAGES) {
  try {
    await build({
      entryPoints: [pkg.entry],
      bundle: true,
      format: 'esm',
      outfile: join(OUT_DIR, pkg.out),
      external: pkg.external ?? [],
      treeShaking: false,
      logLevel: 'error',
      // Needed for Angular's internal __spreadValues etc.
      define: {
        'ngDevMode': 'false',
        'ngJitMode': 'true',
      },
    });
    console.log(`✓ ${pkg.entry}`);
  } catch (err) {
    console.error(`✗ ${pkg.entry}: ${err.message}`);
    failed = true;
  }
}

// ── TypeScript (copy browser build) ──────────────────────────────────────────
copyFileSync(
  join(ROOT, 'node_modules', 'typescript', 'lib', 'typescript.js'),
  join(OUT_DIR, 'typescript.js'),
);
console.log('✓ typescript.js (copied)');

if (failed) {
  console.error('\nSome packages failed to build.');
  process.exit(1);
} else {
  console.log(`\nAll vendor files built → ${OUT_DIR}`);
}
