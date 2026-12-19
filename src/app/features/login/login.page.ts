import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { AuthService } from '../../core/auth.service';
import { AppIcon } from '../../shared/icons/app-icon';
import { AuthCard } from './auth-card';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, RouterLink, AppIcon, AuthCard],
  template: `
    <app-auth-card
      title="Despensa Don Tito"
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

      <form [formGroup]="form" (ngSubmit)="enviar()" novalidate>
        <label for="login-usuario" class="text-sm font-semibold text-stone-800">Usuario</label>
        <div class="relative mt-1.5">
          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400">
            <app-icon name="user" class="h-5 w-5" />
          </span>
          <input
            id="login-usuario"
            type="text"
            formControlName="usuario"
            placeholder="Ej. dontito"
            autocomplete="username"
            class="h-12 w-full rounded-xl border border-stone-300 bg-white pr-3 pl-10 text-sm
                   placeholder:text-stone-400"
          />
        </div>
        @if (form.controls.usuario.touched && form.controls.usuario.invalid) {
          <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeUsuario() }}</p>
        }

        <label for="login-password" class="mt-5 block text-sm font-semibold text-stone-800">
          Contraseña
        </label>
        <div class="relative mt-1.5">
          <span class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400">
            <app-icon name="lock" class="h-5 w-5" />
          </span>
          <input
            id="login-password"
            [type]="mostrarPassword() ? 'text' : 'password'"
            formControlName="password"
            placeholder="Escribí tu contraseña"
            autocomplete="current-password"
            class="h-12 w-full rounded-xl border border-stone-300 bg-white pr-20 pl-10 text-sm
                   placeholder:text-stone-400"
          />
          <button
            type="button"
            (click)="mostrarPassword.update((v) => !v)"
            [attr.aria-pressed]="mostrarPassword()"
            class="absolute top-1/2 right-2 flex h-9 -translate-y-1/2 items-center gap-1.5 rounded-lg
                   border border-stone-300 bg-stone-50 px-3 text-xs font-semibold text-stone-600
                   transition-colors hover:bg-stone-100"
          >
            <app-icon [name]="mostrarPassword() ? 'eye-off' : 'eye'" class="h-4 w-4" />
            {{ mostrarPassword() ? 'Ocultar' : 'Ver' }}
          </button>
        </div>
        @if (form.controls.password.touched && form.controls.password.invalid) {
          <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajePassword() }}</p>
        }

        @if (error()) {
          <p
            class="mt-5 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            role="alert"
          >
            {{ error() }}
          </p>
        }

        <button
          type="submit"
          [disabled]="enviando() || form.invalid"
          class="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                 text-base font-bold text-white transition-opacity hover:opacity-90
                 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <span class="rotate-180"><app-icon name="arrow-left" class="h-5 w-5" /></span>
          {{ enviando() ? 'Ingresando…' : 'Entrar a la Caja' }}
        </button>
      </form>

      <div class="mt-6 border-t border-stone-200 pt-5 text-center">
        <p class="text-sm text-stone-500">
          ¿Primera vez?
          <a routerLink="/registro" class="font-semibold text-brand-700 hover:underline">
            Crear el primer usuario
          </a>
        </p>
        <p class="mt-3 text-xs text-stone-400">
          ¿Olvidaste tu contraseña? Pedile ayuda a un familiar o encargado.
        </p>
      </div>
    </app-auth-card>
  `,
})
export class LoginPage {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly form = this.fb.group({
    usuario: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(50)]],
    password: ['', [Validators.required, Validators.minLength(6), Validators.maxLength(72)]],
  });

  protected readonly mostrarPassword = signal(false);
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly recienRegistrado = signal(
    this.route.snapshot.queryParamMap.get('registrado') === '1',
  );

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { usuario, password } = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.auth
      .login({ usuario: usuario.trim().toLowerCase(), password })
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/pos', { replaceUrl: true }),
        error: (err: unknown) => this.error.set(mensajeErrorHttp(err)),
      });
  }

  protected mensajeUsuario(): string {
    const control = this.form.controls.usuario;
    if (control.hasError('required')) return 'El usuario es obligatorio.';
    if (control.hasError('minlength')) return 'El usuario debe tener al menos 3 caracteres.';
    if (control.hasError('maxlength')) return 'El usuario debe tener como máximo 50 caracteres.';
    return '';
  }

  protected mensajePassword(): string {
    const control = this.form.controls.password;
    if (control.hasError('required')) return 'La contraseña es obligatoria.';
    if (control.hasError('minlength')) return 'La contraseña debe tener al menos 6 caracteres.';
    if (control.hasError('maxlength')) return 'La contraseña debe tener como máximo 72 caracteres.';
    return '';
  }
}
