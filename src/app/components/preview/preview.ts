import {
  Component,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  ViewChild,
} from '@angular/core';

@Component({
  selector: 'app-preview',
  standalone: true,
  templateUrl: './preview.html',
  styleUrl: './preview.scss',
})
export class PreviewComponent implements OnChanges {
  @ViewChild('previewFrame', { static: true }) frame!: ElementRef<HTMLIFrameElement>;

  @Input() html = '';
  @Input() error = '';

  ngOnChanges(changes: SimpleChanges) {
    if (changes['html'] || changes['error']) {
      this.render();
    }
  }

  private render() {
    const iframe = this.frame.nativeElement;

    if (this.error) {
      const errorHtml = `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>
  body { margin: 0; font-family: monospace; background: #0d1117; color: #f85149; }
  pre { padding: 1.25rem; white-space: pre-wrap; font-size: 13px; line-height: 1.6; }
  .label { font-size: 11px; font-weight: 600; text-transform: uppercase;
           letter-spacing: .05em; opacity: .6; margin-bottom: .25rem; }
</style></head><body>
<pre><div class="label">Compile Error</div>${escapeHtml(this.error)}</pre>
</body></html>`;
      iframe.srcdoc = errorHtml;
      return;
    }

    iframe.srcdoc = this.html;
  }

  reload() {
    const current = this.html;
    this.html = '';
    requestAnimationFrame(() => {
      this.html = current;
      this.render();
    });
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
