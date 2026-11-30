import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Movement, PageResponse, Product, Supplier } from '../core/models';
import { Session } from '../core/session';
import { ToastService, apiError, fmtDate, fmtMoney, fmtNumber, movementLabel, reasonLabel } from '../core/ui';
import { DrawerComponent } from '../shared/drawer';
import { IconComponent } from '../shared/icon';

type MovementFilter = 'all' | 'ENTRY' | 'EXIT' | 'ADJUSTMENT';

@Component({
  selector: 'app-movements',
  imports: [ReactiveFormsModule, RouterLink, DrawerComponent, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Movimentações</h1>
        <p>Registre entradas, saídas e ajustes com total rastreabilidade.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="17" /> Atualizar
        </button>
        <button type="button" class="btn btn--primary" (click)="openForm()">
          <app-icon name="plus" [size]="18" /> Nova movimentação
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
            placeholder="Buscar por produto, descrição ou motivo..."
            [value]="search()"
            (input)="search.set($any($event.target).value)"
            aria-label="Buscar movimentações"
          />
        </div>
        <div class="movement-tabs" role="tablist" aria-label="Filtrar movimentações">
          <button type="button" class="movement-tab" [class.active]="filter() === 'all'" (click)="filter.set('all')">
            Todas <span>{{ fmtNumber(counts().all) }}</span>
          </button>
          <button type="button" class="movement-tab" [class.active]="filter() === 'ENTRY'" (click)="filter.set('ENTRY')">
            Entradas <span>{{ fmtNumber(counts().ENTRY) }}</span>
          </button>
          <button type="button" class="movement-tab" [class.active]="filter() === 'EXIT'" (click)="filter.set('EXIT')">
            Saídas <span>{{ fmtNumber(counts().EXIT) }}</span>
          </button>
          <button type="button" class="movement-tab" [class.active]="filter() === 'ADJUSTMENT'" (click)="filter.set('ADJUSTMENT')">
            Ajustes <span>{{ fmtNumber(counts().ADJUSTMENT) }}</span>
          </button>
        </div>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Produto</th>
              <th>Quantidade</th>
              <th>Descrição / motivo</th>
              <th>Data</th>
              <th class="th-actions">Detalhes</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              @for (i of [1, 2, 3, 4]; track i) {
                <tr class="skeleton-row">
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td><div class="cell"><span class="skeleton skeleton--avatar"></span><div class="cell-copy"><span class="skeleton skeleton--line"></span><span class="skeleton skeleton--line short"></span></div></div></td>
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td><span class="skeleton skeleton--line"></span></td>
                  <td><span class="skeleton skeleton--line short"></span></td>
                  <td></td>
                </tr>
              }
            } @else {
              @for (movement of filtered(); track movement.id) {
                <tr>
                  <td>
                    <span class="movement-type" [class.movement-type--entry]="movement.type === 'ENTRY'" [class.movement-type--exit]="movement.type === 'EXIT'" [class.movement-type--adjust]="movement.type === 'ADJUSTMENT'">
                      <app-icon [name]="movement.type === 'ENTRY' ? 'arrow-down' : movement.type === 'EXIT' ? 'arrow-up' : 'refresh'" [size]="14" />
                      {{ movementLabel(movement.type) }}
                    </span>
                  </td>
                  <td>
                    <div class="cell">
                      <span class="cell-avatar" [class.cell-avatar--green]="movement.type === 'ENTRY'" [class.cell-avatar--red]="movement.type === 'EXIT'" [class.cell-avatar--amber]="movement.type === 'ADJUSTMENT'"><app-icon name="box" [size]="17" /></span>
                      <div class="cell-copy">
                        <strong>{{ movement.items[0]?.name || 'Sem item' }}</strong>
                        <small>
                          {{ movement.items[0]?.sku }}
                          @if (movement.items.length > 1) { · +{{ movement.items.length - 1 }} {{ movement.items.length - 1 === 1 ? 'item' : 'itens' }} }
                        </small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div class="quantity-cell">
                      <strong>{{ fmtNumber(movement.items[0]?.quantity) }}</strong>
                      <small>saldo: {{ fmtNumber(movement.items[0]?.resultingStock) }}</small>
                    </div>
                  </td>
                  <td>
                    <div class="description-cell">
                      <span>{{ movement.description || reasonLabel(movement.reason) }}</span>
                      @if (movement.description && movement.reason) {
                        <small>{{ reasonLabel(movement.reason) }}</small>
                      }
                    </div>
                  </td>
                  <td><span class="date-cell">{{ fmtDate(movement.createdAt) }}</span></td>
                  <td>
                    <button type="button" class="icon-btn" title="Ver detalhes" aria-label="Ver detalhes" (click)="detail.set(movement)">
                      <app-icon name="chevron-right" [size]="17" />
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6">
                    <div class="empty">
                      <span class="empty-icon"><app-icon name="exchange" [size]="26" /></span>
                      <strong>Nenhuma movimentação encontrada</strong>
                      <p>{{ movements().length ? 'Ajuste o filtro ou a busca.' : 'Registre a primeira entrada ou saída do estoque.' }}</p>
                      @if (!movements().length) {
                        <button type="button" class="btn btn--primary btn--sm" (click)="openForm()">
                          <app-icon name="plus" [size]="16" /> Nova movimentação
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
        <span>Mostrando {{ fmtNumber(filtered().length) }} de {{ fmtNumber(movements().length) }} movimentações</span>
        <span class="table-foot-hint">Ordenadas da mais recente para a mais antiga</span>
      </div>
    </section>

    @if (drawerOpen()) {
      <app-drawer title="Nova movimentação" subtitle="Escolha o tipo e informe os dados do estoque." (close)="closeForm()">
        <form id="movement-form" [formGroup]="form" (ngSubmit)="save()" class="form" novalidate>
          <div class="type-switch">
            <button type="button" class="type-option type-option--entry" [class.active]="type === 'ENTRY'" (click)="setType('ENTRY')">
              <span class="type-option-icon"><app-icon name="arrow-down" [size]="19" /></span>
              <span><strong>Entrada</strong><small>Compra ou recebimento</small></span>
            </button>
            <button type="button" class="type-option type-option--exit" [class.active]="type === 'EXIT'" (click)="setType('EXIT')">
              <span class="type-option-icon"><app-icon name="arrow-up" [size]="19" /></span>
              <span><strong>Saída</strong><small>Venda ou consumo</small></span>
            </button>
            <button
              type="button"
              class="type-option type-option--adjust"
              [class.active]="type === 'ADJUSTMENT'"
              [disabled]="!session.isAdmin()"
              [title]="session.isAdmin() ? 'Ajuste de inventário' : 'Ajustes são exclusivos para administradores'"
              (click)="setType('ADJUSTMENT')"
            >
              <span class="type-option-icon"><app-icon name="refresh" [size]="19" /></span>
              <span><strong>Ajuste</strong><small>Correção de inventário</small></span>
            </button>
          </div>

          @if (!products().length) {
            <div class="alert alert--warning">
              <app-icon name="alert" [size]="18" />
              <span>Nenhum produto cadastrado. Cadastre um produto antes de movimentar o estoque.</span>
              <a class="btn btn--sm btn--ghost" routerLink="/products" [queryParams]="{ novo: 1 }" (click)="closeForm()">Cadastrar</a>
            </div>
          }

          <div class="form-section">
            <h3>Itens da movimentação</h3>
            <div class="form-grid">
              <label class="field field--full">
                <span>Produto <b>*</b></span>
                <select formControlName="productId">
                  <option value="">Selecione um produto</option>
                  @for (product of products(); track product.id) {
                    <option [value]="product.id">{{ product.sku }} — {{ product.name }} ({{ fmtNumber(product.currentStock) }} {{ product.unit }})</option>
                  }
                </select>
                @if (invalid('productId')) {
                  <small class="field-error">Selecione o produto.</small>
                }
              </label>

              <label class="field">
                <span>Quantidade <b>*</b></span>
                <input type="number" formControlName="quantity" min="0.01" step="0.01" placeholder="0,00" />
                @if (invalid('quantity')) {
                  <small class="field-error">Informe uma quantidade maior que zero.</small>
                }
              </label>

              @if (type === 'ENTRY') {
                <label class="field">
                  <span>Custo unitário (R$) <b>*</b></span>
                  <input type="number" formControlName="unitCost" min="0" step="0.01" placeholder="0,00" />
                  @if (invalid('unitCost')) {
                    <small class="field-error">Informe o custo unitário da entrada.</small>
                  }
                </label>
                <label class="field field--full">
                  <span>Fornecedor</span>
                  <select formControlName="supplierId">
                    <option value="">Nenhum fornecedor</option>
                    @for (supplier of activeSuppliers(); track supplier.id) {
                      <option [value]="supplier.id">{{ supplier.corporateName }}</option>
                    }
                  </select>
                </label>
              }

              @if (type === 'EXIT') {
                <label class="field field--full">
                  <span>Motivo da saída <b>*</b></span>
                  <select formControlName="reason">
                    @for (reason of reasons; track reason.value) {
                      <option [value]="reason.value">{{ reason.label }}</option>
                    }
                  </select>
                </label>
              }

              @if (type === 'ADJUSTMENT') {
                <label class="field field--full">
                  <span>Direção do ajuste <b>*</b></span>
                  <select formControlName="adjustmentDirection">
                    <option value="INCREASE">Acréscimo de estoque</option>
                    <option value="DECREASE">Decréscimo de estoque</option>
                  </select>
                </label>
              }

              <label class="field field--full">
                <span>Descrição / justificativa @if (type === 'ADJUSTMENT' || (type === 'EXIT' && form.controls.reason.value === 'OTHER')) { <b>*</b> }</span>
                <textarea formControlName="description" rows="3" [placeholder]="type === 'ADJUSTMENT' ? 'Descreva o motivo do ajuste (obrigatório).' : 'Informações adicionais sobre a movimentação (opcional).'"></textarea>
              </label>
            </div>

            @if (selectedProduct(); as product) {
              <div class="movement-preview">
                <div>
                  <span>Estoque atual</span>
                  <strong>{{ fmtNumber(product.currentStock) }} {{ product.unit }}</strong>
                </div>
                <app-icon name="arrow-right" [size]="18" />
                <div>
                  <span>Após a movimentação</span>
                  <strong [class.text-danger]="previewStock() < 0">{{ fmtNumber(previewStock()) }} {{ product.unit }}</strong>
                </div>
                @if (previewStock() < 0) {
                  <span class="chip chip--danger">Estoque insuficiente</span>
                }
              </div>
            }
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
          <button type="submit" form="movement-form" class="btn btn--primary" [disabled]="saving() || !products().length">
            @if (saving()) { <span class="spinner spinner--sm"></span> Registrando... } @else { Registrar movimentação }
          </button>
        </div>
      </app-drawer>
    }

    @if (detail(); as movement) {
      <app-drawer title="Detalhes da movimentação" [subtitle]="movementLabel(movement.type) + ' · ' + fmtDate(movement.createdAt)" (close)="detail.set(null)">
        <div class="detail-summary">
          <div class="detail-type">
            <span class="movement-type" [class.movement-type--entry]="movement.type === 'ENTRY'" [class.movement-type--exit]="movement.type === 'EXIT'" [class.movement-type--adjust]="movement.type === 'ADJUSTMENT'">
              <app-icon [name]="movement.type === 'ENTRY' ? 'arrow-down' : movement.type === 'EXIT' ? 'arrow-up' : 'refresh'" [size]="15" />
              {{ movementLabel(movement.type) }}
            </span>
            <span class="muted">#{{ movement.id }}</span>
          </div>
          <div class="detail-row">
            <span>Descrição</span>
            <strong>{{ movement.description || 'Sem descrição informada' }}</strong>
          </div>
          @if (movement.reason) {
            <div class="detail-row">
              <span>Motivo</span>
              <strong>{{ reasonLabel(movement.reason) }}</strong>
            </div>
          }
          <div class="detail-row">
            <span>Data e hora</span>
            <strong>{{ fmtDate(movement.createdAt) }}</strong>
          </div>
        </div>

        <div class="table-wrap">
          <table class="table table--compact">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Qtd.</th>
                <th>Anterior</th>
                <th>Resultante</th>
                <th>Custo</th>
              </tr>
            </thead>
            <tbody>
              @for (item of movement.items; track item.productId) {
                <tr>
                  <td>
                    <div class="cell-copy">
                      <strong>{{ item.name }}</strong>
                      <small>{{ item.sku }}</small>
                    </div>
                  </td>
                  <td>{{ fmtNumber(item.quantity) }}</td>
                  <td>{{ fmtNumber(item.previousStock) }}</td>
                  <td><strong>{{ fmtNumber(item.resultingStock) }}</strong></td>
                  <td>{{ item.unitCost != null ? fmtMoney(item.unitCost) : '—' }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <div drawer-footer class="drawer-actions">
          <button type="button" class="btn btn--ghost" (click)="detail.set(null)">Fechar</button>
        </div>
      </app-drawer>
    }
  `,
})
export class MovementsPage implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  readonly session = inject(Session);

  readonly movements = signal<Movement[]>([]);
  readonly products = signal<Product[]>([]);
  readonly suppliers = signal<Supplier[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly filter = signal<MovementFilter>('all');
  readonly drawerOpen = signal(false);
  readonly detail = signal<Movement | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');

  readonly fmtNumber = fmtNumber;
  readonly fmtDate = fmtDate;
  readonly fmtMoney = fmtMoney;
  readonly movementLabel = movementLabel;
  readonly reasonLabel = reasonLabel;
  readonly reasons = [
    { value: 'SALE', label: 'Venda' },
    { value: 'INTERNAL_USE', label: 'Uso interno' },
    { value: 'LOSS', label: 'Perda' },
    { value: 'RETURN_TO_SUPPLIER', label: 'Devolução ao fornecedor' },
    { value: 'OTHER', label: 'Outro (descreva)' },
  ];

  readonly form = this.fb.group({
    type: ['ENTRY', Validators.required],
    productId: ['' as string | number, Validators.required],
    quantity: [1, [Validators.required, Validators.min(0.01)]],
    unitCost: [null as number | null],
    reason: ['SALE'],
    adjustmentDirection: ['INCREASE'],
    supplierId: [''],
    description: [''],
  });

  private loaded = false;
  private pendingNew = false;

  readonly activeSuppliers = computed(() => this.suppliers().filter((supplier) => supplier.active));
  readonly counts = computed(() => {
    const list = this.movements();
    return {
      all: list.length,
      ENTRY: list.filter((movement) => movement.type === 'ENTRY').length,
      EXIT: list.filter((movement) => movement.type === 'EXIT').length,
      ADJUSTMENT: list.filter((movement) => movement.type === 'ADJUSTMENT').length,
    };
  });
  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const filter = this.filter();
    return this.movements().filter((movement) => {
      if (filter !== 'all' && movement.type !== filter) return false;
      if (!query) return true;
      const text = [
        movement.description ?? '',
        movement.reason ?? '',
        ...movement.items.flatMap((item) => [item.name, item.sku]),
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(query);
    });
  });

  get type(): 'ENTRY' | 'EXIT' | 'ADJUSTMENT' {
    return this.form.controls.type.value as 'ENTRY' | 'EXIT' | 'ADJUSTMENT';
  }

  ngOnInit() {
    this.route.queryParamMap.subscribe((params) => {
      this.pendingNew = params.get('nova') === '1';
      if (this.loaded && this.pendingNew) this.openForm();
    });
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      movements: this.http.get<Movement[]>('/api/stock-movements'),
      products: this.http.get<PageResponse<Product>>('/api/products?size=500&sort=name,asc'),
      suppliers: this.http.get<Supplier[]>('/api/suppliers'),
    }).subscribe({
      next: ({ movements, products, suppliers }) => {
        this.movements.set(movements ?? []);
        this.products.set((products.content ?? []).filter((product) => product.active));
        this.suppliers.set(suppliers ?? []);
        this.loading.set(false);
        this.loaded = true;
        if (this.pendingNew) {
          this.pendingNew = false;
          this.openForm();
        }
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiError(error, 'Não foi possível carregar as movimentações.'));
      },
    });
  }

  openForm() {
    this.formError.set('');
    this.form.reset({
      type: 'ENTRY',
      productId: this.products()[0]?.id ?? '',
      quantity: 1,
      unitCost: null,
      reason: 'SALE',
      adjustmentDirection: 'INCREASE',
      supplierId: '',
      description: '',
    });
    this.drawerOpen.set(true);
  }

  closeForm() {
    if (this.saving()) return;
    this.drawerOpen.set(false);
  }

  setType(type: 'ENTRY' | 'EXIT' | 'ADJUSTMENT') {
    if (type === 'ADJUSTMENT' && !this.session.isAdmin()) return;
    this.form.controls.type.setValue(type);
    this.formError.set('');
  }

  invalid(control: string): boolean {
    const field = this.form.get(control);
    return !!field && field.invalid && (field.touched || field.dirty);
  }

  selectedProduct(): Product | undefined {
    const id = Number(this.form.controls.productId.value);
    return this.products().find((product) => product.id === id);
  }

  previewStock(): number {
    const product = this.selectedProduct();
    if (!product) return 0;
    const quantity = Number(this.form.controls.quantity.value) || 0;
    if (this.type === 'ENTRY') return Number(product.currentStock) + quantity;
    if (this.type === 'EXIT') return Number(product.currentStock) - quantity;
    const direction = this.form.controls.adjustmentDirection.value;
    return direction === 'INCREASE' ? Number(product.currentStock) + quantity : Number(product.currentStock) - quantity;
  }

  save() {
    const value = this.form.getRawValue();
    const product = this.selectedProduct();
    const quantity = Number(value.quantity);
    this.formError.set('');

    if (!product) {
      this.formError.set('Selecione um produto válido.');
      return;
    }
    if (!quantity || quantity <= 0) {
      this.formError.set('Informe uma quantidade maior que zero.');
      return;
    }
    if (this.type === 'ENTRY' && (value.unitCost === null || value.unitCost === undefined || Number(value.unitCost) < 0)) {
      this.formError.set('Informe o custo unitário da entrada.');
      return;
    }
    if (this.type === 'EXIT' && !value.reason) {
      this.formError.set('Selecione o motivo da saída.');
      return;
    }
    if (this.type === 'EXIT' && value.reason === 'OTHER' && !value.description?.trim()) {
      this.formError.set('Descreva o motivo da saída.');
      return;
    }
    if (this.type === 'ADJUSTMENT' && !value.description?.trim()) {
      this.formError.set('A justificativa do ajuste é obrigatória.');
      return;
    }
    if (this.previewStock() < 0) {
      this.formError.set('Estoque insuficiente para realizar esta movimentação.');
      return;
    }

    const item: Record<string, unknown> = {
      productId: product.id,
      quantity,
    };
    if (this.type === 'ENTRY') item['unitCost'] = Number(value.unitCost);
    if (this.type === 'ADJUSTMENT') item['adjustmentDirection'] = value.adjustmentDirection;

    const payload: Record<string, unknown> = {
      description: value.description?.trim() || null,
      reason: this.type === 'EXIT' ? value.reason : null,
      supplierId: this.type === 'ENTRY' && value.supplierId ? Number(value.supplierId) : null,
      items: [item],
    };

    const path = this.type === 'ENTRY' ? 'entries' : this.type === 'EXIT' ? 'exits' : 'adjustments';
    this.saving.set(true);
    this.http.post(`/api/stock-movements/${path}`, payload).subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.toast.success(`${this.movementLabel(this.type)} registrada com sucesso.`);
        this.load();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error, 'Não foi possível registrar a movimentação.'));
      },
    });
  }
}
