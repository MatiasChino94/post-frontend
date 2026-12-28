import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { Credenciales } from '../../core/models';
import { AuthCard } from './auth-card';
import { CredencialesForm } from './credenciales-form';

@Component({
  selector: 'app-login-page',
  imports: [RouterLink, AuthCard, CredencialesForm],
  template: `
    <app-auth-card
      title="Almacen Norma"
      subtitle="Ingresá tu usuario y contraseña para abrir la caja."
    >
      @if (recienRegistrado()) {
        <p
          class="mb-5 rounded-xl border border-brand-600/40 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-800"
          role="status"
        >
          Usuario creado correctamente. Ya podés iniciar sesión.
        </p>
      }

      <app-credenciales-form
        idPrefix="login"
        autocompletePassword="current-password"
        submitLabel="Entrar a la Caja"
        enviandoLabel="Ingresando…"
        submitIcon="arrow-right"
        [enviando]="enviando()"
        [error]="error()"
        (credencialesEnviadas)="enviar($event)"
      />

      <div class="mt-6 border-t border-stone-200 pt-5 text-center">
        <p class="text-sm text-stone-500">
          ¿Primera vez?
          <a routerLink="/registro" class="font-semibold text-brand-700 hover:underline">
            Crear el primer usuario
          </a>
        </p>
        <p class="mt-3 text-xs text-stone-500">
          ¿Olvidaste tu contraseña? Pedile ayuda a un familiar o encargado.
        </p>
      </div>
    </app-auth-card>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly recienRegistrado = signal(
    this.route.snapshot.queryParamMap.get('registrado') === '1',
  );

  protected enviar(credenciales: Credenciales): void {
    this.enviando.set(true);
    this.error.set(null);
    this.auth
      .login(credenciales)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/pos', { replaceUrl: true }),
        error: (err: unknown) => this.error.set(mensajeErrorHttp(err)),
      });
  }
}
