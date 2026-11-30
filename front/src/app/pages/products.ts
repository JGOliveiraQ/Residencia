import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Category, PageResponse, Product } from '../core/models';
import { ConfirmService, ToastService, apiError, fmtMoney, fmtNumber, unitLabel } from '../core/ui';
import { DrawerComponent } from '../shared/drawer';
import { IconComponent } from '../shared/icon';

const UNITS = ['UN', 'SC', 'KG', 'G', 'M', 'M2', 'M3', 'CX', 'PC', 'RL', 'BARRA'];

@Component({
  selector: 'app-products',
  imports: [ReactiveFormsModule, RouterLink, DrawerComponent, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Produtos</h1>
        <p>Gerencie itens, preços e níveis de estoque.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="17" /> Atualizar
        </button>
        <button type="button" class="btn btn--primary" (click)="openForm()">
          <app-icon name="plus" [size]="18" /> Novo produto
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

    <div class="stat-strip">
      <div class="stat-strip-item">
        <span class="stat-strip-icon"><app-icon name="box" [size]="18" /></span>
        <div><span>Total de produtos</span><strong>{{ fmtNumber(products().length) }}</strong></div>
      </div>
      <div class="stat-strip-item">
        <span class="stat-strip-icon stat-strip-icon--green"><app-icon name="circle-check" [size]="18" /></span>
        <div><span>Ativos</span><strong>{{ fmtNumber(activeCount()) }}</strong></div>
      </div>
      <div class="stat-strip-item">
        <span class="stat-strip-icon stat-strip-icon--amber"><app-icon name="alert" [size]="18" /></span>
        <div><span>Estoque baixo</span><strong>{{ fmtNumber(lowAllCount()) }}</strong></div>
      </div>
      <div class="stat-strip-item">
        <span class="stat-strip-icon stat-strip-icon--red"><app-icon name="circle-x" [size]="18" /></span>
        <div><span>Sem estoque</span><strong>{{ fmtNumber(outCount()) }}</strong></div>
      </div>
    </div>

    <section class="panel">
      <div class="toolbar">
        <div class="search-box">
          <app-icon name="search" [size]="18" />
          <input
            type="search"
            placeholder="Buscar por nome, SKU, marca ou categoria..."
            [value]="search()"
            (input)="search.set($any($event.target).value)"
            aria-label="Buscar produtos"
          />
        </div>
        <div class="toolbar-filters">
          <label class="select-inline">
            <app-icon name="filter" [size]="16" />
            <select [value]="status()" (change)="status.set($any($event.target).value)" aria-label="Filtrar por status">
              <option value="all">Todos os status</option>
              <option value="active">Ativos</option>
              <option value="low">Estoque baixo</option>
              <option value="out">Sem estoque</option>
              <option value="inactive">Inativos</option>
            </select>
          </label>
          <label class="select-inline">
            <app-icon name="tag" [size]="16" />
            <select [value]="categoryFilter()" (change)="categoryFilter.set($any($event.target).value)" aria-label="Filtrar por categoria">
              <option value="all">Todas as categorias</option>
              @for (category of categories(); track category.id) {
                <option [value]="category.id">{{ category.name }}</option>
              }
            </select>
          </label>
        </div>
      </div>

      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Produto</th>
              <th>Categoria</th>
              <th>Estoque</th>
              <th>Preço de venda</th>
              <th>Status</th>
              <th class="th-actions">Ações</th>
            </tr>
          </thead>
          <tbody>
            @if (loading()) {
              @for (i of [1, 2, 3, 4, 5]; track i) {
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
              @for (product of filtered(); track product.id) {
                <tr [class.row--muted]="!product.active">
                  <td>
                    <div class="cell">
                      <span class="cell-avatar" [class.cell-avatar--muted]="!product.active"><app-icon name="box" [size]="18" /></span>
                      <div class="cell-copy">
                        <strong>{{ product.name }}</strong>
                        <small>{{ product.sku }}@if (product.brand) { · {{ product.brand }} }</small>
                      </div>
                    </div>
                  </td>
                  <td><span class="chip chip--neutral">{{ product.categoryName }}</span></td>
                  <td>
                    <div class="stock-cell">
                      <div class="stock-line">
                        <strong [class.text-danger]="stockState(product) === 'out'" [class.text-amber]="stockState(product) === 'low'">{{ fmtNumber(product.currentStock) }} {{ product.unit }}</strong>
                        <small>mín. {{ fmtNumber(product.minimumStock) }}</small>
                      </div>
                      <div class="mini-bar" [class.mini-bar--danger]="stockState(product) === 'out'" [class.mini-bar--amber]="stockState(product) === 'low'">
                        <span [style.width.%]="stockPercent(product)"></span>
                      </div>
                    </div>
                  </td>
                  <td><strong class="price">{{ fmtMoney(product.salePrice) }}</strong></td>
                  <td><span class="chip" [class.chip--success]="product.active" [class.chip--neutral]="!product.active">{{ product.active ? 'Ativo' : 'Inativo' }}</span></td>
                  <td>
                    <div class="row-actions">
                      <button type="button" class="icon-btn" title="Editar produto" aria-label="Editar produto" (click)="openForm(product)">
                        <app-icon name="pencil" [size]="16" />
                      </button>
                      <button type="button" class="icon-btn" [class.icon-btn--danger]="product.active" [title]="product.active ? 'Inativar produto' : 'Reativar produto'" [attr.aria-label]="product.active ? 'Inativar produto' : 'Reativar produto'" (click)="toggle(product)">
                        <app-icon name="power" [size]="16" />
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6">
                    <div class="empty">
                      <span class="empty-icon"><app-icon name="box" [size]="26" /></span>
                      <strong>Nenhum produto encontrado</strong>
                      <p>{{ products().length ? 'Ajuste os filtros ou a busca para encontrar o que procura.' : 'Cadastre o primeiro produto do seu catálogo.' }}</p>
                      @if (!products().length) {
                        <button type="button" class="btn btn--primary btn--sm" (click)="openForm()">
                          <app-icon name="plus" [size]="16" /> Cadastrar produto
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
        <span>Mostrando {{ fmtNumber(filtered().length) }} de {{ fmtNumber(products().length) }} produtos</span>
        <span class="table-foot-hint">Estoque atualizado por movimentações</span>
      </div>
    </section>

    @if (drawerOpen()) {
      <app-drawer [title]="editing() ? 'Editar produto' : 'Novo produto'" [subtitle]="editing() ? 'Atualize as informações do item.' : 'Cadastre um novo item no catálogo.'" (close)="closeForm()">
        <form id="product-form" [formGroup]="form" (ngSubmit)="save()" class="form" novalidate>
          <div class="form-section">
            <h3>Identificação</h3>
            <div class="form-grid">
              <label class="field">
                <span>SKU <b>*</b></span>
                <input formControlName="sku" placeholder="Ex.: CIM-001" maxlength="60" />
                @if (invalid('sku')) {
                  <small class="field-error">Informe o código SKU.</small>
                }
              </label>
              <label class="field">
                <span>Unidade <b>*</b></span>
                <select formControlName="unit">
                  @for (unit of units; track unit) {
                    <option [value]="unit">{{ unit }} — {{ unitLabel(unit) }}</option>
                  }
                </select>
              </label>
              <label class="field field--full">
                <span>Nome do produto <b>*</b></span>
                <input formControlName="name" placeholder="Ex.: Cimento CP II 50kg" maxlength="180" />
                @if (invalid('name')) {
                  <small class="field-error">Informe o nome do produto.</small>
                }
              </label>
              <label class="field">
                <span>Categoria <b>*</b></span>
                <select formControlName="categoryId">
                  <option value="">Selecione uma categoria</option>
                  @for (category of activeCategories(); track category.id) {
                    <option [value]="category.id">{{ category.name }}</option>
                  }
                </select>
                @if (!activeCategories().length) {
                  <small class="field-hint">Nenhuma categoria ativa. <a routerLink="/categories" (click)="closeForm()">Cadastre uma categoria</a>.</small>
                } @else if (invalid('categoryId')) {
                  <small class="field-error">Selecione a categoria.</small>
                }
              </label>
              <label class="field">
                <span>Marca</span>
                <input formControlName="brand" placeholder="Opcional" />
              </label>
              <label class="field field--full">
                <span>Descrição</span>
                <textarea formControlName="description" rows="3" placeholder="Detalhes adicionais sobre o produto (opcional)."></textarea>
              </label>
            </div>
          </div>

          <div class="form-section">
            <h3>Precificação</h3>
            <div class="form-grid">
              <label class="field">
                <span>Preço de custo (R$) <b>*</b></span>
                <input type="number" formControlName="costPrice" min="0" step="0.01" placeholder="0,00" />
                @if (invalid('costPrice')) {
                  <small class="field-error">Informe um valor válido.</small>
                }
              </label>
              <label class="field">
                <span>Preço de venda (R$) <b>*</b></span>
                <input type="number" formControlName="salePrice" min="0" step="0.01" placeholder="0,00" />
                @if (invalid('salePrice')) {
                  <small class="field-error">Informe um valor válido.</small>
                }
              </label>
            </div>
          </div>

          <div class="form-section">
            <h3>Controle de estoque</h3>
            <div class="form-grid">
              <label class="field">
                <span>Estoque mínimo <b>*</b></span>
                <input type="number" formControlName="minimumStock" min="0" step="0.01" placeholder="0,00" />
                @if (invalid('minimumStock')) {
                  <small class="field-error">Informe o estoque mínimo.</small>
                }
              </label>
              <div class="form-note">
                <app-icon name="info" [size]="18" />
                <span>O estoque atual não é editado aqui. Use as movimentações de entrada, saída e ajuste.</span>
              </div>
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
          <button type="submit" form="product-form" class="btn btn--primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner spinner--sm"></span> Salvando... } @else { {{ editing() ? 'Salvar alterações' : 'Cadastrar produto' }} }
          </button>
        </div>
      </app-drawer>
    }
  `,
})
export class ProductsPage implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly search = signal('');
  readonly status = signal('all');
  readonly categoryFilter = signal('all');
  readonly drawerOpen = signal(false);
  readonly editing = signal<Product | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');

  readonly units = UNITS;
  readonly unitLabel = unitLabel;
  readonly fmtMoney = fmtMoney;
  readonly fmtNumber = fmtNumber;

  private loaded = false;
  private pendingNew = false;

  readonly form = this.fb.group({
    sku: ['', Validators.required],
    name: ['', Validators.required],
    categoryId: ['' as string | number, Validators.required],
    brand: [''],
    description: [''],
    unit: ['UN', Validators.required],
    costPrice: [0, [Validators.required, Validators.min(0)]],
    salePrice: [0, [Validators.required, Validators.min(0)]],
    minimumStock: [0, [Validators.required, Validators.min(0)]],
  });

  readonly activeCategories = computed(() => this.categories().filter((category) => category.active));
  readonly activeCount = computed(() => this.products().filter((product) => product.active).length);
  readonly lowAllCount = computed(() => this.products().filter((product) => product.active && Number(product.currentStock) <= Number(product.minimumStock)).length);
  readonly outCount = computed(() => this.products().filter((product) => product.active && Number(product.currentStock) === 0).length);

  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    const status = this.status();
    const category = this.categoryFilter();
    return this.products().filter((product) => {
      if (status === 'active' && !product.active) return false;
      if (status === 'inactive' && product.active) return false;
      if (status === 'low' && !(product.active && Number(product.currentStock) <= Number(product.minimumStock))) return false;
      if (status === 'out' && !(product.active && Number(product.currentStock) === 0)) return false;
      if (category !== 'all' && product.categoryId !== Number(category)) return false;
      if (!query) return true;
      return [product.name, product.sku, product.brand ?? '', product.categoryName].join(' ').toLowerCase().includes(query);
    });
  });

  ngOnInit() {
    this.route.queryParamMap.subscribe((params) => {
      this.pendingNew = params.get('novo') === '1';
      if (params.get('filtro') === 'baixo') this.status.set('low');
      if (this.loaded && this.pendingNew) this.openForm();
    });
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      products: this.http.get<PageResponse<Product>>('/api/products?size=500&sort=name,asc'),
      categories: this.http.get<Category[]>('/api/categories'),
    }).subscribe({
      next: ({ products, categories }) => {
        this.products.set(products.content ?? []);
        this.categories.set(categories ?? []);
        this.loading.set(false);
        this.loaded = true;
        if (this.pendingNew) {
          this.pendingNew = false;
          this.openForm();
        }
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiError(error, 'Não foi possível carregar os produtos.'));
      },
    });
  }

  openForm(product?: Product) {
    this.editing.set(product ?? null);
    this.formError.set('');
    this.form.reset({
      sku: product?.sku ?? '',
      name: product?.name ?? '',
      categoryId: product?.categoryId ?? this.activeCategories()[0]?.id ?? '',
      brand: product?.brand ?? '',
      description: product?.description ?? '',
      unit: product?.unit ?? 'UN',
      costPrice: product ? Number(product.costPrice) : 0,
      salePrice: product ? Number(product.salePrice) : 0,
      minimumStock: product ? Number(product.minimumStock) : 0,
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
    const payload = {
      sku: (value.sku ?? '').trim(),
      name: (value.name ?? '').trim(),
      description: value.description?.trim() || null,
      brand: value.brand?.trim() || null,
      unit: value.unit,
      costPrice: Number(value.costPrice),
      salePrice: Number(value.salePrice),
      minimumStock: Number(value.minimumStock),
      categoryId: Number(value.categoryId),
    };
    const editing = this.editing();
    this.saving.set(true);
    this.formError.set('');
    const request = editing
      ? this.http.put<Product>(`/api/products/${editing.id}`, payload)
      : this.http.post<Product>('/api/products', payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.editing.set(null);
        this.toast.success(editing ? 'Produto atualizado com sucesso.' : 'Produto cadastrado com sucesso.');
        this.load();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error, 'Não foi possível salvar o produto.'));
      },
    });
  }

  async toggle(product: Product) {
    const activate = !product.active;
    const confirmed = await this.confirm.ask({
      title: activate ? 'Reativar produto' : 'Inativar produto',
      message: activate
        ? `O produto "${product.name}" voltará a ficar disponível para movimentações.`
        : `O produto "${product.name}" deixará de aparecer nas operações de estoque.`,
      confirmLabel: activate ? 'Reativar' : 'Inativar',
      danger: !activate,
    });
    if (!confirmed) return;
    this.http.patch(`/api/products/${product.id}/status?active=${activate}`, {}).subscribe({
      next: () => {
        this.toast.success(activate ? 'Produto reativado.' : 'Produto inativado.');
        this.load();
      },
      error: (error) => this.toast.error(apiError(error, 'Não foi possível alterar o status do produto.')),
    });
  }

  stockState(product: Product): 'ok' | 'low' | 'out' {
    const current = Number(product.currentStock);
    if (current === 0) return 'out';
    if (current <= Number(product.minimumStock)) return 'low';
    return 'ok';
  }

  stockPercent(product: Product): number {
    const target = Math.max(Number(product.minimumStock) * 2, 1);
    return Math.min(100, Math.max(0, (Number(product.currentStock) / target) * 100));
  }
}
