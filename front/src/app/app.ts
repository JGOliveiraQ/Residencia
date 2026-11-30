import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmService, ToastService } from './core/ui';
import { IconComponent } from './shared/icon';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, IconComponent],
  template: `
    <router-outlet />

    @if (confirm.state(); as state) {
      <div class="modal-backdrop" (click)="confirm.respond(false)">
        <div class="confirm-card" role="alertdialog" aria-modal="true" (click)="$event.stopPropagation()">
          <div class="confirm-icon" [class.confirm-icon--danger]="state.danger">
            <app-icon [name]="state.danger ? 'alert' : 'info'" [size]="22" />
          </div>
          <h2>{{ state.title }}</h2>
          <p>{{ state.message }}</p>
          <div class="confirm-actions">
            <button type="button" class="btn btn--ghost" (click)="confirm.respond(false)">Cancelar</button>
            <button
              type="button"
              class="btn"
              [class.btn--danger]="state.danger"
              [class.btn--primary]="!state.danger"
              (click)="confirm.respond(true)"
            >
              {{ state.confirmLabel }}
            </button>
          </div>
        </div>
      </div>
    }

    <div class="toast-stack" aria-live="polite">
      @for (toast of toasts.toasts(); track toast.id) {
        <div class="toast" [class.toast--success]="toast.kind === 'success'" [class.toast--error]="toast.kind === 'error'" [class.toast--info]="toast.kind === 'info'">
          <span class="toast-icon">
            <app-icon [name]="toast.kind === 'success' ? 'circle-check' : toast.kind === 'error' ? 'circle-x' : 'info'" [size]="19" />
          </span>
          <p>{{ toast.message }}</p>
          <button type="button" class="toast-close" (click)="toasts.dismiss(toast.id)" aria-label="Fechar aviso">
            <app-icon name="x" [size]="15" />
          </button>
        </div>
      }
    </div>
  `,
})
export class App {
  readonly confirm = inject(ConfirmService);
  readonly toasts = inject(ToastService);
}
