import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DashboardSummary } from '../core/models';
import { ToastService, apiError, fmtNumber } from '../core/ui';
import { IconComponent } from '../shared/icon';

@Component({
  selector: 'app-reports',
  imports: [IconComponent],
  template: `
    <div class="page-head">
      <div>
        <h1>Relatórios</h1>
        <p>Exporte os dados do estoque para analisar, compartilhar ou arquivar.</p>
      </div>
      <div class="page-actions">
        <button type="button" class="btn btn--ghost" (click)="load()" [disabled]="loading()">
          <app-icon name="refresh" [size]="17" /> Atualizar
        </button>
      </div>
    </div>

    <div class="report-grid">
      <article class="report-card">
        <div class="report-top">
          <span class="report-icon report-icon--green"><app-icon name="report" [size]="24" /></span>
          <span class="badge-soft">CSV</span>
        </div>
        <h2>Estoque completo</h2>
        <p>Todos os produtos cadastrados com categoria, unidade, estoque atual, custo médio e valor total.</p>
        <div class="report-meta">
          <span><app-icon name="box" [size]="15" /> {{ fmtNumber(summary()?.activeProducts) }} produtos ativos</span>
          <span><app-icon name="dollar" [size]="15" /> {{ fmtMoney(summary()?.stockValue) }} em estoque</span>
        </div>
        <button type="button" class="btn btn--primary btn--block" (click)="download('stock')" [disabled]="downloading() !== null">
          @if (downloading() === 'stock') {
            <span class="spinner spinner--sm"></span> Gerando arquivo...
          } @else {
            <app-icon name="download" [size]="18" /> Baixar estoque completo
          }
        </button>
      </article>

      <article class="report-card report-card--warm">
        <div class="report-top">
          <span class="report-icon report-icon--amber"><app-icon name="alert" [size]="24" /></span>
          <span class="badge-soft badge-soft--amber">CSV</span>
        </div>
        <h2>Estoque baixo</h2>
        <p>Produtos que estão no limite mínimo ou esgotados, prontos para virar uma lista de reposição.</p>
        <div class="report-meta">
          <span><app-icon name="alert" [size]="15" /> {{ fmtNumber(summary()?.lowStockProducts) }} itens no limite</span>
          <span><app-icon name="circle-x" [size]="15" /> {{ fmtNumber(summary()?.outOfStockProducts) }} sem estoque</span>
        </div>
        <button type="button" class="btn btn--dark btn--block" (click)="download('low-stock')" [disabled]="downloading() !== null">
          @if (downloading() === 'low-stock') {
            <span class="spinner spinner--sm"></span> Gerando arquivo...
          } @else {
            <app-icon name="download" [size]="18" /> Baixar estoque baixo
          }
        </button>
      </article>
    </div>

    <section class="panel report-info">
      <div class="panel-head">
        <div>
          <h2>Como funciona</h2>
          <p>Os relatórios são gerados em tempo real pelo servidor.</p>
        </div>
      </div>
      <div class="info-steps">
        <div class="info-step">
          <span class="info-step-icon"><app-icon name="download" [size]="19" /></span>
          <div><strong>Baixe o arquivo</strong><p>O CSV é montado com os dados mais recentes do banco.</p></div>
        </div>
        <div class="info-step">
          <span class="info-step-icon"><app-icon name="report" [size]="19" /></span>
          <div><strong>Abra na planilha</strong><p>Compatível com Excel, Google Sheets e LibreOffice.</p></div>
        </div>
        <div class="info-step">
          <span class="info-step-icon"><app-icon name="shield" [size]="19" /></span>
          <div><strong>Acesso restrito</strong><p>Somente administradores podem exportar relatórios.</p></div>
        </div>
      </div>
    </section>
  `,
})
export class ReportsPage implements OnInit {
  private http = inject(HttpClient);
  private toast = inject(ToastService);

  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(true);
  readonly downloading = signal<string | null>(null);

  readonly fmtNumber = fmtNumber;
  readonly fmtMoney = (value: unknown) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(value ?? 0));

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.http.get<DashboardSummary>('/api/dashboard/summary').subscribe({
      next: (summary) => {
        this.summary.set(summary);
        this.loading.set(false);
      },
      error: (error) => {
        this.loading.set(false);
        this.toast.error(apiError(error, 'Não foi possível carregar os indicadores.'));
      },
    });
  }

  download(kind: 'stock' | 'low-stock') {
    this.downloading.set(kind);
    this.http.get(`/api/reports/${kind}`, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = kind === 'stock' ? 'estoque-estocai.csv' : 'estoque-baixo-estocai.csv';
        anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        this.downloading.set(null);
        this.toast.success('Relatório gerado com sucesso.');
      },
      error: (error) => {
        this.downloading.set(null);
        this.toast.error(apiError(error, 'Não foi possível gerar o relatório.'));
      },
    });
  }
}
