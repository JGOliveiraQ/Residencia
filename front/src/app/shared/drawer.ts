import { Component, EventEmitter, Input, Output } from '@angular/core';
import { IconComponent } from './icon';

@Component({
  selector: 'app-drawer',
  imports: [IconComponent],
  template: `
    <div class="drawer-backdrop" (click)="close.emit()"></div>
    <aside class="drawer" role="dialog" aria-modal="true" [attr.aria-label]="title">
      <header class="drawer-head">
        <div>
          <h2>{{ title }}</h2>
          @if (subtitle) {
            <p>{{ subtitle }}</p>
          }
        </div>
        <button type="button" class="icon-btn" (click)="close.emit()" aria-label="Fechar">
          <app-icon name="x" [size]="20" />
        </button>
      </header>
      <div class="drawer-body">
        <ng-content />
      </div>
      <footer class="drawer-foot">
        <ng-content select="[drawer-footer]" />
      </footer>
    </aside>
  `,
})
export class DrawerComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
  @Output() close = new EventEmitter<void>();
}
