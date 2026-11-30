import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Session } from '../core/session';
import { apiError } from '../core/ui';
import { IconComponent } from '../shared/icon';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, IconComponent],
  template: `
    <div class="login-page">
      <section class="login-brand">
        <div class="login-glow login-glow--one"></div>
        <div class="login-glow login-glow--two"></div>

        <header class="login-logo">
          <img class="brand-logo brand-logo--login" src="Estocai.png" alt="EstocAí" draggable="false" />
        </header>

        <div class="login-copy">
          <h1>Seu estoque organizado, <em>do jeito certo.</em></h1>
          <p>Controle produtos, fornecedores e movimentações em um painel simples, rápido e confiável.</p>

          <ul class="login-features">
            <li><span><app-icon name="package-check" [size]="17" /></span> Visão completa do estoque em tempo real</li>
            <li><span><app-icon name="exchange" [size]="17" /></span> Entradas, saídas e ajustes com rastreabilidade</li>
            <li><span><app-icon name="report" [size]="17" /></span> Relatórios prontos para download</li>
          </ul>
        </div>

        <div class="login-mock" aria-hidden="true">
          <div class="mock-head">
            <span class="mock-dot"></span><span class="mock-dot"></span><span class="mock-dot"></span>
            <span class="mock-title">Visão geral</span>
          </div>
          <div class="mock-kpis">
            <div class="mock-kpi"><span></span><strong></strong><small></small></div>
            <div class="mock-kpi"><span></span><strong></strong><small></small></div>
            <div class="mock-kpi"><span></span><strong></strong><small></small></div>
          </div>
          <div class="mock-body">
            <div class="mock-chart">
              <span style="height: 34%"></span><span style="height: 58%"></span><span style="height: 46%"></span>
              <span style="height: 72%"></span><span style="height: 61%"></span><span style="height: 88%"></span>
              <span style="height: 70%"></span>
            </div>
            <div class="mock-list">
              <div class="mock-line"><i></i><span></span></div>
              <div class="mock-line"><i></i><span></span></div>
              <div class="mock-line"><i></i><span></span></div>
            </div>
          </div>
        </div>

        <footer class="login-foot">© {{ year }} EstocAí · Plataforma de gestão de estoque</footer>
      </section>

      <section class="login-panel">
        <div class="login-form-wrap">
          <div class="login-mobile-brand">
            <img class="brand-logo brand-logo--login-mobile" src="Estocai.png" alt="EstocAí" draggable="false" />
          </div>

          <h2>Acesse sua conta</h2>
          <p class="login-sub">Entre com suas credenciais para continuar gerenciando o estoque.</p>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <label class="field">
              <span>E-mail</span>
              <div class="input-icon">
                <app-icon name="mail" [size]="18" />
                <input type="email" formControlName="email" autocomplete="username" placeholder="voce@empresa.com.br" />
              </div>
              @if (submitted() && form.controls.email.invalid) {
                <small class="field-error">Informe um e-mail válido.</small>
              }
            </label>

            <label class="field">
              <span>Senha</span>
              <div class="input-icon">
                <app-icon name="lock" [size]="18" />
                <input
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="current-password"
                  placeholder="Sua senha"
                />
                <button type="button" class="input-action" (click)="showPassword.set(!showPassword())" [attr.aria-label]="showPassword() ? 'Ocultar senha' : 'Mostrar senha'">
                  <app-icon [name]="showPassword() ? 'eye-off' : 'eye'" [size]="18" />
                </button>
              </div>
              @if (submitted() && form.controls.password.invalid) {
                <small class="field-error">Informe sua senha.</small>
              }
            </label>

            @if (error()) {
              <div class="alert alert--danger" role="alert">
                <app-icon name="alert" [size]="18" />
                <span>{{ error() }}</span>
              </div>
            }

            <button type="submit" class="btn btn--primary btn--lg btn--block" [disabled]="busy()">
              @if (busy()) {
                <span class="spinner"></span>
                Entrando...
              } @else {
                Entrar no painel
                <app-icon name="arrow-right" [size]="18" />
              }
            </button>
          </form>

        </div>
      </section>
    </div>
  `,
})
export class LoginPage {
  private session = inject(Session);
  private router = inject(Router);
  private fb = inject(FormBuilder);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });
  readonly busy = signal(false);
  readonly submitted = signal(false);
  readonly showPassword = signal(false);
  readonly error = signal('');
  readonly year = new Date().getFullYear();

  submit() {
    this.submitted.set(true);
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    const { email, password } = this.form.getRawValue();
    this.session.login(email, password).subscribe({
      next: () => {
        this.busy.set(false);
        this.router.navigate(['/']);
      },
      error: (error) => {
        this.busy.set(false);
        this.error.set(apiError(error, 'Falha no login. Verifique as credenciais e tente novamente.'));
      },
    });
  }
}
