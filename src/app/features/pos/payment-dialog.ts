import { HttpErrorResponse } from '@angular/common/http';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { CrearVentaDto, MetodoVenta, Venta, VentaItemDto, VentaPagoDto } from '../../core/models';
import { VentasService } from '../../services/ventas.service';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';
import { redondear2 } from './carrito';

type ModoCobro = 'efectivo' | 'transferencia' | 'mixto';

const BILLETES = [500, 1000, 2000, 5000, 10000, 20000] as const;

const formateadorMoneda = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function generarClave(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `venta-${Date.now()}-${Math.floor(Math.random() * 1_000_000_000)}`;
}

/**
 * Diálogo de cobro según `docs/referencias/pop_up_cuando_realizo_la_venta.JPG`.
 * Modos: efectivo (con vuelto), transferencia (total único) y mixto
 * efectivo + transferencia. Nunca tarjeta.
 *
 * Idempotencia: la clave se conserva para reintentar el *mismo* payload
 * (error de red) y se regenera si cambia el cobro o tras una venta exitosa.
 * El total y el vuelto oficiales son los de la respuesta del back.
 */
@Component({
  selector: 'app-payment-dialog',
  imports: [ReactiveFormsModule, AppIcon, MonedaPipe, FechaHoraPipe],
  template: `
    <div
      class="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-ink-950/50 p-4"
      role="presentation"
      (click)="cancelar()"
      (keydown.escape)="cancelar()"
    >
      <section
        class="w-full max-w-lg rounded-2xl border border-ink-800/60 bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Cobrar venta"
        (click)="$event.stopPropagation()"
      >
        @if (ventaExitosa(); as venta) {
          <div class="text-center">
            <span
              class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-700"
            >
              <app-icon name="check" class="h-9 w-9" />
            </span>
            <h2 class="mt-4 text-2xl font-bold text-stone-800">Venta registrada</h2>
            <p class="mt-1 text-sm text-stone-500">
              Ticket #{{ venta.id }} · {{ venta.fecha | fechaHora }} ·
              {{ textoMetodo(venta.metodo_pago) }}
            </p>
            <p class="mt-4 text-sm font-semibold tracking-wide text-stone-500 uppercase">
              Total cobrado
            </p>
            <p class="text-4xl font-bold text-stone-800">{{ venta.total | moneda }}</p>

            @if (venta.vuelto !== null) {
              @if (venta.vuelto > 0) {
                <div class="mt-5 rounded-2xl border border-brand-600/40 bg-brand-50 px-5 py-4">
                  <p class="text-sm font-bold text-brand-800">Vuelto a entregar al cliente</p>
                  <p class="text-3xl font-bold text-brand-800">{{ venta.vuelto | moneda }}</p>
                </div>
              } @else {
                <p class="mt-4 text-sm font-medium text-stone-500">Sin vuelto.</p>
              }
            }

            <button
              type="button"
              (click)="nuevaVenta()"
              class="mt-6 flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                     text-base font-bold text-white transition-opacity hover:opacity-90"
            >
              <app-icon name="plus" class="h-5 w-5" />
              Nueva venta
            </button>
          </div>
        } @else {
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 class="text-xl font-bold text-stone-800">¿Cómo paga el cliente?</h2>
              <p class="mt-0.5 text-sm text-stone-500">
                Elegí el medio de pago para confirmar el cobro.
              </p>
            </div>
            <button
              type="button"
              (click)="cancelar()"
              [disabled]="enviando()"
              aria-label="Cancelar y volver"
              class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-300 text-stone-600 hover:bg-stone-50 disabled:opacity-50"
            >
              <app-icon name="x" class="h-5 w-5" />
            </button>
          </div>

          <div class="mt-5 flex items-center justify-between rounded-2xl bg-ink-50 px-5 py-4">
            <span class="text-sm font-bold tracking-wide text-stone-600 uppercase"
              >Total a cobrar</span
            >
            <span class="text-3xl font-bold text-stone-800">{{ total() | moneda }}</span>
          </div>

          <div class="mt-5 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Medio de pago">
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="modo() === 'efectivo'"
              (click)="elegirModo('efectivo')"
              class="flex flex-col items-center gap-1.5 rounded-xl border px-2 py-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="modo() === 'efectivo'"
              [class.text-white]="modo() === 'efectivo'"
              [class.border-ink-800]="modo() === 'efectivo'"
              [class.bg-white]="modo() !== 'efectivo'"
              [class.text-stone-700]="modo() !== 'efectivo'"
              [class.border-stone-300]="modo() !== 'efectivo'"
            >
              <app-icon name="cash" class="h-6 w-6" />
              Efectivo
            </button>
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="modo() === 'transferencia'"
              (click)="elegirModo('transferencia')"
              class="flex flex-col items-center gap-1.5 rounded-xl border px-2 py-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="modo() === 'transferencia'"
              [class.text-white]="modo() === 'transferencia'"
              [class.border-ink-800]="modo() === 'transferencia'"
              [class.bg-white]="modo() !== 'transferencia'"
              [class.text-stone-700]="modo() !== 'transferencia'"
              [class.border-stone-300]="modo() !== 'transferencia'"
            >
              <app-icon name="bank" class="h-6 w-6" />
              Transferencia
            </button>
            <button
              type="button"
              role="radio"
              [attr.aria-checked]="modo() === 'mixto'"
              (click)="elegirModo('mixto')"
              class="flex flex-col items-center gap-1.5 rounded-xl border px-2 py-4 text-sm font-bold transition-colors"
              [class.bg-ink-800]="modo() === 'mixto'"
              [class.text-white]="modo() === 'mixto'"
              [class.border-ink-800]="modo() === 'mixto'"
              [class.bg-white]="modo() !== 'mixto'"
              [class.text-stone-700]="modo() !== 'mixto'"
              [class.border-stone-300]="modo() !== 'mixto'"
            >
              <app-icon name="grid" class="h-6 w-6" />
              Mixto
            </button>
          </div>

          @switch (modo()) {
            @case ('efectivo') {
              <label for="pago-recibido" class="mt-6 block text-sm font-semibold text-stone-800">
                ¿Con cuánto billete paga? (para calcular el vuelto)
              </label>
              <div class="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="pagoJusto()"
                  class="h-11 rounded-xl bg-ink-100 px-4 text-sm font-bold text-ink-800 transition-colors hover:bg-ink-200"
                >
                  Pago justo
                </button>
                @for (billete of billetes; track billete) {
                  <button
                    type="button"
                    (click)="elegirBillete(billete)"
                    class="h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    {{ billete | moneda }}
                  </button>
                }
              </div>
              <input
                #inputRecibido
                id="pago-recibido"
                type="number"
                inputmode="decimal"
                min="0"
                step="0.01"
                [formControl]="controlRecibido"
                class="mt-3 h-13 w-full rounded-xl border border-stone-300 bg-white px-3 text-lg font-semibold"
              />
              @if (vueltoPrevio() !== null) {
                <div
                  class="mt-4 flex items-center justify-between rounded-2xl border border-brand-600/40 bg-brand-50 px-5 py-3.5"
                  role="status"
                >
                  <span class="font-bold text-brand-800">Vuelto a entregar (previo):</span>
                  <span class="text-2xl font-bold text-brand-800">{{
                    vueltoPrevio() | moneda
                  }}</span>
                </div>
              } @else if (faltaEfectivo() !== null) {
                <p
                  class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
                  role="alert"
                >
                  Faltan {{ faltaEfectivo() | moneda }} para cubrir el total.
                </p>
              }
            }
            @case ('transferencia') {
              <div class="mt-6 rounded-2xl border border-stone-200 bg-stone-50 px-5 py-4">
                <p class="text-sm font-semibold text-stone-800">
                  Transferencia por el total completo
                </p>
                <p class="mt-1 text-sm text-stone-500">
                  Confirmá el cobro una vez acreditada la transferencia del cliente:
                  <strong class="text-stone-800">{{ total() | moneda }}</strong>.
                </p>
              </div>
            }
            @case ('mixto') {
              <div class="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <label for="pago-parte" class="block text-sm font-semibold text-stone-800">
                    Parte en efectivo ($)
                  </label>
                  <input
                    id="pago-parte"
                    type="number"
                    inputmode="decimal"
                    min="0"
                    step="0.01"
                    [formControl]="controlParte"
                    placeholder="0,00"
                    class="mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
                  />
                </div>
                <div>
                  <span class="block text-sm font-semibold text-stone-800"
                    >Resto por transferencia</span
                  >
                  <p
                    class="mt-1.5 flex h-12 items-center rounded-xl bg-ink-50 px-3 text-base font-bold text-stone-700"
                  >
                    {{ restoTransferencia() | moneda }}
                  </p>
                </div>
              </div>

              <label
                for="pago-recibido-mixto"
                class="mt-5 block text-sm font-semibold text-stone-800"
              >
                ¿Con cuánto billete paga la parte en efectivo?
              </label>
              <div class="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  (click)="pagoJusto()"
                  class="h-11 rounded-xl bg-ink-100 px-4 text-sm font-bold text-ink-800 transition-colors hover:bg-ink-200"
                >
                  Pago justo
                </button>
                @for (billete of billetes; track billete) {
                  <button
                    type="button"
                    (click)="elegirBillete(billete)"
                    class="h-11 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
                  >
                    {{ billete | moneda }}
                  </button>
                }
              </div>
              <input
                id="pago-recibido-mixto"
                type="number"
                inputmode="decimal"
                min="0"
                step="0.01"
                [formControl]="controlRecibidoMixto"
                class="mt-3 h-12 w-full rounded-xl border border-stone-300 bg-white px-3 text-base"
              />

              @if (mensajeMixto(); as mensaje) {
                <p class="mt-3 text-xs font-medium text-danger-600" role="alert">{{ mensaje }}</p>
              } @else if (vueltoPrevio() !== null) {
                <div
                  class="mt-4 flex items-center justify-between rounded-2xl border border-brand-600/40 bg-brand-50 px-5 py-3.5"
                  role="status"
                >
                  <span class="font-bold text-brand-800">Vuelto a entregar (previo):</span>
                  <span class="text-2xl font-bold text-brand-800">{{
                    vueltoPrevio() | moneda
                  }}</span>
                </div>
              }
            }
          }

          @if (error()) {
            <p
              class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
              role="alert"
            >
              {{ error() }}
            </p>
          }

          <div class="mt-6 flex items-center justify-between gap-3 border-t border-stone-200 pt-5">
            <button
              type="button"
              (click)="cancelar()"
              [disabled]="enviando()"
              class="h-12 rounded-xl border border-stone-300 bg-white px-5 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              Cancelar y volver
            </button>
            <button
              type="button"
              (click)="confirmar()"
              [disabled]="!puedeConfirmar()"
              class="flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 text-base font-bold text-white
                     transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <app-icon name="check" class="h-5 w-5" />
              {{ enviando() ? 'Cobrando…' : 'Confirmar cobro' }}
            </button>
          </div>
        }
      </section>
    </div>
  `,
})
export class PaymentDialog implements OnInit, AfterViewInit {
  private readonly ventasService = inject(VentasService);
  private readonly destroyRef = inject(DestroyRef);

