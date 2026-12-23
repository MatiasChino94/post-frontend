import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { ToastService } from '../../core/toast.service';
import { Venta, VentaResumen } from '../../core/models';
import { VentasService } from '../../services/ventas.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { clasesMetodoPago, textoMetodoPago } from '../../shared/metodo-pago';
import { esPorPeso, simboloUnidad } from '../../shared/unidad-venta';

const formatoCantidad = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 9,
});

/**
 * Detalle de una venta: ítems, pagos (con vuelto si hubo efectivo) y total oficial.
 * Permite anularla con confirmación; el back solo acepta anular con la caja abierta.
 */
@Component({
  selector: 'app-venta-detalle-dialog',
  imports: [AppIcon, ConfirmDialog, MonedaPipe, FechaHoraPipe],
  template: `
    <div
      class="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink-950/50 p-4"
      role="presentation"
      (click)="cerrado.emit()"
      (keydown.escape)="cerrado.emit()"
    >
      <section
        class="w-full max-w-xl rounded-2xl border border-ink-800/60 bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Detalle de la venta"
        (click)="$event.stopPropagation()"
      >
        <div class="flex items-start justify-between gap-3">
          <div>
            <h2 class="flex flex-wrap items-center gap-2 text-xl font-bold text-stone-800">
              Venta #{{ venta().id }}
              @if (detalle(); as d) {
                <span
                  class="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold"
                  [class]="clasesMetodoPago(d.metodo_pago)"
                >
                  {{ textoMetodoPago(d.metodo_pago) }}
                </span>
                @if (d.anulada) {
                  <span
                    class="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-600"
                    >Anulada</span
                  >
                }
              }
            </h2>
            <p class="mt-1 text-sm text-stone-500">
              {{ venta().fecha | fechaHora }}
              @if (venta().usuario) {
                · {{ venta().usuario }}
              }
            </p>
          </div>
          <button
            type="button"
            (click)="cerrado.emit()"
            aria-label="Cerrar detalle"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50"
          >
            <app-icon name="x" class="h-5 w-5" />
          </button>
        </div>

        @if (cargando()) {
          <div class="mt-6 animate-pulse" aria-label="Cargando detalle">
            <div class="h-24 rounded-xl bg-stone-100"></div>
            <div class="mt-3 h-24 rounded-xl bg-stone-100"></div>
          </div>
        } @else if (error()) {
          <div class="mt-6" role="alert">
            <p
              class="rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            >
              {{ error() }}
            </p>
            <button
              type="button"
              (click)="cargarDetalle()"
              class="mt-4 h-11 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:opacity-90"
            >
              Reintentar
            </button>
          </div>
        } @else if (detalle(); as d) {
          <div class="mt-5 overflow-x-auto">
            <table class="w-full text-left text-sm">
              <thead>
                <tr
                  class="border-b border-stone-200 text-xs tracking-wide text-stone-500 uppercase"
                >
                  <th class="py-2 pr-3 font-semibold">Producto</th>
                  <th class="py-2 pr-3 font-semibold">Cant.</th>
                  <th class="py-2 pr-3 font-semibold">P. unitario</th>
                  <th class="py-2 text-right font-semibold">Subtotal</th>
                </tr>
              </thead>
              <tbody>
                @for (item of d.items; track $index) {
                  <tr class="border-b border-stone-100 last:border-0">
                    <td class="py-2.5 pr-3 font-medium text-stone-800">
                      {{ item.nombre_producto }}
                    </td>
                    <td class="py-2.5 pr-3 text-stone-700">
                      {{ formatearCantidad(item.cantidad) }}
                      {{ simboloUnidad(item.unidad_venta) }}
                    </td>
                    <td class="py-2.5 pr-3 text-stone-700">
                      {{ item.precio_unitario | moneda }}
                      @if (esPorPeso(item.unidad_venta)) {
                        <span class="text-xs font-semibold text-stone-500"> / kg</span>
                      }
                    </td>
                    <td class="py-2.5 text-right font-semibold text-stone-800">
                      {{ item.subtotal | moneda }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="mt-5 rounded-2xl bg-stone-50 p-4">
            <h3 class="text-sm font-bold tracking-wide text-stone-500 uppercase">Pagos</h3>
            <ul class="mt-2 flex flex-col gap-1.5">
              @for (pago of d.pagos; track $index) {
                <li class="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span class="font-semibold text-stone-800">{{
                    textoMetodoPago(pago.metodo)
                  }}</span>
                  <span class="text-stone-600">
                    {{ pago.monto | moneda }}
                    @if (pago.metodo === 'efectivo' && pago.monto_recibido !== null) {
                      <span class="text-stone-500">
                        · Recibido {{ pago.monto_recibido | moneda }} · Vuelto
                        {{ pago.vuelto | moneda }}
                      </span>
                    }
                  </span>
                </li>
              }
            </ul>
            <div class="mt-3 flex items-center justify-between border-t border-stone-200 pt-3">
              <span class="text-sm font-bold tracking-wide text-stone-600 uppercase"
                >Total oficial</span
              >
              <span class="text-2xl font-bold text-stone-800">{{ d.total | moneda }}</span>
            </div>
          </div>

          @if (errorAccion()) {
            <p
              class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
              role="alert"
            >
              {{ errorAccion() }}
            </p>
          }

          @if (d.anulada) {
            <p class="mt-5 rounded-xl bg-stone-100 px-4 py-3 text-sm font-medium text-stone-600">
              Esta venta está anulada y no suma en los totales del turno.
            </p>
          } @else {
            <div
              class="mt-6 flex items-center justify-between gap-3 border-t border-stone-200 pt-5"
            >
              <button
                type="button"
                (click)="confirmarAnular.set(true)"
                [disabled]="anulando()"
                class="flex h-12 items-center gap-2 rounded-xl border border-danger-600/40 bg-white px-5
                       text-sm font-bold text-danger-700 transition-colors hover:bg-danger-50 disabled:opacity-50"
              >
                <app-icon name="trash" class="h-5 w-5" />
                Anular venta
              </button>
              <button
                type="button"
                (click)="cerrado.emit()"
                class="h-12 rounded-xl bg-brand-600 px-6 text-base font-bold text-white transition-opacity hover:opacity-90"
              >
                Cerrar
              </button>
            </div>
          }
        }
      </section>
    </div>

    @if (confirmarAnular()) {
      <app-confirm-dialog
        title="Anular la venta"
        [message]="
          'Se va a anular la venta #' +
          venta().id +
          ' por ' +
          formatearMonto(detalle()?.total ?? venta().total) +
          '. Solo es posible con la caja abierta y no se puede deshacer.'
        "
        confirmLabel="Sí, anular venta"
        cancelLabel="No, dejarla"
        [dangerous]="true"
        (confirmed)="anular()"
        (cancelled)="confirmarAnular.set(false)"
      />
    }
  `,
})
export class VentaDetalleDialog implements OnInit {
  private readonly ventasService = inject(VentasService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  readonly venta = input.required<VentaResumen>();
  readonly cerrado = output<void>();
  /** Tras anular (o ante un 409 que cambia el estado): el padre refresca lista y KPIs. */
  readonly anulada = output<void>();

  protected readonly cargando = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly detalle = signal<Venta | null>(null);
  protected readonly anulando = signal(false);
  protected readonly errorAccion = signal<string | null>(null);
  protected readonly confirmarAnular = signal(false);

  protected readonly textoMetodoPago = textoMetodoPago;
  protected readonly clasesMetodoPago = clasesMetodoPago;
  protected readonly esPorPeso = esPorPeso;
  protected readonly simboloUnidad = simboloUnidad;

  ngOnInit(): void {
    this.cargarDetalle();
  }

  protected cargarDetalle(): void {
    this.cargando.set(true);
    this.error.set(null);
    this.ventasService
      .obtener(this.venta().id)
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (venta) => this.detalle.set(venta),
        error: (err: unknown) => this.error.set(mensajeErrorHttp(err)),
      });
  }

  protected anular(): void {
    this.confirmarAnular.set(false);
    this.anulando.set(true);
    this.errorAccion.set(null);
    this.ventasService
      .anular(this.venta().id)
      .pipe(
        finalize(() => this.anulando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (ventaActualizada) => {
          this.detalle.set(ventaActualizada);
          this.toasts.exito('Venta anulada correctamente.');
          this.anulada.emit();
        },
        error: (err: unknown) => {
          this.errorAccion.set(mensajeErrorHttp(err));
          if (err instanceof HttpErrorResponse && err.status === 409) {
            // El estado cambió en el servidor (caja cerrada / ya anulada): refrescar todo.
            this.anulada.emit();
            this.cargarDetalle();
          }
        },
      });
  }

  protected formatearCantidad(cantidad: number): string {
    return formatoCantidad.format(cantidad);
  }

  protected formatearMonto(monto: number): string {
    return new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
    }).format(monto);
  }
}
