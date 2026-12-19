import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Rutas privadas: sin sesión vigente, al login. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.sesionVigente() ? true : router.createUrlTree(['/login']);
};

/** Login/registro: con sesión vigente, directo al POS. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.sesionVigente() ? router.createUrlTree(['/pos']) : true;
};
