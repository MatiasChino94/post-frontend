import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { ReportePorDia, ReporteTopProductos, ResumenReportes } from '../../core/models';
import { ReportesService } from '../../services/reportes.service';
import { hoyLocal, sumarDias } from '../../shared/fecha-local';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaCortaPipe } from '../../shared/pipes/fecha.pipe';
import { ReportesDesglose } from './reportes-desglose';
import { ReportesKpis } from './reportes-kpis';
import { PresetRapido, PresetReporte, ReportesPeriodo } from './reportes-periodo';
import { ReportesTopProductos } from './reportes-top-productos';

/**
 * Contenedor de la pantalla Reportes:
 * coordina el período elegido con `/reportes/resumen`, `/reportes/por-dia` y `/reportes/top-productos`.
 */
@Component({
  selector: 'app-reportes-page',
  imports: [
    AppIcon,
    FechaCortaPipe,
    ReportesPeriodo,
    ReportesKpis,
    ReportesDesglose,
    ReportesTopProductos,
  ],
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

      <app-reportes-periodo
        [preset]="preset()"
        [desde]="desde()"
        [hasta]="hasta()"
        [errorFiltros]="errorFiltros()"
        (presetElegido)="elegirPreset($event)"
        (desdeCambiado)="alCambiarDesde($event)"
        (hastaCambiado)="alCambiarHasta($event)"
      />

      <app-reportes-kpis [resumen]="resumen()" [error]="errorResumen()" />

      <app-reportes-desglose
        [resumen]="resumen()"
        [porDia]="porDia()"
        [cargandoResumen]="cargandoResumen()"
        [cargandoPorDia]="cargandoPorDia()"
        [errorResumen]="errorResumen()"
        [errorPorDia]="errorPorDia()"
      />

      <app-reportes-top-productos [top]="top()" [cargando]="cargandoTop()" [error]="errorTop()" />
    </div>
  `,
})
export class ReportesPage implements OnInit {
  private readonly reportesService = inject(ReportesService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly preset = signal<PresetReporte>('hoy');
  protected readonly desde = signal(hoyLocal());
  protected readonly hasta = signal(hoyLocal());
  protected readonly errorFiltros = signal<string | null>(null);

  protected readonly resumen = signal<ResumenReportes | null>(null);
  protected readonly porDia = signal<ReportePorDia | null>(null);
  protected readonly top = signal<ReporteTopProductos | null>(null);

  protected readonly cargandoResumen = signal(true);
  protected readonly cargandoPorDia = signal(true);
  protected readonly cargandoTop = signal(true);

  protected readonly errorResumen = signal<string | null>(null);
  protected readonly errorPorDia = signal<string | null>(null);
  protected readonly errorTop = signal<string | null>(null);

  private resumenSub?: Subscription;
  private porDiaSub?: Subscription;
  private topSub?: Subscription;

  ngOnInit(): void {
    this.cargarTodo();
  }

  protected elegirPreset(preset: PresetRapido): void {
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

  protected alCambiarDesde(valor: string): void {
    this.desde.set(valor);
    this.validarYCargar();
  }

  protected alCambiarHasta(valor: string): void {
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
}
