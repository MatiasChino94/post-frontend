import { Component, computed, inject, input, model, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { CajaApertura, CerrarCajaDto, ResumenCaja } from '../../core/models';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe, redondear2 } from '../../shared/pipes/moneda.pipe';
import { clasesDiferencia, textoDiferencia } from './caja-diferencia';

/**
 * Panel superior de caja abierta: muestra KPIs del turno en curso
 * y el formulario desplegable de arqueo/cierre con diferencia previa en vivo.
 */
@Component({
  selector: 'app-caja-resumen-panel',
  imports: [ReactiveFormsModule, AppIcon, MonedaPipe, FechaHoraPipe],
  template: `
    <section
      class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      aria-label="Estado de la caja abierta"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <span class="rounded-xl bg-brand-50 p-2.5 text-brand-700">
            <app-icon name="calculator" class="h-6 w-6" />
          </span>
          <div>
            <h2 class="flex items-center gap-2 text-lg font-bold text-stone-800">
              Caja abierta
              <span class="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white"
                >En curso</span
              >
            </h2>
            <p class="text-sm text-stone-500">
              Abierta el {{ caja().fecha_apertura | fechaHora }} · Inicial:
              {{ caja().monto_inicial | moneda }}
            </p>
          </div>
        </div>
        <button
          type="button"
          (click)="mostrarCierre.update((v) => !v)"
          [attr.aria-expanded]="mostrarCierre()"
          class="flex h-11 items-center gap-2 rounded-xl bg-peach-200 px-4 text-sm font-bold text-peach-800
                 transition-colors hover:bg-peach-300"
        >
          <app-icon name="lock" class="h-5 w-5" />
          {{ mostrarCierre() ? 'Cancelar cierre' : 'Cerrar caja / arqueo' }}
        </button>
      </div>

      @if (resumen(); as r) {
        <div class="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-xl bg-stone-50 p-4">
            <p
              class="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase"
            >
              <app-icon name="receipt" class="h-4 w-4" /> Ventas del turno
            </p>
            <p class="mt-1.5 text-xl font-bold text-stone-800">{{ r.total | moneda }}</p>
            <p class="text-sm text-stone-500">{{ r.cantidad_ventas }} venta(s)</p>
          </div>
          <div class="rounded-xl bg-stone-50 p-4">
            <p
              class="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase"
            >
              <app-icon name="cash" class="h-4 w-4" /> Efectivo recibido
            </p>
            <p class="mt-1.5 text-xl font-bold text-stone-800">
              {{ r.por_metodo.efectivo | moneda }}
            </p>
            <p class="text-sm text-stone-500">
              Vuelto entregado: {{ r.vuelto_entregado | moneda }}
            </p>
          </div>
          <div class="rounded-xl bg-stone-50 p-4">
            <p
              class="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stone-500 uppercase"
            >
              <app-icon name="bank" class="h-4 w-4" /> Transferencia
            </p>
            <p class="mt-1.5 text-xl font-bold text-stone-800">
              {{ r.por_metodo.transferencia | moneda }}
            </p>
            @if (hayOtrosMedios()) {
              <p class="text-sm text-stone-500">Otro medio: {{ r.por_metodo.tarjeta | moneda }}</p>
            }
          </div>
          <div class="rounded-xl border border-brand-600/30 bg-brand-50 p-4">
            <p
              class="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-brand-800 uppercase"
            >
              <app-icon name="cash" class="h-4 w-4" /> Efectivo esperado
            </p>
            <p class="mt-1.5 text-xl font-bold text-brand-800">
              {{ r.efectivo_esperado | moneda }}
            </p>
            <p class="text-sm text-brand-700">
              Ingresos {{ r.movimientos.ingresos | moneda }} · Egresos
              {{ r.movimientos.egresos | moneda }}
            </p>
          </div>
        </div>
      }

      @if (mostrarCierre()) {
        <form
          [formGroup]="formCerrar"
          (ngSubmit)="enviarCierre()"
          novalidate
          class="mt-6 rounded-2xl border border-peach-300 bg-peach-100/50 p-5"
          aria-label="Arqueo de cierre"
        >
          <h3 class="font-bold text-stone-800">Arqueo de cierre</h3>
          <p class="mt-1 text-sm text-stone-600">
            Contá el efectivo del cajón y cargá el monto real. El esperado lo calcula el servidor:
            <strong>{{ resumen()?.efectivo_esperado | moneda }}</strong
            >.
          </p>

          <div class="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label for="caja-monto-real" class="text-sm font-semibold text-stone-800">
                Efectivo contado (real)
              </label>
              <input
                id="caja-monto-real"
                type="number"
                inputmode="decimal"
                min="0"
                step="0.01"
                formControlName="monto_cierre_real"
                placeholder="0,00"
                class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
              />
              @if (
                formCerrar.controls.monto_cierre_real.touched &&
                formCerrar.controls.monto_cierre_real.invalid
              ) {
                <p class="mt-1 text-xs font-medium text-danger-600">
                  {{ mensajeMontoCierre() }}
                </p>
              }
            </div>
            <div>
              <label for="caja-observaciones" class="text-sm font-semibold text-stone-800">
                Observaciones (opcional)
              </label>
              <input
                id="caja-observaciones"
                type="text"
                formControlName="observaciones"
                maxlength="500"
                placeholder="Ej. Faltante revisado con…"
                class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
              />
              @if (
                formCerrar.controls.observaciones.touched &&
                formCerrar.controls.observaciones.hasError('maxlength')
              ) {
                <p class="mt-1 text-xs font-medium text-danger-600">
                  Las observaciones tienen como máximo 500 caracteres.
                </p>
              }
            </div>
          </div>

          <p class="mt-4 text-sm text-stone-700" role="status">
            Diferencia previa:
            <span
              class="ml-1 inline-flex rounded-full px-3 py-1 text-sm font-bold"
              [class]="clasesDiferencia(diferenciaPrevia())"
            >
              {{ diferenciaPrevia() | moneda }} · {{ textoDiferencia(diferenciaPrevia()) }}
            </span>
            <span class="mt-1 block text-xs text-stone-500">
              Vista previa: el número oficial lo devuelve el servidor al cerrar.
            </span>
          </p>

          @if (errorCerrar()) {
            <p
              class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
              role="alert"
            >
              {{ errorCerrar() }}
            </p>
          }

          <button
            type="submit"
            [disabled]="enviandoCerrar() || formCerrar.invalid"
            class="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                   text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-8"
          >
            <app-icon name="lock" class="h-5 w-5" />
            Revisar y cerrar caja
          </button>
        </form>
      }
    </section>
  `,
})
export class CajaResumenPanel {
  private readonly fb = inject(NonNullableFormBuilder);

