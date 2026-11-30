import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { User } from '../core/models';
import { Session } from '../core/session';
import { ConfirmService, ToastService, apiError, fmtNumber, initials, roleLabel } from '../core/ui';
import { DrawerComponent } from '../shared/drawer';
import { IconComponent } from '../shared/icon';

@Component({
  selector: 'app-users',
  imports: [ReactiveFormsModule, DrawerComponent, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Usuários</h1>
        <p>Gerencie quem pode acessar o EstocAí e com qual perfil.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="17" /> Atualizar
        </button>
        <button type="button" class="btn btn--primary" (click)="openForm()">
          <app-icon name="plus" [size]="18" /> Novo usuário
        </button>
      </div>
    </div>

    @if (error()) {
      <div class="alert alert--danger">
        <app-icon name="alert" [size]="19" />
        <span>{{ error() }}</span>
        <button type="button" class="btn btn--sm btn--ghost" (click)="load()">Tentar novamente</button>
      </div>
    }

    <section class="panel">
      <div class="toolbar">
        <div class="search-box">
          <app-icon name="search" [size]="18" />
          <input
            type="search"
            placeholder="Buscar por nome ou e-mail..."
            [value]="search()"
            (input)="search.set($any($event.target).value)"
            aria-label="Buscar usuários"
          />
        </div>
        <div class="toolbar-meta">
          <span class="chip chip--neutral">{{ fmtNumber(adminCount()) }} admin.</span>
          <span class="chip chip--neutral">{{ fmtNumber(users().length) }} no total</span>
        </div>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Usuário</th>
              <th>E-mail</th>
              <th>Perfil</th>
              <th>Status</th>
              <th class="th-actions">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              @for (i of [1, 2, 3]; track i) {
                <tr class="skeleton-row">
                  <td><div class="cell"><span class="skeleton skeleton--avatar"></span><div class="cell-copy"><span class="skeleton skeleton--line"></span><span class="skeleton skeleton--line short"></span></div></div></td>
                  <td><span class="skeleton skeleton--line"></span></td>
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td></td>
                </tr>
              }
            } @else {
              @for (user of filtered(); track user.id) {
                <tr [class.row--muted]="!user.active">
                  <td>
                    <div class="cell">
                      <span class="avatar avatar--table" [class.avatar--muted]="!user.active">{{ initials(user.name) }}</span>
                      <div class="cell-copy">
                        <strong>{{ user.name }} @if (user.id === session.user()?.id) { <span class="chip chip--info chip--xs">Você</span> }</strong>
                        <small>#{{ user.id }}</small>
                      </div>
                    </div>
                  </td>
                  <td><span>{{ user.email }}</span></td>
                  <td>
                    <span class="chip" [class.chip--info]="user.role === 'ADMIN'" [class.chip--neutral]="user.role === 'OPERATOR'">
                      <app-icon [name]="user.role === 'ADMIN' ? 'shield' : 'user'" [size]="13" />
                      {{ roleLabel(user.role) }}
                    </span>
                  </td>
                  <td><span class="chip" [class.chip--success]="user.active" [class.chip--neutral]="!user.active">{{ user.active ? 'Ativo' : 'Inativo' }}</span></td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="icon-btn" title="Editar usuário" aria-label="Editar usuário" (click)="openForm(user)">
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button
                        type="button"
                        class="icon-btn"
                        [class.icon-btn--danger]="user.active"
                        [disabled]="user.id === session.user()?.id"
                        [title]="user.id === session.user()?.id ? 'Sua própria conta não pode ser inativada' : user.active ? 'Inativar usuário' : 'Reativar usuário'"
                        [attr.aria-label]="user.active ? 'Inativar usuário' : 'Reativar usuário'"
                        (click)="toggle(user)"
                      >
                        <app-icon name="power" [size]="16" />
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="5">
                    <div class="empty">
                      <span class="empty-icon"><app-icon name="users" [size]="26" /></span>
                      <strong>Nenhum usuário encontrado</strong>
                      <p>Tente outro termo de busca.</p>
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <div class="table-foot">
        <span>Mostrando {{ fmtNumber(filtered().length) }} de {{ fmtNumber(users().length) }} usuários</span>
        <span class="table-foot-hint">Administradores têm acesso total ao sistema</span>
      </div>
    </section>

    @if (drawerOpen()) {
      <app-drawer [title]="editing() ? 'Editar usuário' : 'Novo usuário'" [subtitle]="editing() ? 'Atualize os dados e permissões do usuário.' : 'Crie um acesso para a sua equipe.'" (close)="closeForm()">
        <form id="user-form" [formGroup]="form" (ngSubmit)="save()" class="form" novalidate>
          <div class="form-section">
            <h3>Dados pessoais</h3>
            <div class="form-grid">
              <label class="field field--full">
                <span>Nome completo <b>*</b></span>
                <input formControlName="name" placeholder="Ex.: Maria Souza" maxlength="120" />
                @if (invalid('name')) {
                  <small class="field-error">Informe o nome do usuário.</small>
                }
              </label>
              <label class="field field--full">
                <span>E-mail <b>*</b></span>
                <input type="email" formControlName="email" placeholder="usuario@empresa.com.br" />
                @if (invalid('email')) {
                  <small class="field-error">Informe um e-mail válido.</small>
                }
              </label>
            </div>
          </div>

          <div class="form-section">
            <h3>Acesso</h3>
            <div class="form-grid">
              <label class="field">
                <span>Perfil <b>*</b></span>
                <select formControlName="role">
                  <option value="OPERATOR">Operador</option>
                  <option value="ADMIN">Administrador</option>
                </select>
                <small class="field-hint">{{ form.controls.role.value === 'ADMIN' ? 'Acesso completo, incluindo usuários e relatórios.' : 'Acesso às operações de rotina do estoque.' }}</small>
              </label>
              <label class="field">
                <span>{{ editing() ? 'Nova senha' : 'Senha' }} @if (!editing()) { <b>*</b> }</span>
                <input type="password" formControlName="password" [placeholder]="editing() ? 'Deixe em branco para manter' : 'Mínimo de 8 caracteres'" autocomplete="new-password" />
                @if (invalid('password')) {
                  <small class="field-error">A senha deve ter pelo menos 8 caracteres.</small>
                } @else if (editing()) {
                  <small class="field-hint">Preencha apenas se quiser alterar a senha.</small>
                }
              </label>
            </div>
          </div>

          @if (formError()) {
            <div class="alert alert--danger">
              <app-icon name="alert" [size]="18" />
              <span>{{ formError() }}</span>
            </div>
          }
        </form>

        <div drawer-footer class="drawer-actions">
          <button type="button" class="btn btn--ghost" (click)="closeForm()">Cancelar</button>
          <button type="submit" form="user-form" class="btn btn--primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner spinner--sm"></span> Salvando... } @else { {{ editing() ? 'Salvar alterações' : 'Criar usuário' }} }
          </button>
        </div>
      </app-drawer>
    }
  `,
})
export class UsersPage implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);
  readonly session = inject(Session);

  readonly users = signal<User[]>([]);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly drawerOpen = signal(false);
  readonly editing = signal<User | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');

  readonly fmtNumber = fmtNumber;
  readonly initials = initials;
  readonly roleLabel = roleLabel;

  form: FormGroup = this.buildForm(false);

  readonly adminCount = computed(() => this.users().filter((user) => user.role === 'ADMIN').length);
  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.users().filter((user) => [user.name, user.email].join(' ').toLowerCase().includes(query));
  });

  ngOnInit() {
    this.load();
  }

  private buildForm(isEditing: boolean): FormGroup {
    return this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      role: ['OPERATOR', Validators.required],
      password: ['', isEditing ? [Validators.minLength(8)] : [Validators.required, Validators.minLength(8)]],
    });
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.http.get<User[]>('/api/users').subscribe({
      next: (users) => {
        this.users.set(users ?? []);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiError(error, 'Não foi possível carregar os usuários.'));
      },
    });
  }

  openForm(user?: User) {
    this.editing.set(user ?? null);
    this.formError.set('');
    this.form = this.buildForm(!!user);
    this.form.reset({
      name: user?.name ?? '',
      email: user?.email ?? '',
      role: user?.role ?? 'OPERATOR',
      password: '',
    });
    this.drawerOpen.set(true);
  }

  closeForm() {
    if (this.saving()) return;
    this.drawerOpen.set(false);
    this.editing.set(null);
  }

  invalid(control: string): boolean {
    const field = this.form.get(control);
    return !!field && field.invalid && (field.touched || field.dirty);
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const payload: Record<string, unknown> = {
      name: (value.name ?? '').trim(),
      email: (value.email ?? '').trim(),
      role: value.role,
    };
    if (value.password) payload['password'] = value.password;
    const editing = this.editing();
    this.saving.set(true);
    this.formError.set('');
    const request = editing ? this.http.put<User>(`/api/users/${editing.id}`, payload) : this.http.post<User>('/api/users', payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.editing.set(null);
        this.toast.success(editing ? 'Usuário atualizado.' : 'Usuário criado com sucesso.');
        this.load();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error, 'Não foi possível salvar o usuário.'));
      },
    });
  }

  async toggle(user: User) {
    if (user.id === this.session.user()?.id) {
      this.toast.info('Você não pode inativar a própria conta.');
      return;
    }
    const activate = !user.active;
    const confirmed = await this.confirm.ask({
      title: activate ? 'Reativar usuário' : 'Inativar usuário',
      message: activate
        ? `${user.name} voltará a ter acesso ao sistema com o perfil de ${this.roleLabel(user.role)}.`
        : `${user.name} perderá o acesso ao sistema imediatamente.`,
      confirmLabel: activate ? 'Reativar' : 'Inativar',
      danger: !activate,
    });
    if (!confirmed) return;
    this.http.patch(`/api/users/${user.id}/status?active=${activate}`, {}).subscribe({
      next: () => {
        this.toast.success(activate ? 'Usuário reativado.' : 'Usuário inativado.');
        this.load();
      },
      error: (error) => this.toast.error(apiError(error, 'Não foi possível alterar o status do usuário.')),
    });
  }
}
