import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  afterNextRender,
  inject,
} from '@angular/core';

declare const require: {
  config(opts: object): void;
  (modules: string[], callback: (...args: any[]) => void): void;
};

declare const monaco: any;

@Component({
  selector: 'app-editor',
  standalone: true,
  templateUrl: './editor.html',
  styleUrl: './editor.scss',
})
export class EditorComponent implements OnInit, OnDestroy, OnChanges {
  @ViewChild('editorContainer', { static: true }) container!: ElementRef<HTMLDivElement>;

  @Input() code = '';
  @Output() codeChange = new EventEmitter<string>();

  private editor: any = null;
  private monacoLoaded = false;
  private pendingCode: string | null = null;

  constructor() {
    afterNextRender(() => this.initMonaco());
  }

  ngOnInit() {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['code'] && this.editor) {
      const incoming = changes['code'].currentValue as string;
      if (this.editor.getValue() !== incoming) {
        this.editor.setValue(incoming);
      }
    } else if (changes['code'] && !this.editor) {
      this.pendingCode = changes['code'].currentValue;
    }
  }

  ngOnDestroy() {
    this.editor?.dispose();
  }

  private initMonaco() {
    require.config({
      paths: { vs: '/vs' },
    });

    require(['vs/editor/editor.main'], () => {
      this.monacoLoaded = true;

      // Configure TypeScript defaults for Angular-friendly settings
      monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
        target: monaco.languages.typescript.ScriptTarget.ES2022,
        module: monaco.languages.typescript.ModuleKind.ESNext,
        experimentalDecorators: true,
        useDefineForClassFields: false,
        allowSyntheticDefaultImports: true,
        strict: false,
        noUnusedLocals: false,
        noUnusedParameters: false,
      });

      monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
        noSemanticValidation: false,
        noSyntaxValidation: false,
      });

      this.editor = monaco.editor.create(this.container.nativeElement, {
        value: this.pendingCode ?? this.code,
        language: 'typescript',
        theme: 'vs-dark',
        fontSize: 14,
        fontFamily: "'Fira Code', 'Cascadia Code', Consolas, monospace",
        fontLigatures: true,
        lineHeight: 22,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        automaticLayout: true,
        tabSize: 2,
        wordWrap: 'on',
        padding: { top: 16, bottom: 16 },
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        renderLineHighlight: 'line',
        lineNumbers: 'on',
        glyphMargin: false,
        folding: true,
        bracketPairColorization: { enabled: true },
      });

      this.editor.onDidChangeModelContent(() => {
        this.codeChange.emit(this.editor.getValue());
      });

      this.pendingCode = null;
    });
  }

  focus() {
    this.editor?.focus();
  }

  format() {
    this.editor?.getAction('editor.action.formatDocument')?.run();
  }
}
