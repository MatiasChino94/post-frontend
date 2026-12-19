import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from '../core/api.config';
import { construirHttpParams } from '../core/api-params';
import {
  AbrirCajaDto,
  CajaActualRespuesta,
  CajaMovimiento,
  CerrarCajaDto,
  CerrarCajaRespuesta,
  CrearMovimientoDto,
  HistorialCajasRespuesta,
  ParametrosPaginacion,
} from '../core/models';

/** Turno de caja: apertura, estado, movimientos, cierre e historial. */
@Service()
export class CajaService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/caja`;

  actual(): Observable<CajaActualRespuesta> {
    return this.http.get<CajaActualRespuesta>(`${this.base}/actual`);
  }

  abrir(dto: AbrirCajaDto): Observable<CajaActualRespuesta> {
    return this.http.post<CajaActualRespuesta>(`${this.base}/abrir`, dto);
  }

  /** Sin `cajaId` devuelve los movimientos de la caja abierta (o lista vacía). */
  listarMovimientos(cajaId?: number): Observable<{ movimientos: readonly CajaMovimiento[] }> {
    return this.http.get<{ movimientos: readonly CajaMovimiento[] }>(`${this.base}/movimientos`, {
      params: construirHttpParams({ caja_id: cajaId }),
    });
  }

  crearMovimiento(dto: CrearMovimientoDto): Observable<CajaMovimiento> {
    return this.http.post<CajaMovimiento>(`${this.base}/movimientos`, dto);
  }

  cerrar(dto: CerrarCajaDto): Observable<CerrarCajaRespuesta> {
    return this.http.post<CerrarCajaRespuesta>(`${this.base}/cerrar`, dto);
  }

  historial(parametros: ParametrosPaginacion = {}): Observable<HistorialCajasRespuesta> {
    return this.http.get<HistorialCajasRespuesta>(`${this.base}/historial`, {
      params: construirHttpParams({ ...parametros }),
    });
  }
}
