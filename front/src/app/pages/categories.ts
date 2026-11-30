import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { Category, PageResponse, Product } from '../core/models';
import { ConfirmService, ToastService, apiError, fmtNumber } from '../core/ui';
import { DrawerComponent } from '../shared/drawer';
import { IconComponent } from '../shared/icon';

@Component({
  selector: 'app-categories',
  imports: [ReactiveFormsModule, DrawerComponent, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Categorias</h1>
        <p>Agrupe produtos por tipo e mantenha o catálogo organizado.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="17" /> Atualizar
        </button>
        <button type="button" class="btn btn--primary" (click)="openForm()">
          <app-icon name="plus" [size]="18" /> Nova categoria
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
            placeholder="Buscar categorias..."
            [value]="search()"
            (input)="search.set($any($event.target).value)"
            aria-label="Buscar categorias"
          />
        </div>
        <div class="toolbar-meta">
          <span class="chip chip--neutral">{{ fmtNumber(activeCount()) }} ativas</span>
          <span class="chip chip--neutral">{{ fmtNumber(categories().length) }} no total</span>
        </div>
      </div>

      @if (loading()) {
        <div class="category-grid">
          @for (i of [1, 2, 3, 4]; track i) {
            <div class="category-card">
              <span class="skeleton skeleton--avatar"></span>
              <span class="skeleton skeleton--line"></span>
              <span class="skeleton skeleton--line short"></span>
            </div>
          }
        </div>
      } @else if (filtered().length === 0) {
        <div class="empty">
          <span class="empty-icon"><app-icon name="tag" [size]="26" /></span>
          <strong>Nenhuma categoria encontrada</strong>
          <p>{{ categories().length ? 'Tente outra busca.' : 'Crie categorias para classificar os produtos do estoque.' }}</p>
          @if (!categories().length) {
            <button type="button" class="btn btn--primary btn--sm" (click)="openForm()">
              <app-icon name="plus" [size]="16" /> Criar categoria
            </button>
          }
        </div>
      } @else {
        <div class="category-grid">
          @for (category of filtered(); track category.id) {
            <article class="category-card" [class.category-card--inactive]="!category.active">
              <div class="category-head">
                <span class="category-icon"><app-icon name="tag" [size]="20" /></span>
                <div class="row-actions">
                  <button type="button" class="icon-btn" title="Editar categoria" aria-label="Editar categoria" (click)="openForm(category)">
                    <app-icon name="pencil" [size]="16" />
                  </button>
                  <button type="button" class="icon-btn" [class.icon-btn--danger]="category.active" [title]="category.active ? 'Inativar categoria' : 'Reativar categoria'" [attr.aria-label]="category.active ? 'Inativar categoria' : 'Reativar categoria'" (click)="toggle(category)">
                    <app-icon name="power" [size]="16" />
                  </button>
                </div>
              </div>
              <h3>{{ category.name }}</h3>
              <p>{{ category.description || 'Sem descrição cadastrada.' }}</p>
              <div class="category-foot">
                <span class="chip" [class.chip--success]="category.active" [class.chip--neutral]="!category.active">{{ category.active ? 'Ativa' : 'Inativa' }}</span>
                <span class="category-count"><app-icon name="box" [size]="15" /> {{ fmtNumber(productCount(category.id)) }} {{ productCount(category.id) === 1 ? 'produto' : 'produtos' }}</span>
              </div>
            </article>
          }
        </div>
      }
    </section>

    @if (drawerOpen()) {
      <app-drawer [title]="editing() ? 'Editar categoria' : 'Nova categoria'" [subtitle]="editing() ? 'Atualize os dados da categoria.' : 'Crie uma categoria para organizar o catálogo.'" (close)="closeForm()">
        <form id="category-form" [formGroup]="form" (ngSubmit)="save()" class="form" novalidate>
          <div class="form-section">
            <h3>Informações</h3>
            <div class="form-grid">
              <label class="field field--full">
                <span>Nome da categoria <b>*</b></span>
                <input formControlName="name" placeholder="Ex.: Cimentos e argamassas" maxlength="120" />
                @if (invalid('name')) {
                  <small class="field-error">Informe o nome da categoria.</small>
                }
              </label>
              <label class="field field--full">
                <span>Descrição</span>
                <textarea formControlName="description" rows="4" placeholder="Descreva o tipo de produto desta categoria (opcional)."></textarea>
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
          <button type="submit" form="category-form" class="btn btn--primary" [disabled]="saving()">
            @if (saving()) { <span class="spinner spinner--sm"></span> Salvando... } @else { {{ editing() ? 'Salvar alterações' : 'Criar categoria' }} }
          </button>
        </div>
      </app-drawer>
    }
  `,
})
export class CategoriesPage implements OnInit {
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private confirm = inject(ConfirmService);

  readonly categories = signal<Category[]>([]);
  readonly products = signal<Product[]>([]);
  readonly search = signal('');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly drawerOpen = signal(false);
  readonly editing = signal<Category | null>(null);
  readonly saving = signal(false);
  readonly formError = signal('');

  readonly fmtNumber = fmtNumber;

  readonly form = this.fb.group({
    name: ['', Validators.required],
    description: [''],
  });

  readonly activeCount = computed(() => this.categories().filter((category) => category.active).length);
  readonly filtered = computed(() => {
    const query = this.search().trim().toLowerCase();
    return this.categories().filter((category) =>
      [category.name, category.description ?? ''].join(' ').toLowerCase().includes(query)
    );
  });
  readonly counts = computed(() => {
    const map = new Map<number, number>();
    for (const product of this.products()) {
      map.set(product.categoryId, (map.get(product.categoryId) ?? 0) + 1);
    }
    return map;
  });

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      categories: this.http.get<Category[]>('/api/categories'),
      products: this.http.get<PageResponse<Product>>('/api/products?size=500'),
    }).subscribe({
      next: ({ categories, products }) => {
        this.categories.set(categories ?? []);
        this.products.set(products.content ?? []);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiError(error, 'Não foi possível carregar as categorias.'));
      },
    });
  }

  productCount(categoryId: number): number {
    return this.counts().get(categoryId) ?? 0;
  }

  openForm(category?: Category) {
    this.editing.set(category ?? null);
    this.formError.set('');
    this.form.reset({
      name: category?.name ?? '',
      description: category?.description ?? '',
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
      name: (value.name ?? '').trim(),
      description: value.description?.trim() || null,
    };
    const editing = this.editing();
    this.saving.set(true);
    this.formError.set('');
    const request = editing
      ? this.http.put<Category>(`/api/categories/${editing.id}`, payload)
      : this.http.post<Category>('/api/categories', payload);
    request.subscribe({
      next: () => {
        this.saving.set(false);
        this.drawerOpen.set(false);
        this.editing.set(null);
        this.toast.success(editing ? 'Categoria atualizada.' : 'Categoria criada com sucesso.');
        this.load();
      },
      error: (error) => {
        this.saving.set(false);
        this.formError.set(apiError(error, 'Não foi possível salvar a categoria.'));
      },
    });
  }

  async toggle(category: Category) {
    const activate = !category.active;
    const confirmed = await this.confirm.ask({
      title: activate ? 'Reativar categoria' : 'Inativar categoria',
      message: activate
        ? `A categoria "${category.name}" voltará a ficar disponível para novos produtos.`
        : `A categoria "${category.name}" ficará inativa. Produtos existentes permanecem vinculados a ela.`,
      confirmLabel: activate ? 'Reativar' : 'Inativar',
      danger: !activate,
    });
    if (!confirmed) return;
    this.http.patch(`/api/categories/${category.id}/status?active=${activate}`, {}).subscribe({
      next: () => {
        this.toast.success(activate ? 'Categoria reativada.' : 'Categoria inativada.');
        this.load();
      },
      error: (error) => this.toast.error(apiError(error, 'Não foi possível alterar o status da categoria.')),
    });
  }
}
