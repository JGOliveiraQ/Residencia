import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { DashboardSummary, Movement, Product } from '../core/models';
import { Session } from '../core/session';
import { apiError, fmtDate, fmtMoney, fmtNumber, movementLabel } from '../core/ui';
import { IconComponent } from '../shared/icon';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Olá, {{ session.firstName() }}</h1>
        <p>Aqui está o panorama do seu estoque hoje.</p>
      </div>
      <div class="page-actions">
        @if (session.isAdmin()) {
          <a class="btn btn--ghost" routerLink="/reports">
            <app-icon name="download" [size]="17" /> Relatórios
          </a>
        }
        <a class="btn btn--primary" routerLink="/stock-movements" [queryParams]="{ nova: 1 }">
          <app-icon name="plus" [size]="18" /> Nova movimentação
        </a>
      </div>
    </div>

    @if (error()) {
      <div class="alert alert--danger">
        <app-icon name="alert" [size]="19" />
        <span>{{ error() }}</span>
        <button type="button" class="btn btn--sm btn--ghost" (click)="load()">Tentar novamente</button>
      </div>
    }

    <div class="kpi-grid">
      <article class="kpi kpi--green">
        <span class="kpi-icon"><app-icon name="dollar" [size]="21" /></span>
        <div class="kpi-body">
          <span class="kpi-label">Valor em estoque</span>
          @if (loading()) {
            <span class="skeleton skeleton--value"></span>
          } @else {
            <strong>{{ fmtMoney(summary()?.stockValue) }}</strong>
          }
          <small>Custo dos produtos ativos</small>
        </div>
      </article>

      <article class="kpi kpi--blue">
        <span class="kpi-icon"><app-icon name="box" [size]="21" /></span>
        <div class="kpi-body">
          <span class="kpi-label">Produtos ativos</span>
          @if (loading()) {
            <span class="skeleton skeleton--value"></span>
          } @else {
            <strong>{{ fmtNumber(summary()?.activeProducts) }}</strong>
          }
          <small>Itens no catálogo ativo</small>
        </div>
      </article>

      <article class="kpi kpi--amber">
        <span class="kpi-icon"><app-icon name="alert" [size]="21" /></span>
        <div class="kpi-body">
          <span class="kpi-label">Estoque baixo</span>
          @if (loading()) {
            <span class="skeleton skeleton--value"></span>
          } @else {
            <strong>{{ fmtNumber(summary()?.lowStockProducts) }}</strong>
          }
          <small>No limite mínimo ou abaixo</small>
        </div>
      </article>

      <article class="kpi kpi--red">
        <span class="kpi-icon"><app-icon name="circle-x" [size]="21" /></span>
        <div class="kpi-body">
          <span class="kpi-label">Sem estoque</span>
          @if (loading()) {
            <span class="skeleton skeleton--value"></span>
          } @else {
            <strong>{{ fmtNumber(summary()?.outOfStockProducts) }}</strong>
          }
          <small>Aguardando reposição</small>
        </div>
      </article>
    </div>

    <div class="dash-grid">
      <section class="panel health-panel">
        <div class="panel-head">
          <div>
            <h2>Saúde do estoque</h2>
            <p>Distribuição dos produtos ativos.</p>
          </div>
          <a class="link" routerLink="/products">Ver produtos <app-icon name="chevron-right" [size]="15" /></a>
        </div>
        <div class="health-body">
          <div class="donut" [style.background]="donutStyle()">
            <div class="donut-center">
              @if (loading()) {
                <strong>—</strong>
              } @else if ((summary()?.activeProducts ?? 0) === 0) {
                <strong>—</strong>
                <span>sem produtos</span>
              } @else {
                <strong>{{ healthPct() }}%</strong>
                <span>saudável</span>
              }
            </div>
          </div>
          <div class="health-legend">
            <div class="health-item">
              <i class="dot dot--green"></i>
              <span>Nível ideal</span>
              <strong>{{ fmtNumber(healthyCount()) }}</strong>
            </div>
            <div class="health-item">
              <i class="dot dot--amber"></i>
              <span>Estoque baixo</span>
              <strong>{{ fmtNumber(lowOnlyCount()) }}</strong>
            </div>
            <div class="health-item">
              <i class="dot dot--red"></i>
              <span>Sem estoque</span>
              <strong>{{ fmtNumber(summary()?.outOfStockProducts) }}</strong>
            </div>
            <div class="health-foot">
              <span><b>{{ fmtNumber(summary()?.entries) }}</b> entradas</span>
              <span><b>{{ fmtNumber(summary()?.exits) }}</b> saídas</span>
            </div>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Ações rápidas</h2>
            <p>Atalhos para o dia a dia.</p>
          </div>
        </div>
        <div class="quick-grid">
          <a class="quick-action" routerLink="/products" [queryParams]="{ novo: 1 }">
            <span class="quick-icon quick-icon--green"><app-icon name="plus" [size]="18" /></span>
            <span class="quick-copy"><strong>Novo produto</strong><small>Adicionar ao catálogo</small></span>
            <app-icon name="chevron-right" [size]="16" />
          </a>
          <a class="quick-action" routerLink="/stock-movements" [queryParams]="{ nova: 1 }">
            <span class="quick-icon quick-icon--blue"><app-icon name="exchange" [size]="18" /></span>
            <span class="quick-copy"><strong>Movimentar estoque</strong><small>Entrada, saída ou ajuste</small></span>
            <app-icon name="chevron-right" [size]="16" />
          </a>
          <a class="quick-action" routerLink="/products" [queryParams]="{ filtro: 'baixo' }">
            <span class="quick-icon quick-icon--amber"><app-icon name="alert" [size]="18" /></span>
            <span class="quick-copy"><strong>Estoque baixo</strong><small>Ver itens para repor</small></span>
            <app-icon name="chevron-right" [size]="16" />
          </a>
          @if (session.isAdmin()) {
            <a class="quick-action" routerLink="/reports">
              <span class="quick-icon quick-icon--violet"><app-icon name="download" [size]="18" /></span>
              <span class="quick-copy"><strong>Relatórios</strong><small>Exportar em CSV</small></span>
              <app-icon name="chevron-right" [size]="16" />
            </a>
          }
        </div>
      </section>
    </div>

    <div class="dash-grid">
      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Reposição necessária</h2>
            <p>Produtos no estoque mínimo ou esgotados.</p>
          </div>
          <a class="link" routerLink="/products" [queryParams]="{ filtro: 'baixo' }">Ver todos <app-icon name="chevron-right" [size]="15" /></a>
        </div>

        @if (loading()) {
          @for (i of [1, 2, 3]; track i) {
            <div class="list-row">
              <span class="skeleton skeleton--avatar"></span>
              <div class="list-copy"><span class="skeleton skeleton--line"></span><span class="skeleton skeleton--line short"></span></div>
            </div>
          }
        } @else if (low().length === 0) {
          <div class="empty empty--compact">
            <span class="empty-icon empty-icon--success"><app-icon name="package-check" [size]="24" /></span>
            <strong>Tudo em dia</strong>
            <p>Nenhum produto precisa de reposição agora.</p>
          </div>
        } @else {
          @for (product of low().slice(0, 5); track product.id) {
            <div class="list-row">
              <span class="list-avatar list-avatar--amber"><app-icon name="box" [size]="18" /></span>
              <div class="list-copy">
                <strong>{{ product.name }}</strong>
                <small>{{ product.sku }} · {{ product.categoryName }}</small>
              </div>
              <div class="list-stock">
                <span class="chip" [class.chip--danger]="product.currentStock <= 0" [class.chip--warn]="product.currentStock > 0">
                  {{ fmtNumber(product.currentStock) }} / {{ fmtNumber(product.minimumStock) }} {{ product.unit }}
                </span>
                <div class="mini-bar" [class.mini-bar--danger]="product.currentStock <= 0" [class.mini-bar--amber]="product.currentStock > 0"><span [style.width.%]="stockPercent(product)"></span></div>
              </div>
            </div>
          }
        }
      </section>

      <section class="panel">
        <div class="panel-head">
          <div>
            <h2>Últimas movimentações</h2>
            <p>Atividade recente do estoque.</p>
          </div>
          <a class="link" routerLink="/stock-movements">Ver todas <app-icon name="chevron-right" [size]="15" /></a>
        </div>

        @if (loading()) {
          @for (i of [1, 2, 3]; track i) {
            <div class="list-row">
              <span class="skeleton skeleton--avatar"></span>
              <div class="list-copy"><span class="skeleton skeleton--line"></span><span class="skeleton skeleton--line short"></span></div>
            </div>
          }
        } @else if (recent().length === 0) {
          <div class="empty empty--compact">
            <span class="empty-icon"><app-icon name="exchange" [size]="24" /></span>
            <strong>Nenhuma movimentação</strong>
            <p>Registre a primeira entrada ou saída do estoque.</p>
            <a class="btn btn--sm btn--primary" routerLink="/stock-movements" [queryParams]="{ nova: 1 }">
              <app-icon name="plus" [size]="16" /> Registrar agora
            </a>
          </div>
        } @else {
          @for (movement of recent(); track movement.id) {
            <div class="list-row">
              <span class="movement-icon" [class.movement-icon--entry]="movement.type === 'ENTRY'" [class.movement-icon--exit]="movement.type === 'EXIT'" [class.movement-icon--adjust]="movement.type === 'ADJUSTMENT'">
                <app-icon [name]="movement.type === 'ENTRY' ? 'arrow-down' : movement.type === 'EXIT' ? 'arrow-up' : 'refresh'" [size]="17" />
              </span>
              <div class="list-copy">
                <strong>{{ itemsSummary(movement) }}</strong>
                <small>{{ movementLabel(movement.type) }} · {{ fmtDate(movement.createdAt) }}</small>
              </div>
              <span class="movement-qty">{{ fmtNumber(movement.items[0]?.quantity) }} un.</span>
            </div>
          }
        }
      </section>
    </div>
  `,
})
export class DashboardPage implements OnInit {
  private http = inject(HttpClient);
  readonly session = inject(Session);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly low = signal<Product[]>([]);
  readonly movements = signal<Movement[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');

  readonly recent = computed(() => this.movements().slice(0, 5));
  readonly healthyCount = computed(() => {
    const data = this.summary();
    return Math.max((data?.activeProducts ?? 0) - (data?.lowStockProducts ?? 0), 0);
  });
  readonly lowOnlyCount = computed(() => {
    const data = this.summary();
    return Math.max((data?.lowStockProducts ?? 0) - (data?.outOfStockProducts ?? 0), 0);
  });
  readonly healthPct = computed(() => {
    const total = this.summary()?.activeProducts ?? 0;
    return total ? Math.round((this.healthyCount() / total) * 100) : 0;
  });
  readonly donutStyle = computed(() => {
    const data = this.summary();
    const total = data?.activeProducts ?? 0;
    if (!total) return 'var(--chart-empty)';
    const healthy = (this.healthyCount() / total) * 100;
    const lowEnd = ((this.healthyCount() + this.lowOnlyCount()) / total) * 100;
    return `conic-gradient(var(--chart-healthy) 0 ${healthy}%, var(--chart-warning) ${healthy}% ${lowEnd}%, var(--chart-danger) ${lowEnd}% 100%)`;
  });

  readonly fmtMoney = fmtMoney;
  readonly fmtNumber = fmtNumber;
  readonly fmtDate = fmtDate;
  readonly movementLabel = movementLabel;

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      summary: this.http.get<DashboardSummary>('/api/dashboard/summary'),
      low: this.http.get<Product[]>('/api/products/low-stock'),
      movements: this.http.get<Movement[]>('/api/stock-movements'),
    }).subscribe({
      next: ({ summary, low, movements }) => {
        this.summary.set(summary);
        this.low.set(low);
        this.movements.set(movements);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiError(error, 'Não foi possível carregar o painel.'));
      },
    });
  }

  itemsSummary(movement: Movement): string {
    const first = movement.items[0];
    if (!first) return 'Movimentação sem itens';
    const extra = movement.items.length - 1;
    if (extra === 0) return first.name;
    return `${first.name} +${extra} ${extra === 1 ? 'item' : 'itens'}`;
  }

  stockPercent(product: Product): number {
    const target = Math.max(Number(product.minimumStock) * 2, 1);
    return Math.min(100, Math.max(0, (Number(product.currentStock) / target) * 100));
  }
}
