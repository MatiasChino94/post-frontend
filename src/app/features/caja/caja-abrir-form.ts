import { Component, inject, input, output } from '@angular/core';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AppIcon } from '../../shared/icons/app-icon';

/** Tarjeta de apertura de turno cuando no hay una caja abierta. */
@Component({
  selector: 'app-caja-abrir-form',
  imports: [ReactiveFormsModule, AppIcon],
  template: `
    <section
      class="max-w-xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      aria-label="Abrir caja"
    >
      <div class="flex items-center gap-3">
        <span class="rounded-xl bg-peach-100 p-2.5 text-peach-800">
          <app-icon name="calculator" class="h-6 w-6" />
        </span>
        <div>
          <h2 class="text-lg font-bold text-stone-800">No hay una caja abierta</h2>
          <p class="text-sm text-stone-500">
            Abrí el turno con el efectivo inicial que tenés en el cajón.
          </p>
        </div>
      </div>

      <form [formGroup]="form" (ngSubmit)="enviar()" novalidate class="mt-6">
        <label for="caja-monto-inicial" class="text-sm font-semibold text-stone-800">
          Monto inicial en efectivo
        </label>
        <input
          id="caja-monto-inicial"
          type="number"
          inputmode="decimal"
          min="0"
          step="0.01"
          formControlName="monto_inicial"
          placeholder="0,00"
          class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
        />
        @if (form.controls.monto_inicial.touched && form.controls.monto_inicial.invalid) {
          <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeMontoInicial() }}</p>
        }

        @if (error()) {
          <p
            class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            role="alert"
          >
            {{ error() }}
          </p>
        }

        <button
          type="submit"
          [disabled]="enviando() || form.invalid"
          class="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                 text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <app-icon name="plus" class="h-5 w-5" />
          {{ enviando() ? 'Abriendo…' : 'Abrir caja' }}
        </button>
      </form>
    </section>
  `,
})
export class CajaAbrirForm {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly enviando = input(false);
  readonly error = input<string | null>(null);

  readonly abrir = output<number>();

  protected readonly form = this.fb.group({
    monto_inicial: new FormControl<number | null>(0, {
      validators: [Validators.required, Validators.min(0)],
    }),
  });

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.abrir.emit(this.form.controls.monto_inicial.value ?? 0);
  }

  protected mensajeMontoInicial(): string {
    const control = this.form.controls.monto_inicial;
    if (control.hasError('required')) return 'El monto inicial es obligatorio (puede ser 0).';
    if (control.hasError('min')) return 'El monto inicial no puede ser negativo.';
    return '';
  }
}
