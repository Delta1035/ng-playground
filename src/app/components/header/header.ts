import { Component, EventEmitter, Output } from '@angular/core';

@Component({
  selector: 'app-header',
  standalone: true,
  templateUrl: './header.html',
  styleUrl: './header.scss',
})
export class HeaderComponent {
  @Output() formatClick = new EventEmitter<void>();
  @Output() shareClick = new EventEmitter<void>();
  @Output() resetClick = new EventEmitter<void>();
}
