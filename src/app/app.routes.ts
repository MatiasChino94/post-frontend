import { Routes } from '@angular/router';
import { AppLayout } from './layout/app-layout';

export const routes: Routes = [
  {
    path: '',
    component: AppLayout,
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
  {
    path: 'login',
    loadComponent: () => import('./features/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registro',
    loadComponent: () => import('./features/login/registro.page').then((m) => m.RegistroPage),
  },
];
