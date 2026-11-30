import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router, CanActivateFn } from '@angular/router';
import { catchError, map, of, tap, throwError } from 'rxjs';
import { HttpInterceptorFn } from '@angular/common/http';
import { LoginResponse, User } from './models';

@Injectable({ providedIn: 'root' })
export class Session {
  private http = inject(HttpClient);
  private router = inject(Router);

  readonly token = signal(sessionStorage.getItem('token') ?? '');
  readonly user = signal<User | null>(null);
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');
  readonly firstName = computed(() => (this.user()?.name ?? 'Usuário').split(' ')[0]);

  login(email: string, password: string) {
    return this.http.post<LoginResponse>('/api/auth/login', { email, password }).pipe(
      tap((response) => {
        this.token.set(response.token);
        sessionStorage.setItem('token', response.token);
        this.user.set(response.user);
      })
    );
  }

  loadMe() {
    return this.http.get<User>('/api/auth/me').pipe(tap((user) => this.user.set(user)));
  }

  logout(redirect = true) {
    this.token.set('');
    this.user.set(null);
    sessionStorage.removeItem('token');
    if (redirect) this.router.navigate(['/login']);
  }
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(Session);
  const token = session.token();
  const request = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
  return next(request).pipe(
    catchError((error) => {
      if (error.status === 401 && !req.url.endsWith('/login')) session.logout();
      return throwError(() => error);
    })
  );
};

export const authGuard: CanActivateFn = () => {
  const session = inject(Session);
  const router = inject(Router);
  if (!session.token()) return router.createUrlTree(['/login']);
  if (session.user()) return true;
  return session.loadMe().pipe(
    map(() => true),
    catchError(() => of(router.createUrlTree(['/login'])))
  );
};

export const adminGuard: CanActivateFn = () => {
  const session = inject(Session);
  const router = inject(Router);
  return session.isAdmin() ? true : router.createUrlTree(['/']);
};
