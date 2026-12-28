import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { ReportePorDia, ReporteTopProductos, ResumenReportes } from '../../core/models';
import { ReportesService } from '../../services/reportes.service';
import { AppIcon } from '../../shared/icons/app-icon';
import { hoyLocal, sumarDias } from '../../shared/fecha-local';
import { FechaCortaPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { simboloUnidad } from '../../shared/unidad-venta';

type Preset = 'hoy' | 'ayer' | '7d' | '30d' | 'personalizado';

const formatoCantidad = new Intl.NumberFormat('es-AR', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 9,
});

/**
 * Reportes por rango de fechas: KPIs, desglose por método y por día
 * (barras CSS, sin librería de gráficos) y productos más vendidos.
 * Todos los montos vienen del back (`/reportes/*`).
 */
@Component({
  selector: 'app-reportes-page',
  imports: [AppIcon, MonedaPipe, FechaCortaPipe],
  template: `
    <div class="mx-auto w-full max-w-6xl">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-stone-800">Reportes</h1>
          <p class="mt-1 text-sm text-stone-500">
            Del {{ desde() | fechaCorta }} al {{ hasta() | fechaCorta }} · Solo ventas no anuladas
            en los totales.
          </p>
        </div>
        <button
          type="button"
          (click)="cargarTodo()"
          [disabled]="cargandoResumen() || cargandoPorDia() || cargandoTop()"
          class="flex h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm
                 font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
        >
          <app-icon name="receipt" class="h-5 w-5" />
          Actualizar
        </button>
      </div>

      <section
        class="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
        aria-label="Período del reporte"
      >
        <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Períodos rápidos">
          @for (opcion of presets; track opcion.valor) {
            <button
              type="button"
              (click)="elegirPreset(opcion.valor)"
              [attr.aria-pressed]="preset() === opcion.valor"
              class="flex h-11 items-center rounded-xl px-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="preset() === opcion.valor"
              [class.text-white]="preset() === opcion.valor"
              [class.border]="preset() !== opcion.valor"
              [class.border-stone-300]="preset() !== opcion.valor"
              [class.bg-white]="preset() !== opcion.valor"
              [class.text-stone-700]="preset() !== opcion.valor"
            >
              {{ opcion.etiqueta }}
            </button>
          }
        </div>

        <div class="mt-4 flex flex-wrap items-end gap-4">
          <div>
            <label for="reporte-desde" class="text-sm font-semibold text-stone-800">Desde</label>
            <input
              id="reporte-desde"
              type="date"
              [value]="desde()"
              (change)="alCambiarDesde($event)"
              class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
          </div>
          <div>
            <label for="reporte-hasta" class="text-sm font-semibold text-stone-800">Hasta</label>
            <input
              id="reporte-hasta"
              type="date"
              [value]="hasta()"
              (change)="alCambiarHasta($event)"
              class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
          </div>
          @if (preset() === 'personalizado') {
            <span
              class="flex h-11 items-center rounded-full bg-peach-100 px-3 text-xs font-bold text-peach-800"
            >
              Período personalizado
            </span>
          }
        </div>

        @if (errorFiltros()) {
          <p class="mt-3 text-xs font-medium text-danger-600" role="alert">{{ errorFiltros() }}</p>
        }
      </section>

      <div class="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-2xl border border-ink-300 bg-white p-5 shadow-sm">
          <p class="flex items-center justify-between text-sm font-bold text-stone-700">
            Total vendido
            <app-icon name="calculator" class="h-5 w-5 text-stone-400" />
          </p>
          <p class="mt-2 text-3xl font-bold text-stone-800">{{ resumen()?.total | moneda }}</p>
          <p class="mt-1 text-sm text-stone-500">En el período elegido</p>
        </div>
        <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p class="flex items-center justify-between text-sm font-bold text-stone-700">
            Cantidad de ventas
            <app-icon name="receipt" class="h-5 w-5 text-stone-400" />
          </p>
          <p class="mt-2 text-3xl font-bold text-stone-800">
            {{ resumen()?.cantidad_ventas ?? '—' }}
          </p>
          <p class="mt-1 text-sm text-stone-500">Ventas no anuladas</p>
        </div>
        <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p class="flex items-center justify-between text-sm font-bold text-stone-700">
            Ticket promedio
            <app-icon name="tag" class="h-5 w-5 text-stone-400" />
          </p>
          <p class="mt-2 text-3xl font-bold text-stone-800">
            {{ resumen()?.ticket_promedio | moneda }}
          </p>
          <p class="mt-1 text-sm text-stone-500">Por venta concretada</p>
        </div>
        <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p class="flex items-center justify-between text-sm font-bold text-stone-700">
            Anuladas en el período
            <app-icon name="x" class="h-5 w-5 text-stone-400" />
          </p>
          <p class="mt-2 text-3xl font-bold text-stone-800">
            @if (resumen(); as r) {
              {{ r.anuladas.cantidad }}
            } @else {
              —
            }
          </p>
          <p class="mt-1 text-sm text-stone-500">
            @if (resumen(); as r) {
              {{ r.anuladas.total | moneda }} que no suman al total
            } @else {
              —
            }
          </p>
        </div>
      </div>

      @if (errorResumen()) {
        <p
          class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
          role="alert"
        >
          No se pudo cargar el resumen: {{ errorResumen() }}
        </p>
      }

      <div class="mt-6 grid items-start gap-6 lg:grid-cols-2">
        <section
          class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
          aria-label="Ventas por método de pago"
        >
          <h2 class="text-lg font-bold text-stone-800">Por método de pago</h2>
          <p class="mt-1 text-sm text-stone-500">
            Montos cobrados (las ventas mixtas suman su parte en cada medio).
          </p>

          @if (errorResumen()) {
            <p class="mt-4 text-sm text-danger-700">Sin datos por método.</p>
          } @else if (cargandoResumen()) {
            <p class="mt-4 text-sm text-stone-500">Cargando…</p>
          } @else if (resumen(); as r) {
            <ul class="mt-5 flex flex-col gap-4">
              <li>
                <div class="flex items-center justify-between gap-3 text-sm">
                  <span class="flex items-center gap-2 font-semibold text-stone-800">
                    <app-icon name="cash" class="h-4 w-4 text-brand-700" /> Efectivo
                  </span>
                  <span class="font-bold text-stone-800">{{ r.por_metodo.efectivo | moneda }}</span>
                </div>
                <div class="mt-1.5 h-3 overflow-hidden rounded-full bg-stone-100">
                  <div
                    class="h-full rounded-full bg-brand-600"
                    [style.width.%]="porcentaje(r.por_metodo.efectivo, r.total)"
                  ></div>
                </div>
              </li>
              <li>
                <div class="flex items-center justify-between gap-3 text-sm">
                  <span class="flex items-center gap-2 font-semibold text-stone-800">
                    <app-icon name="bank" class="h-4 w-4 text-ink-800" /> Transferencia
                  </span>
                  <span class="font-bold text-stone-800">{{
                    r.por_metodo.transferencia | moneda
                  }}</span>
                </div>
                <div class="mt-1.5 h-3 overflow-hidden rounded-full bg-stone-100">
                  <div
                    class="h-full rounded-full bg-ink-800"
                    [style.width.%]="porcentaje(r.por_metodo.transferencia, r.total)"
                  ></div>
                </div>
              </li>
              @if (r.por_metodo.tarjeta > 0) {
                <li>
                  <div class="flex items-center justify-between gap-3 text-sm">
                    <span class="flex items-center gap-2 font-semibold text-stone-800">
                      <app-icon name="grid" class="h-4 w-4 text-stone-400" /> Otro medio
                    </span>
                    <span class="font-bold text-stone-800">{{
                      r.por_metodo.tarjeta | moneda
                    }}</span>
                  </div>
                  <div class="mt-1.5 h-3 overflow-hidden rounded-full bg-stone-100">
                    <div
                      class="h-full rounded-full bg-stone-400"
                      [style.width.%]="porcentaje(r.por_metodo.tarjeta, r.total)"
                    ></div>
                  </div>
                </li>
              }
            </ul>
          }
        </section>

        <section
          class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
          aria-label="Ventas por día"
        >
          <h2 class="text-lg font-bold text-stone-800">Ventas por día</h2>
          <p class="mt-1 text-sm text-stone-500">Total vendido cada día del período.</p>

          @if (errorPorDia()) {
            <p
              class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
              role="alert"
            >
              {{ errorPorDia() }}
            </p>
          } @else if (cargandoPorDia()) {
            <p class="mt-4 text-sm text-stone-500">Cargando…</p>
          } @else if (porDia()?.dias?.length === 0) {
            <p class="mt-4 rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
              Sin ventas en este período.
            </p>
          } @else if (porDia(); as reporte) {
            <ul class="mt-5 flex flex-col gap-3">
              @for (dia of reporte.dias; track dia.dia) {
                <li>
                  <div class="flex items-center justify-between gap-3 text-sm">
                    <span class="font-semibold text-stone-800">
                      {{ dia.dia | fechaCorta }}
                      <span class="ml-1 font-normal text-stone-500"
                        >({{ dia.cantidad_ventas }} venta(s))</span
                      >
                    </span>
                    <span class="font-bold text-stone-800">{{ dia.total | moneda }}</span>
                  </div>
                  <div class="mt-1 h-2.5 overflow-hidden rounded-full bg-stone-100">
                    <div
                      class="h-full rounded-full bg-brand-500"
                      [style.width.%]="porcentaje(dia.total, maximoPorDia())"
                    ></div>
                  </div>
                </li>
              }
            </ul>
          }
        </section>
      </div>

      <section
        class="mt-6 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
        aria-label="Productos más vendidos"
      >
        <h2 class="text-lg font-bold text-stone-800">Productos más vendidos</h2>
        <p class="mt-1 text-sm text-stone-500">Por monto vendido en el período.</p>

        @if (errorTop()) {
          <p
            class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            role="alert"
          >
            {{ errorTop() }}
          </p>
        } @else if (cargandoTop()) {
          <p class="mt-4 text-sm text-stone-500">Cargando…</p>
        } @else if (top()?.productos?.length === 0) {
          <p class="mt-4 rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
            Todavía no hay productos vendidos en este período.
          </p>
        } @else if (top(); as reporte) {
          <ol class="mt-5 divide-y divide-stone-100">
            @for (
              producto of reporte.productos;
              track producto.producto_id + '-' + producto.unidad_venta;
              let ranking = $index
            ) {
              <li class="flex items-center gap-3 py-3">
                <span
                  class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                  [class.bg-brand-600]="ranking === 0"
                  [class.text-white]="ranking === 0"
                  [class.bg-stone-100]="ranking !== 0"
                  [class.text-stone-600]="ranking !== 0"
                >
                  {{ ranking + 1 }}
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block truncate font-semibold text-stone-800">{{
                    producto.nombre_producto
                  }}</span>
                  <span class="block text-xs text-stone-500">
                    Cantidad vendida: {{ formatearCantidad(producto.cantidad) }}
                    {{ simboloUnidad(producto.unidad_venta) }}
                  </span>
                </span>
                <span class="font-bold text-stone-800">{{ producto.total | moneda }}</span>
              </li>
            }
          </ol>
        }
      </section>
    </div>
  `,
})
export class ReportesPage implements OnInit {
  private readonly reportesService = inject(ReportesService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly presets: readonly {
    valor: Exclude<Preset, 'personalizado'>;
    etiqueta: string;
  }[] = [
    { valor: 'hoy', etiqueta: 'Hoy' },
    { valor: 'ayer', etiqueta: 'Ayer' },
    { valor: '7d', etiqueta: 'Últimos 7 días' },
    { valor: '30d', etiqueta: 'Últimos 30 días' },
  ];

  protected readonly preset = signal<Preset>('hoy');
  protected readonly desde = signal(hoyLocal());
  protected readonly hasta = signal(hoyLocal());
  protected readonly errorFiltros = signal<string | null>(null);

  protected readonly resumen = signal<ResumenReportes | null>(null);
  protected readonly porDia = signal<ReportePorDia | null>(null);
  protected readonly top = signal<ReporteTopProductos | null>(null);

  protected readonly cargandoResumen = signal(true);
  protected readonly cargandoPorDia = signal(true);
  protected readonly cargandoTop = signal(true);
  protected readonly simboloUnidad = simboloUnidad;

  protected readonly errorResumen = signal<string | null>(null);
  protected readonly errorPorDia = signal<string | null>(null);
  protected readonly errorTop = signal<string | null>(null);
  private resumenSub?: Subscription;
  private porDiaSub?: Subscription;
  private topSub?: Subscription;

  protected readonly maximoPorDia = computed(
    () => this.porDia()?.dias.reduce((maximo, dia) => Math.max(maximo, dia.total), 0) ?? 0,
  );

  ngOnInit(): void {
    this.cargarTodo();
  }

  protected elegirPreset(preset: Exclude<Preset, 'personalizado'>): void {
    const hoy = hoyLocal();
    this.preset.set(preset);
    this.errorFiltros.set(null);
    switch (preset) {
      case 'hoy':
        this.desde.set(hoy);
        this.hasta.set(hoy);
        break;
      case 'ayer':
        this.desde.set(sumarDias(hoy, -1));
        this.hasta.set(sumarDias(hoy, -1));
        break;
      case '7d':
        this.desde.set(sumarDias(hoy, -6));
        this.hasta.set(hoy);
        break;
      case '30d':
        this.desde.set(sumarDias(hoy, -29));
        this.hasta.set(hoy);
        break;
    }
    this.cargarTodo();
  }

  protected alCambiarDesde(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (!valor) return;
    this.desde.set(valor);
    this.validarYCargar();
  }

  protected alCambiarHasta(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    if (!valor) return;
    this.hasta.set(valor);
    this.validarYCargar();
  }

  private validarYCargar(): void {
    this.preset.set('personalizado');
    if (this.desde() > this.hasta()) {
      this.errorFiltros.set('La fecha desde no puede ser mayor que la fecha hasta.');
      return;
    }
    this.errorFiltros.set(null);
    this.cargarTodo();
  }

  protected cargarTodo(): void {
    this.cargarResumen();
    this.cargarPorDia();
    this.cargarTop();
  }

  private parametros() {
    return { desde: this.desde(), hasta: this.hasta() };
  }

  private cargarResumen(): void {
    this.resumenSub?.unsubscribe();
    this.cargandoResumen.set(true);
    this.errorResumen.set(null);
    this.resumenSub = this.reportesService
      .resumen(this.parametros())
      .pipe(
        finalize(() => this.cargandoResumen.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => this.resumen.set(respuesta),
        error: (err: unknown) => this.errorResumen.set(mensajeErrorHttp(err)),
      });
  }

  private cargarPorDia(): void {
    this.porDiaSub?.unsubscribe();
    this.cargandoPorDia.set(true);
    this.errorPorDia.set(null);
    this.porDiaSub = this.reportesService
      .porDia(this.parametros())
      .pipe(
        finalize(() => this.cargandoPorDia.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => this.porDia.set(respuesta),
        error: (err: unknown) => this.errorPorDia.set(mensajeErrorHttp(err)),
      });
  }

  private cargarTop(): void {
    this.topSub?.unsubscribe();
    this.cargandoTop.set(true);
    this.errorTop.set(null);
    this.topSub = this.reportesService
      .topProductos({ ...this.parametros(), limite: 10 })
      .pipe(
        finalize(() => this.cargandoTop.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => this.top.set(respuesta),
        error: (err: unknown) => this.errorTop.set(mensajeErrorHttp(err)),
      });
  }

  protected porcentaje(valor: number, base: number): number {
    if (!base || base <= 0) return 0;
    return Math.round((valor / base) * 1000) / 10;
  }

  protected formatearCantidad(cantidad: number): string {
    return formatoCantidad.format(cantidad);
  }
}
