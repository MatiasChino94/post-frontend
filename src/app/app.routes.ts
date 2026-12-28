import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth.guard';
import { AppLayout } from './layout/app-layout';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/login/registro.page').then((m) => m.RegistroPage),
  },
  {
    path: '',
    component: AppLayout,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'pos', pathMatch: 'full' },
      {
        path: 'pos',
        loadComponent: () => import('./features/pos/pos.page').then((m) => m.PosPage),
      },
      {
        path: 'productos',
        loadComponent: () =>
          import('./features/productos/productos.page').then((m) => m.ProductosPage),
      },
      {
        path: 'ventas',
        loadComponent: () => import('./features/ventas/ventas.page').then((m) => m.VentasPage),
      },
      {
        path: 'caja',
        loadComponent: () => import('./features/caja/caja.page').then((m) => m.CajaPage),
      },
      {
        path: 'reportes',
        loadComponent: () =>
          import('./features/reportes/reportes.page').then((m) => m.ReportesPage),
      },
      { path: '**', redirectTo: 'pos' },
    ],
  },
];
