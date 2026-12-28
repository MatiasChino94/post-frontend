import { Component, DestroyRef, OnInit, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import {
  CajaApertura,
  CajaHistorial,
  CajaMovimiento,
  CerrarCajaDto,
  CerrarCajaRespuesta,
  CrearMovimientoDto,
  ResumenCaja,
} from '../../core/models';
import { ToastService } from '../../core/toast.service';
import { CajaService } from '../../services/caja.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AppIcon } from '../../shared/icons/app-icon';
import { MonedaPipe, formatearMoneda, redondear2 } from '../../shared/pipes/moneda.pipe';
import { CajaAbrirForm } from './caja-abrir-form';
import { textoDiferencia } from './caja-diferencia';
import { CajaHistorialTabla } from './caja-historial-tabla';
import { CajaMovimientosPanel } from './caja-movimientos-panel';
import { CajaResumenPanel } from './caja-resumen-panel';

const LIMITE_HISTORIAL = 20;

/**
 * Contenedor de la pantalla Caja:
 * coordina apertura, resumen/arqueo del turno abierto, movimientos e historial de cierres.
 */
@Component({
  selector: 'app-caja-page',
  imports: [
    AppIcon,
    ConfirmDialog,
    MonedaPipe,
    CajaAbrirForm,
    CajaResumenPanel,
    CajaMovimientosPanel,
    CajaHistorialTabla,
  ],
  template: `
    <div class="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div class="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-stone-800">Caja</h1>
          <p class="mt-1 text-sm text-stone-500">Apertura, movimientos y cierre del turno.</p>
        </div>
        <button
          type="button"
          (click)="cargarActual()"
          [disabled]="cargando()"
          class="flex h-11 items-center gap-2 rounded-xl border border-stone-300 bg-white px-4 text-sm
                 font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
        >
          <app-icon name="receipt" class="h-5 w-5" />
          Actualizar
        </button>
      </div>

      @if (cargando()) {
        <div
          class="animate-pulse rounded-2xl border border-stone-200 bg-white p-6"
          aria-label="Cargando caja"
        >
          <div class="h-6 w-48 rounded bg-stone-200"></div>
          <div class="mt-4 grid gap-3 sm:grid-cols-3">
            <div class="h-24 rounded-xl bg-stone-100"></div>
            <div class="h-24 rounded-xl bg-stone-100"></div>
            <div class="h-24 rounded-xl bg-stone-100"></div>
          </div>
        </div>
      } @else if (errorCarga()) {
        <div class="rounded-2xl border border-danger-600/30 bg-white p-6 text-center" role="alert">
          <p class="font-semibold text-danger-700">No se pudo cargar el estado de la caja.</p>
          <p class="mt-1 text-sm text-stone-500">{{ errorCarga() }}</p>
          <button
            type="button"
            (click)="cargarActual()"
            class="mt-4 h-11 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:opacity-90"
          >
            Reintentar
          </button>
        </div>
      } @else {
        @if (cierreResultado(); as resultado) {
          <section
            class="rounded-2xl border p-6"
            [class.border-brand-600/40]="resultado.diferencia === 0"
            [class.bg-brand-50]="resultado.diferencia === 0"
            [class.border-danger-600/30]="resultado.diferencia !== 0"
            [class.bg-danger-50]="resultado.diferencia !== 0"
            aria-label="Resultado del cierre"
          >
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 class="text-lg font-bold text-stone-800">Caja cerrada</h2>
                <p class="mt-1 text-sm text-stone-600">
                  Esperado:
                  <strong>{{ resultado.resumen.efectivo_esperado | moneda }}</strong>
                  · Contado:
                  <strong>{{ resultado.caja.monto_cierre_real | moneda }}</strong>
                  · Diferencia oficial:
                  <strong>{{ resultado.diferencia | moneda }}</strong>
                  ({{ textoDiferencia(resultado.diferencia) }})
                </p>
              </div>
              <button
                type="button"
                (click)="cierreResultado.set(null)"
                class="h-10 rounded-xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                Entendido
              </button>
            </div>
          </section>
        }

        @if (caja(); as cajaActual) {
          <app-caja-resumen-panel
            [caja]="cajaActual"
            [resumen]="resumen()"
            [enviandoCerrar]="enviandoCerrar()"
            [errorCerrar]="errorCerrar()"
            [(mostrarCierre)]="mostrarCierre"
            (solicitarCierre)="solicitarCierre($event)"
          />

          <app-caja-movimientos-panel
            [movimientos]="movimientos()"
            [errorCarga]="errorMovimientos()"
            [enviando]="enviandoMovimiento()"
            [errorForm]="errorMovimientoForm()"
            (crear)="crearMovimiento($event)"
          />
        } @else {
          <app-caja-abrir-form
            [enviando]="enviandoAbrir()"
            [error]="errorAbrir()"
            (abrir)="abrir($event)"
          />
        }
      }

      <app-caja-historial-tabla
        [historial]="historial()"
        [pagina]="paginaHistorial()"
        [totalPaginas]="totalPaginasHistorial()"
        [cargando]="cargandoHistorial()"
        [error]="errorHistorial()"
        (paginaCambiada)="cargarHistorial($event)"
      />
    </div>

    @if (cierrePendiente()) {
      <app-confirm-dialog
        title="Cerrar la caja"
        [message]="mensajeConfirmacion()"
        confirmLabel="Sí, cerrar caja"
        cancelLabel="Seguir contando"
        (confirmed)="cerrarCaja()"
        (cancelled)="cierrePendiente.set(null)"
      />
    }
  `,
})
export class CajaPage implements OnInit {
  private readonly cajaService = inject(CajaService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly textoDiferencia = textoDiferencia;

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly caja = signal<CajaApertura | null>(null);
  protected readonly resumen = signal<ResumenCaja | null>(null);
  protected readonly movimientos = signal<readonly CajaMovimiento[]>([]);
  protected readonly errorMovimientos = signal<string | null>(null);

  protected readonly cierreResultado = signal<CerrarCajaRespuesta | null>(null);
  protected readonly mostrarCierre = signal(false);
  protected readonly cierrePendiente = signal<CerrarCajaDto | null>(null);

  protected readonly enviandoAbrir = signal(false);
  protected readonly enviandoMovimiento = signal(false);
  protected readonly enviandoCerrar = signal(false);
  protected readonly errorAbrir = signal<string | null>(null);
  protected readonly errorMovimientoForm = signal<string | null>(null);
  protected readonly errorCerrar = signal<string | null>(null);

  protected readonly historial = signal<readonly CajaHistorial[]>([]);
  protected readonly paginaHistorial = signal(1);
  protected readonly totalHistorial = signal(0);
  protected readonly cargandoHistorial = signal(false);
  protected readonly errorHistorial = signal<string | null>(null);
  protected readonly totalPaginasHistorial = computed(() =>
    Math.max(1, Math.ceil(this.totalHistorial() / LIMITE_HISTORIAL)),
  );

  private readonly panelMovimientos = viewChild(CajaMovimientosPanel);
  private readonly panelResumen = viewChild(CajaResumenPanel);

  private actualSub?: Subscription;
  private movimientosSub?: Subscription;
  private historialSub?: Subscription;

  ngOnInit(): void {
    this.cargarActual();
    this.cargarHistorial(1);
  }

  protected cargarActual(): void {
    this.actualSub?.unsubscribe();
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.actualSub = this.cajaService
      .actual()
      .pipe(
        finalize(() => this.cargando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.caja.set(respuesta.caja);
          this.resumen.set(respuesta.resumen);
          if (!respuesta.caja) {
            this.movimientos.set([]);
            this.mostrarCierre.set(false);
          } else {
            this.cargarMovimientos();
          }
        },
        error: (err: unknown) => this.errorCarga.set(mensajeErrorHttp(err)),
      });
  }

  protected abrir(montoInicial: number): void {
    this.enviandoAbrir.set(true);
    this.errorAbrir.set(null);
    this.cajaService
      .abrir({ monto_inicial: montoInicial })
      .pipe(
        finalize(() => this.enviandoAbrir.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toasts.exito('Caja abierta correctamente.');
          this.cierreResultado.set(null);
          this.cargarActual();
        },
        error: (err: unknown) => {
          const mensaje = mensajeErrorHttp(err);
          this.errorAbrir.set(mensaje);
          this.toasts.error(mensaje);
          this.cargarActual();
        },
      });
  }

  protected crearMovimiento(dto: CrearMovimientoDto): void {
    this.enviandoMovimiento.set(true);
    this.errorMovimientoForm.set(null);
    this.cajaService
      .crearMovimiento(dto)
      .pipe(
        finalize(() => this.enviandoMovimiento.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toasts.exito('Movimiento registrado.');
          this.panelMovimientos()?.resetearCampos();
          this.cargarActual();
        },
        error: (err: unknown) => {
          this.errorMovimientoForm.set(mensajeErrorHttp(err));
          this.cargarActual();
        },
      });
  }

  protected solicitarCierre(dto: CerrarCajaDto): void {
    this.errorCerrar.set(null);
    this.cierrePendiente.set(dto);
  }

  protected cerrarCaja(): void {
    const dto = this.cierrePendiente();
    this.cierrePendiente.set(null);
    if (!dto) return;
    this.enviandoCerrar.set(true);
    this.errorCerrar.set(null);
    this.cajaService
      .cerrar(dto)
      .pipe(
        finalize(() => this.enviandoCerrar.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.cierreResultado.set(respuesta);
          this.mostrarCierre.set(false);
          this.panelResumen()?.resetear();
          this.toasts.exito('Caja cerrada correctamente.');
          this.cargarActual();
          this.cargarHistorial(1);
        },
        error: (err: unknown) => {
          this.errorCerrar.set(mensajeErrorHttp(err));
          this.mostrarCierre.set(true);
          this.cargarActual();
        },
      });
  }

  protected cargarHistorial(pagina: number): void {
    this.historialSub?.unsubscribe();
    const destino = Math.min(Math.max(1, pagina), this.totalPaginasHistorial());
    this.cargandoHistorial.set(true);
    this.errorHistorial.set(null);
    this.historialSub = this.cajaService
      .historial({ pagina: destino, limite: LIMITE_HISTORIAL })
      .pipe(
        finalize(() => this.cargandoHistorial.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.historial.set(respuesta.cajas);
          this.totalHistorial.set(respuesta.total);
          this.paginaHistorial.set(respuesta.pagina);
        },
        error: (err: unknown) => this.errorHistorial.set(mensajeErrorHttp(err)),
      });
  }

  private cargarMovimientos(): void {
    this.movimientosSub?.unsubscribe();
    this.errorMovimientos.set(null);
    this.movimientosSub = this.cajaService
      .listarMovimientos()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => this.movimientos.set(respuesta.movimientos),
        error: (err: unknown) => this.errorMovimientos.set(mensajeErrorHttp(err)),
      });
  }

  protected mensajeConfirmacion(): string {
    const contado = this.cierrePendiente()?.monto_cierre_real ?? null;
    const esperado = this.resumen()?.efectivo_esperado;
    const diferencia =
      contado !== null && esperado !== undefined ? redondear2(contado - esperado) : null;
    const partes: string[] = ['Vas a cerrar la caja del turno.'];
    if (contado !== null) partes.push(`Contado: ${formatearMoneda(contado)}.`);
    if (esperado !== undefined)
      partes.push(`Esperado según el servidor: ${formatearMoneda(esperado)}.`);
    if (diferencia !== null) {
      partes.push(
        diferencia === 0
          ? 'La diferencia previa es cero.'
          : `La diferencia previa es de ${formatearMoneda(diferencia)} (${textoDiferencia(diferencia).toLowerCase()}).`,
      );
    }
    partes.push('Esta acción no se puede deshacer.');
    return partes.join(' ');
  }
}
