import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from '../core/api.config';
import { construirHttpParams } from '../core/api-params';
import {
  RangoFechasParametros,
  ReportePorDia,
  ReporteTopProductos,
  ResumenReportes,
} from '../core/models';

/** Reportes por rango de fechas (`desde`/`hasta` en YYYY-MM-DD locales). */
@Service()
export class ReportesService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/reportes`;

  resumen(parametros: RangoFechasParametros = {}): Observable<ResumenReportes> {
    return this.http.get<ResumenReportes>(`${this.base}/resumen`, {
      params: construirHttpParams({ ...parametros }),
    });
  }

  porDia(parametros: RangoFechasParametros = {}): Observable<ReportePorDia> {
    return this.http.get<ReportePorDia>(`${this.base}/por-dia`, {
      params: construirHttpParams({ ...parametros }),
    });
  }

  topProductos(
    parametros: RangoFechasParametros & { limite?: number } = {},
  ): Observable<ReporteTopProductos> {
    return this.http.get<ReporteTopProductos>(`${this.base}/top-productos`, {
      params: construirHttpParams({ ...parametros }),
    });
  }
}
