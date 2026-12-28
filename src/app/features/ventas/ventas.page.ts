import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { MetodoVenta, ResumenReportes, VentaResumen } from '../../core/models';
import { ReportesService } from '../../services/reportes.service';
import { VentasService } from '../../services/ventas.service';
import { AppIcon } from '../../shared/icons/app-icon';
import { hoyLocal } from '../../shared/fecha-local';
import { clasesMetodoPago, textoMetodoPago } from '../../shared/metodo-pago';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { VentaDetalleDialog } from './venta-detalle-dialog';

const LIMITE = 20;
const METODOS_CON_CONTEO: readonly (MetodoVenta | null)[] = [
  null,
  'efectivo',
  'transferencia',
  'mixto',
];

/**
 * Ventas de hoy (según `docs/referencias/listado_de_ventas.JPG`):
 * KPIs del rango desde `/reportes/resumen`, filtros por fecha/método/anuladas
 * y lista paginada. El detalle (ítems y pagos) se abre en diálogo.
 * Los montos de los KPIs siempre vienen del back.
 */
@Component({
  selector: 'app-ventas-page',
  imports: [RouterLink, AppIcon, MonedaPipe, FechaHoraPipe, VentaDetalleDialog],
  template: `
    <div class="mx-auto w-full max-w-6xl">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-stone-800">
            {{ esHoy() ? 'Ventas de hoy' : 'Ventas del rango' }}
          </h1>
          <p class="mt-1 text-sm text-stone-500">
            Almacen Norma · Resumen del turno actual y ventas anteriores.
          </p>
        </div>
        <button
          type="button"
          (click)="cargarTodo()"
          [disabled]="cargando() || cargandoResumen()"
          class="flex h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm
                 font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
        >
          <app-icon name="receipt" class="h-5 w-5" />
          Actualizar
        </button>
      </div>

      <div class="mt-6 grid gap-4 sm:grid-cols-3">
        <div class="rounded-2xl border border-ink-300 bg-white p-5 shadow-sm">
          <p class="flex items-center justify-between text-sm font-bold text-stone-700">
            {{ esHoy() ? 'Total vendido hoy' : 'Total vendido en el rango' }}
            <app-icon name="calculator" class="h-5 w-5 text-stone-400" />
          </p>
          <p class="mt-2 text-3xl font-bold text-stone-800">
            {{ resumen()?.total | moneda }}
          </p>
          <p class="mt-1 text-sm text-stone-500">
            @if (resumen(); as r) {
              {{ r.cantidad_ventas }} venta(s) · Ticket promedio {{ r.ticket_promedio | moneda }}
            } @else {
              —
            }
          </p>
        </div>
        <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p class="flex items-center justify-between text-sm font-bold text-stone-700">
            En Efectivo
            <app-icon name="cash" class="h-5 w-5 text-brand-700" />
          </p>
          <p class="mt-2 text-3xl font-bold text-brand-700">
            {{ resumen()?.por_metodo?.efectivo | moneda }}
          </p>
          <p class="mt-1 text-sm text-stone-500">
            @if (conteoEfectivo() !== null) {
              {{ conteoEfectivo() }} venta(s) solo en efectivo
            } @else {
              —
            }
          </p>
        </div>
        <div class="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
          <p class="flex items-center justify-between text-sm font-bold text-stone-700">
            Por Transferencia
            <app-icon name="bank" class="h-5 w-5 text-ink-800" />
          </p>
          <p class="mt-2 text-3xl font-bold text-ink-800">
            {{ resumen()?.por_metodo?.transferencia | moneda }}
          </p>
          <p class="mt-1 text-sm text-stone-500">
            @if (conteoTransferencia() !== null) {
              {{ conteoTransferencia() }} venta(s) solo por transferencia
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
          No se pudieron cargar los totales: {{ errorResumen() }}
        </p>
      }

      <section
        class="mt-6 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
        aria-label="Filtros de ventas"
      >
        <div class="flex flex-wrap items-end gap-4">
          <div
            class="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Filtrar por método de pago"
          >
            <button
              type="button"
              (click)="elegirMetodo(null)"
              [attr.aria-pressed]="metodoActivo() === null"
              class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="metodoActivo() === null"
              [class.text-white]="metodoActivo() === null"
              [class.border]="metodoActivo() !== null"
              [class.border-stone-300]="metodoActivo() !== null"
              [class.bg-white]="metodoActivo() !== null"
              [class.text-stone-700]="metodoActivo() !== null"
            >
              <app-icon name="grid" class="h-4 w-4" />
              Todas
              @if (conteoTodas() !== null) {
                ({{ conteoTodas() }})
              }
            </button>
            <button
              type="button"
              (click)="elegirMetodo('efectivo')"
              [attr.aria-pressed]="metodoActivo() === 'efectivo'"
              class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="metodoActivo() === 'efectivo'"
              [class.text-white]="metodoActivo() === 'efectivo'"
              [class.border]="metodoActivo() !== 'efectivo'"
              [class.border-stone-300]="metodoActivo() !== 'efectivo'"
              [class.bg-white]="metodoActivo() !== 'efectivo'"
              [class.text-stone-700]="metodoActivo() !== 'efectivo'"
            >
              <app-icon name="cash" class="h-4 w-4" />
              Solo Efectivo
              @if (conteoEfectivo() !== null) {
                ({{ conteoEfectivo() }})
              }
            </button>
            <button
              type="button"
              (click)="elegirMetodo('transferencia')"
              [attr.aria-pressed]="metodoActivo() === 'transferencia'"
              class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="metodoActivo() === 'transferencia'"
              [class.text-white]="metodoActivo() === 'transferencia'"
              [class.border]="metodoActivo() !== 'transferencia'"
              [class.border-stone-300]="metodoActivo() !== 'transferencia'"
              [class.bg-white]="metodoActivo() !== 'transferencia'"
              [class.text-stone-700]="metodoActivo() !== 'transferencia'"
            >
              <app-icon name="bank" class="h-4 w-4" />
              Solo Transferencia
              @if (conteoTransferencia() !== null) {
                ({{ conteoTransferencia() }})
              }
            </button>
            <button
              type="button"
              (click)="elegirMetodo('mixto')"
              [attr.aria-pressed]="metodoActivo() === 'mixto'"
              class="flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="metodoActivo() === 'mixto'"
              [class.text-white]="metodoActivo() === 'mixto'"
              [class.border]="metodoActivo() !== 'mixto'"
              [class.border-stone-300]="metodoActivo() !== 'mixto'"
              [class.bg-white]="metodoActivo() !== 'mixto'"
              [class.text-stone-700]="metodoActivo() !== 'mixto'"
            >
              <app-icon name="plus" class="h-4 w-4" />
              Mixto
              @if (conteoMixto() !== null) {
                ({{ conteoMixto() }})
              }
            </button>
          </div>

          <a
            routerLink="/caja"
            class="ml-auto flex h-11 items-center gap-2 rounded-xl bg-peach-200 px-4 text-sm font-bold
                   text-peach-800 transition-colors hover:bg-peach-300"
          >
            <app-icon name="lock" class="h-4 w-4" />
            Cerrar caja del día
          </a>
        </div>

        <div class="mt-4 flex flex-wrap items-end gap-4">
          <div>
            <label for="ventas-desde" class="text-sm font-semibold text-stone-800">Desde</label>
            <input
              id="ventas-desde"
              type="date"
              [value]="desde()"
              (change)="alCambiarDesde($event)"
              class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
          </div>
          <div>
            <label for="ventas-hasta" class="text-sm font-semibold text-stone-800">Hasta</label>
            <input
              id="ventas-hasta"
              type="date"
              [value]="hasta()"
              (change)="alCambiarHasta($event)"
              class="mt-1.5 h-11 rounded-xl border border-stone-300 bg-white px-3 text-base"
            />
          </div>
          <label
            class="flex h-11 cursor-pointer items-center gap-2 text-sm font-medium text-stone-700"
          >
            <input
              id="incluir-anuladas"
              type="checkbox"
              [checked]="incluirAnuladas()"
              (change)="alCambiarAnuladas($event)"
              class="h-5 w-5 rounded border-stone-300 accent-brand-600"
            />
            Incluir anuladas
          </label>
          @if (filtrosActivos()) {
            <button
              type="button"
              (click)="limpiarFiltros()"
              class="h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Limpiar filtros
            </button>
          }
        </div>

        @if (errorFiltros()) {
          <p class="mt-3 text-xs font-medium text-danger-600" role="alert">{{ errorFiltros() }}</p>
        }
      </section>

      <h2 class="mt-8 text-xl font-bold text-stone-800">Últimas ventas</h2>

      @if (errorCarga()) {
        <div class="mt-4 rounded-2xl border border-danger-600/30 bg-white p-6" role="alert">
          <p class="font-semibold text-danger-700">No se pudo cargar la lista de ventas.</p>
          <p class="mt-1 text-sm text-stone-500">{{ errorCarga() }}</p>
          <button
            type="button"
            (click)="cargarTodo()"
            class="mt-4 h-11 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:opacity-90"
          >
            Reintentar
          </button>
        </div>
      } @else if (cargando()) {
        <div class="mt-4 flex animate-pulse flex-col gap-3" aria-label="Cargando ventas">
          <div class="h-24 rounded-2xl bg-white"></div>
          <div class="h-24 rounded-2xl bg-white"></div>
          <div class="h-24 rounded-2xl bg-white"></div>
        </div>
      } @else if (ventas().length === 0) {
        <div class="mt-4 rounded-2xl border border-stone-200 bg-white p-8 text-center">
          <p class="font-semibold text-stone-800">No hay ventas en este rango.</p>
          <p class="mt-1 text-sm text-stone-500">
            Probá con otro rango de fechas o limpiá los filtros.
          </p>
          @if (filtrosActivos()) {
            <button
              type="button"
              (click)="limpiarFiltros()"
              class="mt-4 h-11 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
            >
              Limpiar filtros
            </button>
          }
        </div>
      } @else {
        <ul class="mt-4 flex flex-col gap-3">
          @for (venta of ventas(); track venta.id) {
            <li>
              <button
                type="button"
                (click)="abrirDetalle(venta)"
                [attr.aria-label]="'Ver detalle de la venta ' + venta.id"
                class="group block w-full cursor-pointer rounded-2xl border border-stone-200 bg-white p-5 text-left shadow-sm transition-all hover:border-ink-300 hover:bg-ink-50/30 hover:shadow"
                [class.opacity-60]="venta.anulada"
              >
                <span class="flex flex-wrap items-center gap-3">
                  <span class="font-mono text-lg font-bold text-stone-800">{{
                    venta.fecha | fechaHora
                  }}</span>
                  <span
                    class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold"
                    [class]="clasesMetodoPago(venta.metodo_pago)"
                  >
                    <app-icon
                      [name]="
                        venta.metodo_pago === 'efectivo'
                          ? 'cash'
                          : venta.metodo_pago === 'transferencia'
                            ? 'bank'
                            : 'grid'
                      "
                      class="h-3.5 w-3.5"
                    />
                    {{ textoMetodoPago(venta.metodo_pago) }}
                  </span>
                  @if (venta.anulada) {
                    <span
                      class="rounded-full bg-stone-200 px-2.5 py-0.5 text-xs font-bold text-stone-600"
                      >Anulada</span
                    >
                  }
                  <span
                    class="ml-auto text-xl font-bold text-ink-800"
                    [class.line-through]="venta.anulada"
                  >
                    {{ venta.total | moneda }}
                  </span>
                </span>
                <span class="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <span class="text-sm text-stone-500">
                    Venta #{{ venta.id }}
                    @if (venta.usuario) {
                      · {{ venta.usuario }}
                    }
                  </span>
                  <span
                    class="inline-flex h-9 items-center gap-1.5 rounded-xl border border-ink-200 bg-ink-50 px-3.5 text-sm font-semibold text-ink-800 transition-colors group-hover:border-ink-800 group-hover:bg-ink-800 group-hover:text-white"
                  >
                    <app-icon name="eye" class="h-4 w-4" />
                    Ver detalle
                  </span>
                </span>
              </button>
            </li>
          }
        </ul>

        <div class="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            (click)="cargarPagina(pagina() - 1)"
            [disabled]="pagina() <= 1 || cargando()"
            class="h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            Anterior
          </button>
          <span class="text-sm font-medium text-stone-600">
            Página {{ pagina() }} de {{ totalPaginas() }} · {{ total() }} venta(s)
          </span>
          <button
            type="button"
            (click)="cargarPagina(pagina() + 1)"
            [disabled]="pagina() >= totalPaginas() || cargando()"
            class="h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
          >
            Siguiente
          </button>
        </div>
      }
    </div>

    @if (ventaEnDetalle(); as venta) {
      <app-venta-detalle-dialog
        [venta]="venta"
        (cerrado)="ventaEnDetalle.set(null)"
        (anulada)="cargarTodo()"
      />
    }
  `,
})
export class VentasPage implements OnInit {
  private readonly ventasService = inject(VentasService);
  private readonly reportesService = inject(ReportesService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly ventas = signal<readonly VentaResumen[]>([]);
  protected readonly total = signal(0);
  protected readonly pagina = signal(1);
  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly resumen = signal<ResumenReportes | null>(null);
  protected readonly cargandoResumen = signal(true);
  protected readonly errorResumen = signal<string | null>(null);

  protected readonly desde = signal(hoyLocal());
  protected readonly hasta = signal(hoyLocal());
  protected readonly metodoActivo = signal<MetodoVenta | null>(null);
  protected readonly incluirAnuladas = signal(false);
  protected readonly errorFiltros = signal<string | null>(null);

  protected readonly conteoTodas = signal<number | null>(null);
  protected readonly conteoEfectivo = signal<number | null>(null);
  protected readonly conteoTransferencia = signal<number | null>(null);
  protected readonly conteoMixto = signal<number | null>(null);

  protected readonly ventaEnDetalle = signal<VentaResumen | null>(null);
  private resumenSub?: Subscription;
  private listaSub?: Subscription;
  private conteosSubs: Subscription[] = [];

  protected readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.total() / LIMITE)));

  protected readonly esHoy = computed(
    () => this.desde() === hoyLocal() && this.hasta() === hoyLocal(),
  );

  protected readonly filtrosActivos = computed(
    () => !this.esHoy() || this.metodoActivo() !== null || this.incluirAnuladas(),
  );

  protected readonly textoMetodoPago = textoMetodoPago;
  protected readonly clasesMetodoPago = clasesMetodoPago;

  ngOnInit(): void {
    this.cargarTodo();
  }

  protected cargarTodo(): void {
    this.cargarResumen();
    this.cargarConteos();
    this.cargarPagina(this.pagina());
  }

  private parametrosRango() {
    return {
      desde: this.desde(),
      hasta: this.hasta(),
      ...(this.incluirAnuladas() ? { incluir_anuladas: true as const } : {}),
    };
  }

  private cargarResumen(): void {
    this.resumenSub?.unsubscribe();
    this.cargandoResumen.set(true);
    this.errorResumen.set(null);
    this.resumenSub = this.reportesService
      .resumen({ desde: this.desde(), hasta: this.hasta() })
      .pipe(
        finalize(() => this.cargandoResumen.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => this.resumen.set(respuesta),
        error: (err: unknown) => this.errorResumen.set(mensajeErrorHttp(err)),
      });
  }

  private asignarConteo(metodo: MetodoVenta | null, total: number): void {
    if (metodo === null) this.conteoTodas.set(total);
    else if (metodo === 'efectivo') this.conteoEfectivo.set(total);
    else if (metodo === 'transferencia') this.conteoTransferencia.set(total);
    else if (metodo === 'mixto') this.conteoMixto.set(total);
  }

  private cargarConteos(): void {
    for (const sub of this.conteosSubs) sub.unsubscribe();
    this.conteosSubs = [];
    const activo = this.metodoActivo();
    for (const metodo of METODOS_CON_CONTEO) {
      if (metodo === activo) continue;
      const sub = this.ventasService
        .listar({
          ...this.parametrosRango(),
          pagina: 1,
          limite: 1,
          ...(metodo ? { metodo_pago: metodo } : {}),
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: (respuesta) => this.asignarConteo(metodo, respuesta.total),
          error: () => {
            // Sin conteo el chip se muestra sin número; la lista muestra su propio error si falla.
          },
        });
      this.conteosSubs.push(sub);
    }
  }

  protected cargarPagina(pagina: number): void {
    this.listaSub?.unsubscribe();
    const destino = Math.min(Math.max(1, pagina), Math.max(1, this.totalPaginas()));
    this.pagina.set(destino);
    this.cargando.set(true);
    this.errorCarga.set(null);
    const metodo = this.metodoActivo();
    this.listaSub = this.ventasService
      .listar({
        ...this.parametrosRango(),
        pagina: destino,
        limite: LIMITE,
        ...(metodo ? { metodo_pago: metodo } : {}),
      })
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.ventas.set(respuesta.ventas);
          this.total.set(respuesta.total);
          this.pagina.set(respuesta.pagina);
          this.asignarConteo(metodo, respuesta.total);
          if (respuesta.ventas.length === 0 && respuesta.total > 0) {
            const ultima = Math.ceil(respuesta.total / LIMITE);
            if (respuesta.pagina > ultima) this.cargarPagina(ultima);
          }
        },
        error: (err: unknown) => this.errorCarga.set(mensajeErrorHttp(err)),
      });
  }

  protected elegirMetodo(metodo: MetodoVenta | null): void {
    this.metodoActivo.set(metodo);
    this.pagina.set(1);
    this.cargarPagina(1);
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
    if (this.desde() > this.hasta()) {
      this.errorFiltros.set('La fecha desde no puede ser mayor que la fecha hasta.');
      return;
    }
    this.errorFiltros.set(null);
    this.pagina.set(1);
    this.cargarTodo();
  }

  protected alCambiarAnuladas(evento: Event): void {
    this.incluirAnuladas.set((evento.target as HTMLInputElement).checked);
    this.pagina.set(1);
    this.cargarTodo();
  }

  protected limpiarFiltros(): void {
    this.desde.set(hoyLocal());
    this.hasta.set(hoyLocal());
    this.metodoActivo.set(null);
    this.incluirAnuladas.set(false);
    this.errorFiltros.set(null);
    this.pagina.set(1);
    this.cargarTodo();
  }

  protected abrirDetalle(venta: VentaResumen): void {
    this.ventaEnDetalle.set(venta);
  }
}