  readonly total = input.required<number>();
  readonly items = input.required<readonly VentaItemDto[]>();

  /** Se emite al tocar "Nueva venta": el padre limpia el ticket y cierra. */
  readonly cobrada = output<Venta>();
  readonly cancelada = output<void>();
  /** El back avisó que ya no hay caja abierta: el padre bloquea el POS. */
  readonly sinCaja = output<void>();

  protected readonly billetes = BILLETES;

  protected readonly modo = signal<ModoCobro>('efectivo');
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly ventaExitosa = signal<Venta | null>(null);

  protected readonly controlRecibido = new FormControl<number | null>(null);
  protected readonly controlParte = new FormControl<number | null>(null);
  protected readonly controlRecibidoMixto = new FormControl<number | null>(null);

  private readonly recibidoEfectivo = signal<number | null>(null);
  private readonly parteEfectivo = signal<number | null>(null);
  private readonly recibidoMixto = signal<number | null>(null);

  private claveIntento: string | null = null;
  private huellaIntento: string | null = null;

  private readonly montoEfectivoAplicado = computed(() => {
    if (this.modo() === 'efectivo') return this.total();
    if (this.modo() === 'mixto') {
      const parte = this.parteEfectivo();
      return parte === null ? 0 : redondear2(parte);
    }
    return 0;
  });

