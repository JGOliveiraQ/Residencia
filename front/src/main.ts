import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { App } from './app/app';
import { authGuard, adminGuard, authInterceptor } from './app/core/session';
import { LoginPage } from './app/pages/login';
import { ShellPage } from './app/pages/shell';
import { DashboardPage } from './app/pages/dashboard';
import { ProductsPage } from './app/pages/products';
import { CategoriesPage } from './app/pages/categories';
import { SuppliersPage } from './app/pages/suppliers';
import { MovementsPage } from './app/pages/movements';
import { UsersPage } from './app/pages/users';
import { ReportsPage } from './app/pages/reports';

bootstrapApplication(App, {
  providers: [
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter([
      { path: 'login', component: LoginPage },
      {
        path: '',
        component: ShellPage,
        canActivate: [authGuard],
        children: [
          { path: '', component: DashboardPage },
          { path: 'products', component: ProductsPage },
          { path: 'categories', component: CategoriesPage },
          { path: 'suppliers', component: SuppliersPage },
          { path: 'stock-movements', component: MovementsPage },
          { path: 'reports', component: ReportsPage, canActivate: [adminGuard] },
          { path: 'users', component: UsersPage, canActivate: [adminGuard] },
        ],
      },
      { path: '**', redirectTo: '' },
    ]),
  ],
});
