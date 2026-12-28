import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  FormControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Subscription, finalize } from 'rxjs';
import { mensajeErrorHttp } from '../../core/api-error';
import { ToastService } from '../../core/toast.service';
import {
  CajaApertura,
  CajaHistorial,
  CajaMovimiento,
  CerrarCajaRespuesta,
  ResumenCaja,
  TipoMovimientoCaja,
} from '../../core/models';
import { CajaService } from '../../services/caja.service';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { AppIcon } from '../../shared/icons/app-icon';
import { FechaCortaPipe, FechaHoraPipe } from '../../shared/pipes/fecha.pipe';
import { MonedaPipe } from '../../shared/pipes/moneda.pipe';

const formateadorMoneda = new Intl.NumberFormat('es-AR', {
  style: 'currency',
  currency: 'ARS',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const LIMITE_HISTORIAL = 20;

/**
 * Turno de caja: estado actual, apertura, movimientos de ingreso/egreso,
 * arqueo al cierre e historial de turnos cerrados.
 * La plata oficial (esperado, diferencia) siempre viene del back.
 */
@Component({
  selector: 'app-caja-page',
  imports: [ReactiveFormsModule, AppIcon, ConfirmDialog, MonedaPipe, FechaCortaPipe, FechaHoraPipe],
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

        @if (!caja()) {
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

            <form [formGroup]="formAbrir" (ngSubmit)="abrir()" novalidate class="mt-6">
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
              @if (
                formAbrir.controls.monto_inicial.touched && formAbrir.controls.monto_inicial.invalid
              ) {
                <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeMontoInicial() }}</p>
              }

              @if (errorAbrir()) {
                <p
                  class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
                  role="alert"
                >
                  {{ errorAbrir() }}
                </p>
              }

              <button
                type="submit"
                [disabled]="enviandoAbrir() || formAbrir.invalid"
                class="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                       text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <app-icon name="plus" class="h-5 w-5" />
                {{ enviandoAbrir() ? 'Abriendo…' : 'Abrir caja' }}
              </button>
            </form>
          </section>
        } @else {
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
                    <span
                      class="rounded-full bg-brand-600 px-2.5 py-0.5 text-xs font-bold text-white"
                      >En curso</span
                    >
                  </h2>
                  <p class="text-sm text-stone-500">
                    Abierta el {{ caja()!.fecha_apertura | fechaHora }} · Inicial:
                    {{ caja()!.monto_inicial | moneda }}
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
                    <p class="text-sm text-stone-500">
                      Otro medio: {{ r.por_metodo.tarjeta | moneda }}
                    </p>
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
                (ngSubmit)="solicitarCierre()"
                novalidate
                class="mt-6 rounded-2xl border border-peach-300 bg-peach-100/50 p-5"
                aria-label="Arqueo de cierre"
              >
                <h3 class="font-bold text-stone-800">Arqueo de cierre</h3>
                <p class="mt-1 text-sm text-stone-600">
                  Contá el efectivo del cajón y cargá el monto real. El esperado lo calcula el
                  servidor:
                  <strong>{{ resumen()?.efectivo_esperado | moneda }}</strong>.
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

          <div class="grid items-start gap-6 lg:grid-cols-5">
            <section
              class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-3"
              aria-label="Movimientos de la caja"
            >
              <h2 class="text-lg font-bold text-stone-800">Movimientos del turno</h2>

              @if (errorMovimientos()) {
                <p
                  class="mt-3 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
                  role="alert"
                >
                  {{ errorMovimientos() }}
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
                        <app-icon
                          [name]="mov.tipo === 'ingreso' ? 'plus' : 'minus'"
                          class="h-5 w-5"
                        />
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

              <form
                [formGroup]="formMovimiento"
                (ngSubmit)="crearMovimiento()"
                novalidate
                class="mt-5"
              >
                <span class="text-sm font-semibold text-stone-800" id="mov-tipo-label">Tipo</span>
                <div
                  class="mt-1.5 grid grid-cols-2 gap-2"
                  role="radiogroup"
                  aria-labelledby="mov-tipo-label"
                >
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="formMovimiento.controls.tipo.value === 'ingreso'"
                    (click)="formMovimiento.controls.tipo.setValue('ingreso')"
                    class="flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-colors"
                    [class.bg-brand-600]="formMovimiento.controls.tipo.value === 'ingreso'"
                    [class.text-white]="formMovimiento.controls.tipo.value === 'ingreso'"
                    [class.border-stone-300]="formMovimiento.controls.tipo.value !== 'ingreso'"
                    [class.bg-white]="formMovimiento.controls.tipo.value !== 'ingreso'"
                    [class.text-stone-700]="formMovimiento.controls.tipo.value !== 'ingreso'"
                  >
                    <app-icon name="plus" class="h-4 w-4" /> Ingreso
                  </button>
                  <button
                    type="button"
                    role="radio"
                    [attr.aria-checked]="formMovimiento.controls.tipo.value === 'egreso'"
                    (click)="formMovimiento.controls.tipo.setValue('egreso')"
                    class="flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-colors"
                    [class.bg-danger-600]="formMovimiento.controls.tipo.value === 'egreso'"
                    [class.text-white]="formMovimiento.controls.tipo.value === 'egreso'"
                    [class.border-stone-300]="formMovimiento.controls.tipo.value !== 'egreso'"
                    [class.bg-white]="formMovimiento.controls.tipo.value !== 'egreso'"
                    [class.text-stone-700]="formMovimiento.controls.tipo.value !== 'egreso'"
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
                @if (
                  formMovimiento.controls.concepto.touched &&
                  formMovimiento.controls.concepto.invalid
                ) {
                  <p class="mt-1 text-xs font-medium text-danger-600">{{ mensajeConcepto() }}</p>
                }

                <label for="mov-monto" class="mt-4 block text-sm font-semibold text-stone-800"
                  >Monto</label
                >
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
                @if (
                  formMovimiento.controls.monto.touched && formMovimiento.controls.monto.invalid
                ) {
                  <p class="mt-1 text-xs font-medium text-danger-600">
                    {{ mensajeMontoMovimiento() }}
                  </p>
                }

                @if (errorMovimientoForm()) {
                  <p
                    class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
                    role="alert"
                  >
                    {{ errorMovimientoForm() }}
                  </p>
                }

                <button
                  type="submit"
                  [disabled]="enviandoMovimiento() || formMovimiento.invalid"
                  class="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600
                         text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <app-icon name="plus" class="h-5 w-5" />
                  {{ enviandoMovimiento() ? 'Guardando…' : 'Agregar movimiento' }}
                </button>
              </form>
            </section>
          </div>
        }
      }

      <section
        aria-label="Historial de cajas cerradas"
        class="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"
      >
        <div class="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 class="text-lg font-bold text-stone-800">Historial de turnos cerrados</h2>
            <p class="mt-1 text-sm text-stone-500">
              Cada cierre con su arqueo: esperado, contado y diferencia.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="cargarHistorial(paginaHistorial() - 1)"
              [disabled]="paginaHistorial() <= 1 || cargandoHistorial()"
              class="h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              Anterior
            </button>
            <span class="text-sm font-medium text-stone-600">
              Página {{ paginaHistorial() }} de {{ totalPaginasHistorial() }}
            </span>
            <button
              type="button"
              (click)="cargarHistorial(paginaHistorial() + 1)"
              [disabled]="paginaHistorial() >= totalPaginasHistorial() || cargandoHistorial()"
              class="h-10 rounded-xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        </div>

        @if (cargandoHistorial()) {
          <p class="mt-5 text-sm text-stone-500">Cargando historial…</p>
        } @else if (errorHistorial()) {
          <p
            class="mt-4 rounded-xl border border-danger-600/30 bg-danger-50 px-4 py-3 text-sm font-medium text-danger-700"
            role="alert"
          >
            {{ errorHistorial() }}
          </p>
        } @else if (historial().length === 0) {
          <p class="mt-5 rounded-xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-500">
            Todavía no hay turnos cerrados para mostrar.
          </p>
        } @else {
          <div class="mt-5 overflow-x-auto">
            <table class="w-full min-w-160 text-left text-sm">
              <thead>
                <tr
                  class="border-b border-stone-200 text-xs tracking-wide text-stone-500 uppercase"
                >
                  <th class="py-2 pr-3 font-semibold">Cierre</th>
                  <th class="py-2 pr-3 font-semibold">Ventas</th>
                  <th class="py-2 pr-3 font-semibold">Total vendido</th>
                  <th class="py-2 pr-3 font-semibold">Efectivo esperado</th>
                  <th class="py-2 pr-3 font-semibold">Contado</th>
                  <th class="py-2 font-semibold">Diferencia</th>
                </tr>
              </thead>
              <tbody>
                @for (c of historial(); track c.id) {
                  <tr class="border-b border-stone-100 last:border-0">
                    <td class="py-3 pr-3">
                      <span class="font-medium text-stone-800">{{
                        c.fecha_cierre | fechaHora
                      }}</span>
                      <span class="block text-xs text-stone-500">
                        Abierta {{ c.fecha_apertura | fechaCorta }}
                        @if (c.usuario_apertura) {
                          · {{ c.usuario_apertura }}
                        }
                        @if (c.usuario_cierre) {
                          → {{ c.usuario_cierre }}
                        }
                      </span>
                    </td>
                    <td class="py-3 pr-3 text-stone-700">{{ c.cantidad_ventas }}</td>
                    <td class="py-3 pr-3 font-medium text-stone-800">
                      {{ c.total_vendido | moneda }}
                    </td>
                    <td class="py-3 pr-3 text-stone-700">{{ c.efectivo_esperado | moneda }}</td>
                    <td class="py-3 pr-3 text-stone-700">{{ c.monto_cierre_real | moneda }}</td>
                    <td class="py-3">
                      <span
                        class="inline-flex rounded-full px-2.5 py-1 text-xs font-bold"
                        [class]="clasesDiferencia(c.diferencia)"
                      >
                        {{ c.diferencia | moneda }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>
    </div>

    @if (confirmarCierre()) {
      <app-confirm-dialog
        title="Cerrar la caja"
        [message]="mensajeConfirmacion()"
        confirmLabel="Sí, cerrar caja"
        cancelLabel="Seguir contando"
        (confirmed)="cerrarCaja()"
        (cancelled)="confirmarCierre.set(false)"
      />
    }
  `,
})
export class CajaPage implements OnInit {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly cajaService = inject(CajaService);
  private readonly toasts = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<string | null>(null);

  protected readonly caja = signal<CajaApertura | null>(null);
  protected readonly resumen = signal<ResumenCaja | null>(null);
  protected readonly movimientos = signal<readonly CajaMovimiento[]>([]);
  protected readonly errorMovimientos = signal<string | null>(null);

  protected readonly cierreResultado = signal<CerrarCajaRespuesta | null>(null);
  protected readonly mostrarCierre = signal(false);
  protected readonly confirmarCierre = signal(false);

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

  private readonly montoContado = signal<number | null>(null);
  private actualSub?: Subscription;
  private movimientosSub?: Subscription;
  private historialSub?: Subscription;

  /** Vista previa local (real − esperado). El número oficial lo devuelve el back. */
  protected readonly diferenciaPrevia = computed<number | null>(() => {
    const contado = this.montoContado();
    const esperado = this.resumen()?.efectivo_esperado;
    if (contado === null || esperado === undefined) return null;
    return Math.round((contado - esperado) * 100) / 100;
  });

  protected readonly hayOtrosMedios = computed(() => (this.resumen()?.por_metodo.tarjeta ?? 0) > 0);

  protected readonly formAbrir = this.fb.group({
    monto_inicial: new FormControl<number | null>(0, {
      validators: [Validators.required, Validators.min(0)],
    }),
  });

  protected readonly formMovimiento = this.fb.group({
    tipo: new FormControl<TipoMovimientoCaja>('ingreso', { nonNullable: true }),
    concepto: ['', [Validators.required, Validators.maxLength(200)]],
    monto: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0.01)],
    }),
  });

  protected readonly formCerrar = this.fb.group({
    monto_cierre_real: new FormControl<number | null>(null, {
      validators: [Validators.required, Validators.min(0)],
    }),
    observaciones: ['', [Validators.maxLength(500)]],
  });

  constructor() {
    this.formCerrar.controls.monto_cierre_real.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((valor) => this.montoContado.set(valor));
  }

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

  protected abrir(): void {
    if (this.formAbrir.invalid) {
      this.formAbrir.markAllAsTouched();
      return;
    }
    this.enviandoAbrir.set(true);
    this.errorAbrir.set(null);
    const montoInicial = this.formAbrir.controls.monto_inicial.value ?? 0;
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
          // Al refrescar, si ya hay una caja abierta el formulario se desmonta:
          // el toast conserva el aviso visible.
          this.toasts.error(mensaje);
          this.cargarActual();
        },
      });
  }

  protected crearMovimiento(): void {
    if (this.formMovimiento.invalid) {
      this.formMovimiento.markAllAsTouched();
      return;
    }
    this.enviandoMovimiento.set(true);
    this.errorMovimientoForm.set(null);
    const valor = this.formMovimiento.getRawValue();
    this.cajaService
      .crearMovimiento({
        tipo: valor.tipo,
        concepto: valor.concepto.trim(),
        monto: valor.monto ?? 0,
      })
      .pipe(
        finalize(() => this.enviandoMovimiento.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.toasts.exito('Movimiento registrado.');
          this.formMovimiento.controls.concepto.reset('');
          this.formMovimiento.controls.monto.reset(null);
          this.formMovimiento.controls.concepto.markAsUntouched();
          this.formMovimiento.controls.monto.markAsUntouched();
          this.cargarActual();
        },
        error: (err: unknown) => {
          this.errorMovimientoForm.set(mensajeErrorHttp(err));
          this.cargarActual();
        },
      });
  }

  protected solicitarCierre(): void {
    if (this.formCerrar.invalid) {
      this.formCerrar.markAllAsTouched();
      return;
    }
    this.errorCerrar.set(null);
    this.confirmarCierre.set(true);
  }

  protected cerrarCaja(): void {
    this.confirmarCierre.set(false);
    if (this.formCerrar.invalid) return;
    this.enviandoCerrar.set(true);
    this.errorCerrar.set(null);
    const valor = this.formCerrar.getRawValue();
    this.cajaService
      .cerrar({
        monto_cierre_real: valor.monto_cierre_real ?? 0,
        observaciones: valor.observaciones.trim() || null,
      })
      .pipe(
        finalize(() => this.enviandoCerrar.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (respuesta) => {
          this.cierreResultado.set(respuesta);
          this.mostrarCierre.set(false);
          this.formCerrar.reset();
          this.montoContado.set(null);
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
    const contado = this.formCerrar.controls.monto_cierre_real.value;
    const esperado = this.resumen()?.efectivo_esperado;
    const diferencia = this.diferenciaPrevia();
    const partes: string[] = ['Vas a cerrar la caja del turno.'];
    if (contado !== null) partes.push(`Contado: ${formateadorMoneda.format(contado)}.`);
    if (esperado !== undefined)
      partes.push(`Esperado según el servidor: ${formateadorMoneda.format(esperado)}.`);
    if (diferencia !== null) {
      partes.push(
        diferencia === 0
          ? 'La diferencia previa es cero.'
          : `La diferencia previa es de ${formateadorMoneda.format(diferencia)} (${this.textoDiferencia(diferencia).toLowerCase()}).`,
      );
    }
    partes.push('Esta acción no se puede deshacer.');
    return partes.join(' ');
  }

  protected clasesDiferencia(diferencia: number | null): string {
    if (diferencia === null) return 'bg-stone-100 text-stone-600';
    if (diferencia > 0) return 'bg-brand-50 text-brand-800';
    if (diferencia < 0) return 'bg-danger-50 text-danger-700';
    return 'bg-peach-100 text-peach-800';
  }

  protected textoDiferencia(diferencia: number | null): string {
    if (diferencia === null) return '—';
    if (diferencia > 0) return 'Sobrante';
    if (diferencia < 0) return 'Faltante';
    return 'Justa';
  }

  protected mensajeMontoInicial(): string {
    const control = this.formAbrir.controls.monto_inicial;
    if (control.hasError('required')) return 'El monto inicial es obligatorio (puede ser 0).';
    if (control.hasError('min')) return 'El monto inicial no puede ser negativo.';
    return '';
  }

  protected mensajeMontoCierre(): string {
    const control = this.formCerrar.controls.monto_cierre_real;
    if (control.hasError('required')) return 'Hay que cargar el efectivo contado.';
    if (control.hasError('min')) return 'El efectivo contado no puede ser negativo.';
    return '';
  }

  protected mensajeConcepto(): string {
    const control = this.formMovimiento.controls.concepto;
    if (control.hasError('required')) return 'El concepto es obligatorio.';
    if (control.hasError('maxlength')) return 'El concepto tiene como máximo 200 caracteres.';
    return '';
  }

  protected mensajeMontoMovimiento(): string {
    const control = this.formMovimiento.controls.monto;
    if (control.hasError('required')) return 'El monto es obligatorio.';
    if (control.hasError('min')) return 'El monto tiene que ser mayor a 0.';
    return '';
  }
}
