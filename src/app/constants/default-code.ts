export const DEFAULT_CODE = `import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: \`
    <div class="container">
      <h1>Hello, {{ name() }}!</h1>

      <div class="counter">
        <button (click)="decrement()">−</button>
        <span class="count">{{ count() }}</span>
        <button (click)="increment()">+</button>
      </div>

      <p class="double">Double: {{ double() }}</p>

      <div class="input-row">
        <input [(ngModel)]="nameInput" placeholder="Enter name…" />
        <button (click)="updateName()">Update</button>
      </div>
    </div>
  \`,
  styles: [\`
    .container {
      padding: 2rem;
      font-family: 'Segoe UI', sans-serif;
      max-width: 420px;
      margin: 2rem auto;
    }

    h1 {
      color: #e40047;
      margin-bottom: 1.5rem;
      font-size: 2rem;
    }

    .counter {
      display: flex;
      align-items: center;
      gap: 1rem;
      margin-bottom: 0.75rem;
    }

    .count {
      font-size: 1.5rem;
      font-weight: 600;
      min-width: 2rem;
      text-align: center;
    }

    button {
      padding: 0.4rem 1rem;
      background: #e40047;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 1rem;
      transition: background 0.2s;
    }

    button:hover { background: #c00039; }

    .double {
      color: #666;
      margin-bottom: 1.25rem;
    }

    .input-row {
      display: flex;
      gap: 0.5rem;
    }

    input {
      flex: 1;
      padding: 0.4rem 0.75rem;
      border: 1px solid #ccc;
      border-radius: 6px;
      font-size: 0.95rem;
    }

    input:focus {
      outline: none;
      border-color: #e40047;
    }
  \`]
})
export class AppComponent {
  name = signal('Angular');
  count = signal(0);
  double = computed(() => this.count() * 2);
  nameInput = '';

  increment() { this.count.update(v => v + 1); }
  decrement() { this.count.update(v => v - 1); }
  updateName() {
    if (this.nameInput.trim()) {
      this.name.set(this.nameInput.trim());
      this.nameInput = '';
    }
  }
}
`;
