import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { MetodoVenta, ResumenReportes, VentaResumen } from '../../core/models';
import { ReportesService } from '../../services/reportes.service';
import { VentasService } from '../../services/ventas.service';
import { hoyLocal } from '../../shared/fecha-local';
import { AppIcon } from '../../shared/icons/app-icon';
import { VentaDetalleDialog } from './venta-detalle-dialog';
import { VentasFiltros } from './ventas-filtros';
import { VentasKpis } from './ventas-kpis';
import { VentasLista } from './ventas-lista';

const LIMITE = 20;
const METODOS_CON_CONTEO: readonly (MetodoVenta | null)[] = [
  null,
  'efectivo',
  'transferencia',
  'mixto',
];

/**
 * Contenedor de la pantalla Ventas:
 * coordina KPIs desde `/reportes/resumen`, filtros con conteos, listado paginado y detalle.
 */
@Component({
  selector: 'app-ventas-page',
  imports: [AppIcon, VentasKpis, VentasFiltros, VentasLista, VentaDetalleDialog],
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

      <app-ventas-kpis
        [resumen]="resumen()"
        [esHoy]="esHoy()"
        [conteoEfectivo]="conteoEfectivo()"
        [conteoTransferencia]="conteoTransferencia()"
        [error]="errorResumen()"
      />

      <app-ventas-filtros
        [metodoActivo]="metodoActivo()"
        [desde]="desde()"
        [hasta]="hasta()"
        [incluirAnuladas]="incluirAnuladas()"
        [filtrosActivos]="filtrosActivos()"
        [errorFiltros]="errorFiltros()"
        [conteoTodas]="conteoTodas()"
        [conteoEfectivo]="conteoEfectivo()"
        [conteoTransferencia]="conteoTransferencia()"
        [conteoMixto]="conteoMixto()"
        (metodoElegido)="elegirMetodo($event)"
        (desdeCambiado)="alCambiarDesde($event)"
        (hastaCambiado)="alCambiarHasta($event)"
        (incluirAnuladasCambiado)="alCambiarAnuladas($event)"
        (limpiar)="limpiarFiltros()"
      />

      <app-ventas-lista
        [ventas]="ventas()"
        [total]="total()"
        [pagina]="pagina()"
        [totalPaginas]="totalPaginas()"
        [cargando]="cargando()"
        [errorCarga]="errorCarga()"
        [filtrosActivos]="filtrosActivos()"
        (seleccionar)="ventaEnDetalle.set($event)"
        (paginaCambiada)="cargarPagina($event)"
        (reintentar)="cargarTodo()"
        (limpiarFiltros)="limpiarFiltros()"
      />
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

  protected alCambiarDesde(valor: string): void {
    this.desde.set(valor);
    this.validarYCargar();
  }

  protected alCambiarHasta(valor: string): void {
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

  protected alCambiarAnuladas(incluir: boolean): void {
    this.incluirAnuladas.set(incluir);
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
}
