import { Component } from '@angular/core';
import { PlaceholderPage } from '../../shared/placeholder-page';

@Component({
  selector: 'app-login-page',
  imports: [PlaceholderPage],
  template: `
    <app-placeholder-page
      title="Iniciar sesión"
      description="Acceso con usuario y contraseña contra la API (JWT de 8 h)."
      phase="Fase 1"
    />
  `,
})
export class LoginPage {}
