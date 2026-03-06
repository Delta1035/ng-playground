import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  ViewChild,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime } from 'rxjs';

import { CompilerService } from './services/compiler.service';
import { DEFAULT_CODE } from './constants/default-code';
import { EditorComponent } from './components/editor/editor';
import { PreviewComponent } from './components/preview/preview';
import { HeaderComponent } from './components/header/header';

const STORAGE_KEY = 'ng-playground-code';
const SPLIT_KEY = 'ng-playground-split';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [EditorComponent, PreviewComponent, HeaderComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  @ViewChild('editor') editorRef!: EditorComponent;

  private compiler = inject(CompilerService);
  private destroyRef = inject(DestroyRef);

  code = signal(DEFAULT_CODE);
  previewHtml = signal('');
  previewError = signal('');

  /** Left pane width as percentage (20–80) */
  splitPct = signal(50);

  private codeChange$ = new Subject<string>();
  private isDragging = false;

  ngOnInit() {
    // 1. Try loading from URL hash (share link)
    const urlCode = this.tryLoadFromUrl();

    // 2. Fall back to localStorage
    if (!urlCode) {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) this.code.set(saved);
    }

    // 3. Restore split position
    const savedSplit = localStorage.getItem(SPLIT_KEY);
    if (savedSplit) this.splitPct.set(Number(savedSplit));

    // Debounce compilation on code change
    this.codeChange$
      .pipe(debounceTime(600), takeUntilDestroyed(this.destroyRef))
      .subscribe(code => this.compile(code));

    // Initial compile
    this.compile(this.code());
  }

  onCodeChange(code: string) {
    this.code.set(code);
    localStorage.setItem(STORAGE_KEY, code);
    this.codeChange$.next(code);
  }

  onFormat() {
    this.editorRef?.format();
  }

  onReset() {
    this.code.set(DEFAULT_CODE);
    localStorage.removeItem(STORAGE_KEY);
    // Clear URL param
    const url = new URL(location.href);
    url.searchParams.delete('code');
    history.replaceState(null, '', url.toString());
    this.compile(DEFAULT_CODE);
  }

  onShare() {
    const url = new URL(location.href);
    url.searchParams.set('code', btoa(encodeURIComponent(this.code())));
    navigator.clipboard
      .writeText(url.toString())
      .then(() => alert('Share link copied to clipboard!'))
      .catch(() => prompt('Copy this share link:', url.toString()));
  }

  // ── Resizable split pane ──────────────────────────────────────────────────

  startDrag(event: MouseEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (!this.isDragging) return;
    const container = document.querySelector('.workspace') as HTMLElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const pct = ((event.clientX - rect.left) / rect.width) * 100;
    this.splitPct.set(Math.min(80, Math.max(20, pct)));
  }

  @HostListener('document:mouseup')
  onMouseUp() {
    if (this.isDragging) {
      this.isDragging = false;
      localStorage.setItem(SPLIT_KEY, String(this.splitPct()));
    }
  }

  // ── Private ───────────────────────────────────────────────────────────────

  private tryLoadFromUrl(): boolean {
    const params = new URLSearchParams(location.search);
    const encoded = params.get('code');
    if (!encoded) return false;
    try {
      const code = decodeURIComponent(atob(encoded));
      this.code.set(code);
      return true;
    } catch {
      return false;
    }
  }

  private compile(code: string) {
    const { js, error } = this.compiler.compile(code);
    if (error) {
      this.previewError.set(error);
      this.previewHtml.set('');
    } else {
      this.previewError.set('');
      this.previewHtml.set(this.compiler.generatePreviewHtml(js));
    }
  }
}
