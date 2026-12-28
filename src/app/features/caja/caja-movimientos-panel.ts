import { Component, inject, input, output } from '@angular/core';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { CajaMovimiento, CrearMovimientoDto, TipoMovimientoCaja } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

/**
 * Sección de movimientos de efectivo del turno abierto:
 * listado a la izquierda y formulario de ingreso/egreso a la derecha.
 */
@Component({
  selector: 'app-caja-movimientos-panel',
  imports: [ReactiveFormsModule, AppIcon, MonedaPipe, FechaHoraPipe],
  template: `
    <div class="grid items-start gap-6 lg:grid-cols-5">
      <section
        class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-3"
        aria-label="Movimientos de la caja"
      >
        <h2 class="text-lg font-bold text-stone-800">Movimientos del turno</h2>

        @if (errorCarga()) {
          <p
            class="mt-3 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            role="alert"
          >
            {{ errorCarga() }}
          </p>
        } @else if (movimientos().length === 0) {
          <p class="mt-4 rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
            Todavía no hay movimientos en este turno.
          </p>
        } @else {
          <ul class="mt-4 divide-y divide-stone-100">
            @for (mov of movimientos(); track mov.id) {
              <li class="flex items-center gap-3 py-3">
                <span
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                  [class.bg-brand-50]="mov.tipo === 'ingreso'"
                  [class.text-brand-700]="mov.tipo === 'ingreso'"
                  [class.bg-danger-50]="mov.tipo === 'egreso'"
                  [class.text-danger-700]="mov.tipo === 'egreso'"
                >
                  <app-icon [name]="mov.tipo === 'ingreso' ? 'plus' : 'minus'" class="h-5 w-5" />
                </span>
                <div class="min-w-0 flex-1">
                  <p class="truncate text-sm font-semibold text-stone-800">
                    {{ mov.concepto }}
                  </p>
                  <p class="text-xs text-stone-500">
                    {{ mov.fecha | fechaHora }}
                    @if (mov.usuario) {
                      · {{ mov.usuario }}
                    }
                  </p>
                </div>
                <p
                  class="text-base font-bold"
                  [class.text-brand-700]="mov.tipo === 'ingreso'"
                  [class.text-danger-700]="mov.tipo === 'egreso'"
                >
                  {{ mov.tipo === 'ingreso' ? '+' : '−' }} {{ mov.monto | moneda }}
                </p>
              </li>
            }
          </ul>
        }
      </section>

      <section
        class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-2"
        aria-label="Nuevo movimiento"
      >
        <h2 class="text-lg font-bold text-stone-800">Nuevo movimiento</h2>
        <p class="mt-1 text-sm text-stone-500">
          Ingreso o egreso de efectivo del cajón en este turno.
        </p>

        <form [formGroup]="form" (ngSubmit)="enviar()" novalidate class="mt-5">
          <span class="text-sm font-semibold text-stone-800" id="mov-tipo-label">Tipo</span>
          <div
            class="mt-1.5 grid grid-cols-2 gap-2"
            role="radiogroup"
            aria-labelledby="mov-tipo-label"
          >
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="form.controls.tipo.value === 'ingreso'"
              (click)="form.controls.tipo.setValue('ingreso')"
              class="flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-colors"
              [class.bg-brand-600]="form.controls.tipo.value === 'ingreso'"
              [class.text-white]="form.controls.tipo.value === 'ingreso'"
              [class.border-stone-300]="form.controls.tipo.value !== 'ingreso'"
              [class.bg-white]="form.controls.tipo.value !== 'ingreso'"
              [class.text-stone-700]="form.controls.tipo.value !== 'ingreso'"
            >
              <app-icon name="plus" class="h-4 w-4" /> Ingreso
            </button>
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="form.controls.tipo.value === 'egreso'"
              (click)="form.controls.tipo.setValue('egreso')"
              class="flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-colors"
              [class.bg-danger-600]="form.controls.tipo.value === 'egreso'"
              [class.text-white]="form.controls.tipo.value === 'egreso'"
              [class.border-stone-300]="form.controls.tipo.value !== 'egreso'"
              [class.bg-white]="form.controls.tipo.value !== 'egreso'"
              [class.text-stone-700]="form.controls.tipo.value !== 'egreso'"
            >
              <app-icon name="minus" class="h-4 w-4" /> Egreso
            </button>
          </div>

          <label for="mov-concepto" class="mt-5 block text-sm font-semibold text-stone-800"
            >Concepto</label
          >
          <input
            id="mov-concepto"
            type="text"
            formControlName="concepto"
            maxlength="200"
            placeholder="Ej. Pago a proveedor de pan"
            class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
          @if (form.controls.concepto.touched && form.controls.concepto.invalid) {
            <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeConcepto() }}</p>
          }

          <label for="mov-monto" class="mt-4 block text-sm font-semibold text-stone-800">Monto</label>
          <input
            id="mov-monto"
            type="number"
            inputmode="decimal"
            min="0.01"
            step="0.01"
            formControlName="monto"
            placeholder="0,00"
            class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
          />
          @if (form.controls.monto.touched && form.controls.monto.invalid) {
            <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeMonto() }}</p>
          }

          @if (errorForm()) {
            <p
              class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
              role="alert"
            >
              {{ errorForm() }}
            </p>
          }

          <button
            type="submit"
            [disabled]="enviando() || form.invalid"
            class="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                   text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <app-icon name="plus" class="h-5 w-5" />
            {{ enviando() ? 'Guardando…' : 'Agregar movimiento' }}
          </button>
        </form>
      </section>
    </div>
  `,
})
export class CajaMovimientosPanel {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly movimientos = input.required<readonly CajaMovimiento[]>();
  readonly errorCarga = input<string | null>(null);
  readonly enviando = input(false);
  readonly errorForm = input<string | null>(null);

  readonly crear = output<CrearMovimientoDto>();

  protected readonly form = this.fb.group({
    tipo: new FormControl<TipoMovimientoCaja>('ingreso', { nonNullable: true }),
    concepto: ['', [Validators.required, Validators.maxLength(200)]],
    monto: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0.01)],
    }),
  });

  resetearCampos(): void {
    this.form.controls.concepto.reset('');
    this.form.controls.monto.reset(null);
    this.form.controls.concepto.markAsUntouched();
    this.form.controls.monto.markAsUntouched();
  }

  protected enviar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const valor = this.form.getRawValue();
    this.crear.emit({
      tipo: valor.tipo,
      concepto: valor.concepto.trim(),
      monto: valor.monto ?? 0,
    });
  }

  protected mensajeConcepto(): string {
    const control = this.form.controls.concepto;
    if (control.hasError('required')) return 'El concepto es obligatorio.';
    if (control.hasError('maxlength')) return 'El concepto tiene como máximo 200 caracteres.';
    return '';
  }

  protected mensajeMonto(): string {
    const control = this.form.controls.monto;
    if (control.hasError('required')) return 'El monto es obligatorio.';
    if (control.hasError('min')) return 'El monto tiene que ser mayor a 0.';
    return '';
  }
}