  protected readonly restoTransferencia = computed(() =>
    this.modo() === 'mixto'
      ? redondear2(this.total() - this.montoEfectivoAplicado())
      : this.total(),
  );

  private readonly recibidoActual = computed(() =>
    this.modo() === 'mixto' ? this.recibidoMixto() : this.recibidoEfectivo(),
  );

  protected readonly vueltoPrevio = computed<number | null>(() => {
    if (this.modo() === 'transferencia') return null;
    const recibido = this.recibidoActual();
    const aplicado = this.montoEfectivoAplicado();
    if (recibido === null || aplicado <= 0 || recibido < aplicado) return null;
    return redondear2(recibido - aplicado);
  });

  protected readonly faltaEfectivo = computed<number | null>(() => {
    if (this.modo() !== 'efectivo') return null;
    const recibido = this.recibidoEfectivo();
    if (recibido === null || recibido >= this.total()) return null;
    return redondear2(this.total() - recibido);
  });

  protected readonly puedeConfirmar = computed(
    () => !this.enviando() && this.ventaExitosa() === null && this.construirPagos() !== null,
  );

  constructor() {
    this.controlRecibido.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => this.recibidoEfectivo.set(valor));
    this.controlParte.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => this.parteEfectivo.set(valor));
    this.controlRecibidoMixto.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => this.recibidoMixto.set(valor));
  }

  private readonly inputRecibido = viewChild<ElementRef<HTMLInputElement>>('inputRecibido');

  ngOnInit(): void {
    // Modo efectivo preseleccionado con "pago justo" (el vuelto se ajusta al tipear).
    this.controlRecibido.setValue(this.total());
  }

  ngAfterViewInit(): void {
    const input = this.inputRecibido()?.nativeElement;
    input?.focus();
    input?.select();
  }

  protected elegirModo(modo: ModoCobro): void {
    if (this.enviando()) return;
    this.modo.set(modo);
    this.error.set(null);
  }

  protected pagoJusto(): void {
    if (this.modo() === 'mixto') {
      const parte = this.parteEfectivo();
      if (parte !== null && parte > 0) this.controlRecibidoMixto.setValue(redondear2(parte));
    } else {
      this.controlRecibido.setValue(this.total());
    }
  }

  protected elegirBillete(billete: number): void {
    if (this.modo() === 'mixto') {
      this.controlRecibidoMixto.setValue(billete);
    } else {
      this.controlRecibido.setValue(billete);
    }
  }

  protected mensajeMixto(): string | null {
    const parte = this.parteEfectivo();
    if (parte === null || parte <= 0) return 'Cargá la parte en efectivo (mayor a 0).';
    if (redondear2(parte) >= this.total())
      return 'La parte en efectivo tiene que ser menor al total; si no, usá el modo Efectivo.';
    const recibido = this.recibidoMixto();
    if (recibido !== null && recibido < parte)
      return `Faltan ${formateadorMoneda.format(redondear2(parte - recibido))} para cubrir la parte en efectivo.`;
    return null;
  }

  private construirPagos(): readonly VentaPagoDto[] | null {
    const total = redondear2(this.total());
    if (total <= 0) return null;

    if (this.modo() === 'transferencia') {
      return [{ metodo: 'transferencia', monto: total }];
    }

    if (this.modo() === 'efectivo') {
      const recibido = this.recibidoEfectivo();
      if (recibido === null || redondear2(recibido) < total) return null;
      return [{ metodo: 'efectivo', monto: total, monto_recibido: redondear2(recibido) }];
    }

    const parte = this.parteEfectivo();
    if (parte === null) return null;
    const parteRedondeada = redondear2(parte);
    const resto = redondear2(total - parteRedondeada);
    const recibido = this.recibidoMixto();
    if (parteRedondeada <= 0 || resto <= 0 || recibido === null) return null;
    if (redondear2(recibido) < parteRedondeada) return null;
    return [
      { metodo: 'efectivo', monto: parteRedondeada, monto_recibido: redondear2(recibido) },
      { metodo: 'transferencia', monto: resto },
    ];
  }

  protected confirmar(): void {
    const pagos = this.construirPagos();
    if (!pagos || this.enviando()) return;

    const dto: CrearVentaDto = {
      items: this.items(),
      pagos,
      idempotency_key: this.clavePara(JSON.stringify({ items: this.items(), pagos })),
    };

    this.enviando.set(true);
    this.error.set(null);
    this.ventasService
      .crear(dto)
      .pipe(
        finalize(() => this.enviando.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (venta) => {
          this.claveIntento = null;
          this.huellaIntento = null;
          this.ventaExitosa.set(venta);
        },
        error: (err: unknown) => {
          const mensaje = mensajeErrorHttp(err);
          if (
            err instanceof HttpErrorResponse &&
            err.status === 409 &&
            mensaje.toLowerCase().includes('caja abierta')
          ) {
            this.sinCaja.emit();
            return;
          }
          this.error.set(
            err instanceof HttpErrorResponse && err.status === 0
              ? `${mensaje} Podés reintentar el mismo cobro: se usa la misma clave para no duplicar la venta.`
              : mensaje,
          );
        },
      });
  }

  protected nuevaVenta(): void {
    const venta = this.ventaExitosa();
    if (venta) this.cobrada.emit(venta);
  }

  protected cancelar(): void {
    if (this.enviando()) return;
    // Con venta ya registrada, salir también limpia el ticket (como "Nueva venta").
    if (this.ventaExitosa()) {
      this.nuevaVenta();
      return;
    }
    this.cancelada.emit();
  }

  protected textoMetodo(metodo: MetodoVenta): string {
    switch (metodo) {
      case 'efectivo':
        return 'Efectivo';
      case 'transferencia':
        return 'Transferencia';
      case 'mixto':
        return 'Mixto';
      case 'tarjeta':
        return 'Otro medio';
    }
  }

  private clavePara(huella: string): string {
    if (!this.claveIntento || this.huellaIntento !== huella) {
      this.claveIntento = generarClave();
      this.huellaIntento = huella;
    }
    return this.claveIntento;
  }
}
