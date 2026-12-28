import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { Credenciales } from '../../core/models';
import { AuthCard } from './auth-card';
import { CredencialesForm } from './credenciales-form';

@Component({
  selector: 'app-registro-page',
  imports: [RouterLink, AuthCard, CredencialesForm],
  template: `
    <app-auth-card
      title="Crear primer usuario"
      subtitle="Esto solo funciona la primera vez, antes de crear el usuario administrador."
    >
      <app-credenciales-form
        idPrefix="registro"
        autocompletePassword="new-password"
        submitLabel="Crear usuario"
        enviandoLabel="Creando…"
        submitIcon="plus"
        [enviando]="enviando()"
        [error]="error()"
        (credencialesEnviadas)="enviar($event)"
      />

      <div class="mt-6 border-t border-stone-200 pt-5 text-center">
        <p class="text-sm text-stone-500">
          ¿Ya tenés usuario?
          <a routerLink="/login" class="font-semibold text-brand-700 hover:underline">
            Iniciar sesión
          </a>
        </p>
      </div>
    </app-auth-card>
  `,
})
export class RegistroPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  protected enviar(credenciales: Credenciales): void {
    this.enviando.set(true);
    this.error.set(null);
    this.auth
      .registrar(credenciales)
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () =>
          void this.router.navigate(['/login'], {
            queryParams: { registrado: '1' },
            replaceUrl: true,
          }),
        error: (err: unknown) => this.error.set(mensajeErrorHttp(err)),
      });
  }
}
