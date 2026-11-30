import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Session } from '../core/session';
import { initials, roleLabel, todayLabel } from '../core/ui';
import { IconComponent } from '../shared/icon';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  exact?: boolean;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, IconComponent],
  template: `
    <div class="shell">
      @if (menuOpen()) {
        <div class="sidebar-scrim" (click)="menuOpen.set(false)"></div>
      }

      <aside class="sidebar" [class.sidebar--open]="menuOpen()">
        <div class="sidebar-brand">
          <img class="brand-logo brand-logo--sidebar" src="Estocai.png" alt="EstocAí" draggable="false" />
        </div>

        <nav class="side-nav" aria-label="Navegação principal">
          @for (group of groups(); track group.label) {
            <div class="nav-group">
              <span class="nav-label">{{ group.label }}</span>
              @for (item of group.items; track item.path) {
                <a
                  class="nav-item"
                  [routerLink]="item.path"
                  routerLinkActive="active"
                  [routerLinkActiveOptions]="item.exact ? { exact: true } : { exact: false }"
                  (click)="menuOpen.set(false)"
                >
                  <app-icon [name]="item.icon" [size]="19" />
                  <span>{{ item.label }}</span>
                  <span class="nav-arrow"><app-icon name="chevron-right" [size]="14" /></span>
                </a>
              }
            </div>
          }
        </nav>

        <div class="sidebar-user">
          <span class="avatar">{{ initials(session.user()?.name) }}</span>
          <span class="sidebar-user-info">
            <strong>{{ session.user()?.name || 'Usuário' }}</strong>
            <small>{{ roleLabel(session.user()?.role) }}</small>
          </span>
          <button type="button" class="icon-btn icon-btn--dark" title="Sair da conta" aria-label="Sair da conta" (click)="session.logout()">
            <app-icon name="logout" [size]="18" />
          </button>
        </div>
      </aside>

      <div class="main">
        <header class="topbar">
          <div class="topbar-left">
            <button type="button" class="icon-btn topbar-menu" aria-label="Abrir menu" (click)="menuOpen.set(true)">
              <app-icon name="menu" [size]="21" />
            </button>
            <span class="topbar-date"><app-icon name="calendar" [size]="16" /> {{ today }}</span>
          </div>
        </header>

        <main class="page">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class ShellPage {
  readonly session = inject(Session);
  readonly menuOpen = signal(false);
  readonly today = todayLabel();
  readonly initials = initials;
  readonly roleLabel = roleLabel;

  readonly groups = computed<NavGroup[]>(() => {
    const groups: NavGroup[] = [
      {
        label: 'Principal',
        items: [{ path: '/', label: 'Visão geral', icon: 'dashboard', exact: true }],
      },
      {
        label: 'Gestão',
        items: [
          { path: '/products', label: 'Produtos', icon: 'box' },
          { path: '/categories', label: 'Categorias', icon: 'tag' },
          { path: '/suppliers', label: 'Fornecedores', icon: 'truck' },
          { path: '/stock-movements', label: 'Movimentações', icon: 'exchange' },
        ],
      },
    ];
    if (this.session.isAdmin()) {
      groups.push({
        label: 'Administração',
        items: [
          { path: '/reports', label: 'Relatórios', icon: 'report' },
          { path: '/users', label: 'Usuários', icon: 'users' },
        ],
      });
    }
    return groups;
  });
}
