import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Supplier } from '../core/models';
import { ConfirmService, ToastService, apiError, fmtCnpj, fmtNumber } from '../core/ui';
import { DrawerComponent } from '../shared/drawer';
import { IconComponent } from '../shared/icon';

@Component({
  selector: 'app-suppliers',
  imports: [ReactiveFormsModule, DrawerComponent, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Fornecedores</h1>
        <p>Mantenha os contatos e dados das empresas sempre atualizados.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="17" /> Atualizar
        </button>
        <button type="button" class="btn btn--primary" (click)="openForm()">
          <app-icon name="plus" [size]="18" /> Novo fornecedor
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
            placeholder="Buscar por razão social, CNPJ, cidade..."
            [value]="search()"
            (input)="search.set($any($event.target).value)"
            aria-label="Buscar fornecedores"
          />
        </div>
        <div class="toolbar-meta">
          <span class="chip chip--neutral">{{ fmtNumber(activeCount()) }} ativos</span>
          <span class="chip chip--neutral">{{ fmtNumber(suppliers().length) }} no total</span>
        </div>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Fornecedor</th>
              <th>CNPJ</th>
              <th>Contato</th>
              <th>Localização</th>
              <th>Status</th>
              <th class="th-actions">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              @for (i of [1, 2, 3, 4]; track i) {
                <tr class="skeleton-row">
                  <td><div class="cell"><span class="skeleton skeleton--avatar"></span><div class="cell-copy"><span class="skeleton skeleton--line"></span><span class="skeleton skeleton--line short"></span></div></div></td>
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td><span class="skeleton skeleton--line"></span></td>
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td></td>
                </tr>
              }
            } @else {
              @for (supplier of filtered(); track supplier.id) {
                <tr [class.row--muted]="!supplier.active">
                  <td>
                    <div class="cell">
                      <span class="cell-avatar cell-avatar--blue" [class.cell-avatar--muted]="!supplier.active"><app-icon name="building" [size]="18" /></span>
                      <div class="cell-copy">
                        <strong>{{ supplier.corporateName }}</strong>
                        <small>{{ supplier.tradeName || 'Sem nome fantasia' }}</small>
                      </div>
                    </div>
                  </td>
                  <td><span class="mono">{{ fmtCnpj(supplier.cnpj) }}</span></td>
                  <td>
                    <div class="contact-cell">
                      @if (supplier.email) {
                        <span><app-icon name="mail" [size]="14" /> {{ supplier.email }}</span>
                      }
                      @if (supplier.phone) {
                        <span><app-icon name="phone" [size]="14" /> {{ supplier.phone }}</span>
                      }
                      @if (!supplier.email && !supplier.phone) {
                        <span class="muted">Sem contato cadastrado</span>
                      }
                    </div>
                  </td>
                  <td>
                    <div class="location-cell">
                      <app-icon name="map-pin" [size]="15" />
                      <span>{{ supplier.city || '—' }}@if (supplier.state) { / {{ supplier.state }} }</span>
                    </div>
                  </td>
                  <td><span class="chip" [class.chip--success]="supplier.active" [class.chip--neutral]="!supplier.active">{{ supplier.active ? 'Ativo' : 'Inativo' }}</span></td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="icon-btn" title="Editar fornecedor" aria-label="Editar fornecedor" (click)="openForm(supplier)">
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button type="button" class="icon-btn" [class.icon-btn--danger]="supplier.active" [title]="supplier.active ? 'Inativar fornecedor' : 'Reativar fornecedor'" [attr.aria-label]="supplier.active ? 'Inativar fornecedor' : 'Reativar fornecedor'" (click)="toggle(supplier)">
                        <app-icon name="power" [size]="16" />
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6">
                    <div class="empty">
                      <span class="empty-icon"><app-icon name="truck" [size]="26" /></span>
                      <strong>Nenhum fornecedor encontrado</strong>
                      <p>{{ suppliers().length ? 'Tente outro termo de busca.' : 'Cadastre os parceiros que abastecem o seu estoque.' }}</p>
                      @if (!suppliers().length) {
                        <button type="button" class="btn btn--primary btn--sm" (click)="openForm()">
                          <app-icon name="plus" [size]="16" /> Cadastrar fornecedor
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              }
            }
          </tbody>
        </table>
      </div>

      <div class="table-foot">
        <span>Mostrando {{ fmtNumber(filtered().length) }} de {{ fmtNumber(suppliers().length) }} fornecedores</span>
      </div>
    </section>

    @if (drawerOpen()) {
      <app-drawer [title]="editing() ? 'Editar fornecedor' : 'Novo fornecedor'" [subtitle]="editing() ? 'Atualize os dados do parceiro.' : 'Cadastre uma empresa fornecedora.'" (close)="closeForm()">
        <form id="supplier-form" [formGroup]="form" (ngSubmit)="save()" class="form" novalidate>
          <div class="form-section">
            <h3>Dados da empresa</h3>
            <div class="form-grid">
              <label class="field field--full">
                <span>Razão social <b>*</b></span>
                <input formControlName="corporateName" placeholder="Ex.: Materiais Silva Ltda." maxlength="180" />
                @if (invalid('corporateName')) {
                  <small class="field-error">Informe a razão social.</small>
                }
              </label>
              <label class="field">
                <span>Nome fantasia</span>
                <input formControlName="tradeName" placeholder="Opcional" />
              </label>
              <label class="field">
                <span>CNPJ <b>*</b></span>
                <input formControlName="cnpj" placeholder="Somente números" inputmode="numeric" maxlength="18" />
                @if (invalid('cnpj')) {
                  <small class="field-error">Informe o CNPJ.</small>
                }
              </label>
            </div>
          </div>

          <div class="form-section">
            <h3>Contato</h3>
            <div class="form-grid">
              <label class="field">
                <span>Telefone</span>
                <input formControlName="phone" placeholder="(11) 99999-0000" />
              </label>
              <label class="field">
                <span>E-mail</span>
                <input type="email" formControlName="email" placeholder="contato@fornecedor.com.br" />
                @if (invalid('email')) {
                  <small class="field-error">Informe um e-mail válido.</small>
                }
              </label>
            </div>
          </div>

          <div class="form-section">
            <h3>Endereço</h3>
            <div class="form-grid">
              <label class="field field--full">
                <span>Endereço</span>
                <input formControlName="address" placeholder="Rua, número, bairro" />
              </label>
              <label class="field">
                <span>Cidade</span>
                <input formControlName="city" placeholder="Ex.: São Paulo" />
              </label>
              <label class="field">
                <span>UF</span>
                <input formControlName="state" placeholder="Ex.: SP" maxlength="2" (input)="upperState()" />
                @if (invalid('state')) {
                  <small class="field-error">Use a sigla com 2 letras.</small>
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
          <button type="submit" form="supplier-form" class="btn btn--primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner spinner--sm"></span> Salvando... } @else { {{ editing() ? 'Salvar alterações' : 'Cadastrar fornecedor' }} }
          </button>
        </div>
      </app-drawer>
    }
  `,
})
export class SuppliersPage implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  readonly suppliers = signal<Supplier[]>([]);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly drawerOpen = signal(false);
  readonly editing = signal<Supplier | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');

  readonly fmtCnpj = fmtCnpj;
  readonly fmtNumber = fmtNumber;

  readonly form = this.fb.group({
    corporateName: ['', Validators.required],
    tradeName: [''],
    cnpj: ['', Validators.required],
    phone: [''],
    email: ['', Validators.email],
    address: [''],
    city: [''],
    state: ['', Validators.maxLength(2)],
  });

  readonly activeCount = computed(() => this.suppliers().filter((supplier) => supplier.active).length);
  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.suppliers().filter((supplier) =>
      [supplier.corporateName, supplier.tradeName ?? '', supplier.cnpj, supplier.city ?? '', supplier.state ?? '', supplier.email ?? '']
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    this.http.get<Supplier[]>('/api/suppliers').subscribe({
      next: (suppliers) => {
        this.suppliers.set(suppliers ?? []);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiError(error, 'Não foi possível carregar os fornecedores.'));
      },
    });
  }

  openForm(supplier?: Supplier) {
    this.editing.set(supplier ?? null);
    this.formError.set('');
    this.form.reset({
      corporateName: supplier?.corporateName ?? '',
      tradeName: supplier?.tradeName ?? '',
      cnpj: supplier?.cnpj ?? '',
      phone: supplier?.phone ?? '',
      email: supplier?.email ?? '',
      address: supplier?.address ?? '',
      city: supplier?.city ?? '',
      state: supplier?.state ?? '',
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

  upperState() {
    const control = this.form.controls.state;
    const value = (control.value ?? '').toUpperCase();
    if (value !== control.value) control.setValue(value, { emitEvent: false });
  }

  save() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const value = this.form.getRawValue();
    const payload = {
      corporateName: (value.corporateName ?? '').trim(),
      tradeName: value.tradeName?.trim() || null,
      cnpj: (value.cnpj ?? '').trim(),
      phone: value.phone?.trim() || null,
      email: value.email?.trim() || null,
      address: value.address?.trim() || null,
      city: value.city?.trim() || null,
      state: value.state?.trim().toUpperCase() || null,
    };
    const editing = this.editing();
    this.saving.set(true);
    this.formError.set('');
    const request = editing
      ? this.http.put<Supplier>(`/api/suppliers/${editing.id}`, payload)
      : this.http.post<Supplier>('/api/suppliers', payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.editing.set(null);
        this.toast.success(editing ? 'Fornecedor atualizado.' : 'Fornecedor cadastrado com sucesso.');
        this.load();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error, 'Não foi possível salvar o fornecedor.'));
      },
    });
  }

  async toggle(supplier: Supplier) {
    const activate = !supplier.active;
    const confirmed = await this.confirm.ask({
      title: activate ? 'Reativar fornecedor' : 'Inativar fornecedor',
      message: activate
        ? `O fornecedor "${supplier.corporateName}" voltará a ficar disponível nas movimentações.`
        : `O fornecedor "${supplier.corporateName}" ficará inativo e não poderá ser usado em novas entradas.`,
      confirmLabel: activate ? 'Reativar' : 'Inativar',
      danger: !activate,
    });
    if (!confirmed) return;
    this.http.patch(`/api/suppliers/${supplier.id}/status?active=${activate}`, {}).subscribe({
      next: () => {
        this.toast.success(activate ? 'Fornecedor reativado.' : 'Fornecedor inativado.');
        this.load();
      },
      error: (error) => this.toast.error(apiError(error, 'Não foi possível alterar o status do fornecedor.')),
    });
  }
}