  readonly caja = input.required<CajaApertura>();
  readonly resumen = input<ResumenCaja | null>(null);
  readonly enviandoCerrar = input(false);
  readonly errorCerrar = input<string | null>(null);
  readonly mostrarCierre = model(false);

  readonly solicitarCierre = output<CerrarCajaDto>();

  protected readonly clasesDiferencia = clasesDiferencia;
  protected readonly textoDiferencia = textoDiferencia;

  protected readonly hayOtrosMedios = computed(() => (this.resumen()?.por_metodo.tarjeta ?? 0) > 0);

  protected readonly formCerrar = this.fb.group({
    monto_cierre_real: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
    observaciones: ['', [Validators.maxLength(500)]],
  });

  private readonly montoContado = toSignal(this.formCerrar.controls.monto_cierre_real.valueChanges, {
    initialValue: this.formCerrar.controls.monto_cierre_real.value,
  });

  protected readonly diferenciaPrevia = computed<number | null>(() => {
    const contado = this.montoContado();
    const esperado = this.resumen()?.efectivo_esperado;
    if (contado === null || esperado === undefined) return null;
    return redondear2(contado - esperado);
  });

  resetear(): void {
    this.formCerrar.reset();
  }

  protected enviarCierre(): void {
    if (this.formCerrar.invalid) {
      this.formCerrar.markAllAsTouched();
      return;
    }
    const valor = this.formCerrar.getRawValue();
    this.solicitarCierre.emit({
      monto_cierre_real: valor.monto_cierre_real ?? 0,
      observaciones: valor.observaciones.trim() || null,
    });
  }

  protected mensajeMontoCierre(): string {
    const control = this.formCerrar.controls.monto_cierre_real;
    if (control.hasError('required')) return 'Hay que cargar el efectivo contado.';
    if (control.hasError('min')) return 'El efectivo contado no puede ser negativo.';
    return '';
  }
}
