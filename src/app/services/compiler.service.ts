import { Injectable } from '@angular/core';

// TypeScript is loaded from CDN as a global (see index.html)
declare const ts: typeof import('typescript');

export interface CompileResult {
  js: string;
  error?: string;
}

// Local vendor files built by scripts/build-vendor.mjs → public/vendor/
const VENDOR = '/vendor';

const IMPORT_MAP: Record<string, string> = {
  '@angular/core': `${VENDOR}/angular__core.js`,
  '@angular/compiler': `${VENDOR}/angular__compiler.js`,
  '@angular/common': `${VENDOR}/angular__common.js`,
  '@angular/common/http': `${VENDOR}/angular__common__http.js`,
  '@angular/platform-browser': `${VENDOR}/angular__platform-browser.js`,
  '@angular/forms': `${VENDOR}/angular__forms.js`,
  '@angular/router': `${VENDOR}/angular__router.js`,
  'rxjs': `${VENDOR}/rxjs.js`,
  'rxjs/operators': `${VENDOR}/rxjs__operators.js`,
  'tslib': `${VENDOR}/tslib.js`,
};

@Injectable({ providedIn: 'root' })
export class CompilerService {
  compile(code: string): CompileResult {
    try {
      const result = ts.transpileModule(code, {
        compilerOptions: {
          target: ts.ScriptTarget.ES2022,
          module: ts.ModuleKind.ESNext,
          experimentalDecorators: true,
          emitDecoratorMetadata: false,
          useDefineForClassFields: false,
          importHelpers: false,
        },
        reportDiagnostics: true,
      });

      const errors = (result.diagnostics ?? [])
        .filter(d => d.category === ts.DiagnosticCategory.Error)
        .map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n'))
        .join('\n');

      return { js: result.outputText, error: errors || undefined };
    } catch (e: any) {
      return { js: '', error: String(e?.message ?? e) };
    }
  }

  generatePreviewHtml(js: string): string {
    const importMapJson = JSON.stringify({ imports: IMPORT_MAP }, null, 2);
    const safeCode = JSON.stringify(js);

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  </style>
  <!-- Zone.js must load before Angular and before any ES modules -->
  <script src="/vendor/zone.js"></script>
  <script type="importmap">${importMapJson}</script>
</head>
<body>
  <app-root></app-root>
  <script type="module">
    // Enable Angular JIT compiler
    import '@angular/compiler';

    (async () => {
      const code = ${safeCode};
      const blob = new Blob([code], { type: 'text/javascript' });
      const url = URL.createObjectURL(blob);
      try {
        const mod = await import(url);
        URL.revokeObjectURL(url);

        // Auto-detect the exported Angular component (has ɵcmp after JIT)
        const { bootstrapApplication } = await import('@angular/platform-browser');
        const component =
          mod['AppComponent'] ??
          Object.values(mod).find((v) => v && typeof v === 'function' && v['\\u0275cmp']);

        if (!component) {
          throw new Error(
            'No Angular component found.\\n' +
            'Make sure to export your root component (e.g. export class AppComponent).'
          );
        }
        await bootstrapApplication(component);
      } catch (err) {
        URL.revokeObjectURL(url);
        const pre = document.createElement('pre');
        pre.style.cssText =
          'color:#f85149;padding:1.25rem;white-space:pre-wrap;font-size:13px;line-height:1.6';
        pre.textContent = err?.message ?? String(err);
        document.body.appendChild(pre);
      }
    })();
  </script>
</body>
</html>`;
  }
}
