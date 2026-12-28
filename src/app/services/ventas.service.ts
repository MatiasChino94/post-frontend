import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from '../core/api.config';
import { construirHttpParams } from '../core/api-params';
import { CrearVentaDto, ListarVentasParametros, Venta, VentasRespuesta } from '../core/models';

/** Ventas: el total y el vuelto oficiales los calcula el back. */
@Service()
export class VentasService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/ventas`;

  crear(dto: CrearVentaDto): Observable<Venta> {
    return this.http.post<Venta>(this.base, dto);
  }

  listar(parametros: ListarVentasParametros = {}): Observable<VentasRespuesta> {
    return this.http.get<VentasRespuesta>(this.base, {
      params: construirHttpParams({ ...parametros }),
    });
  }

  obtener(id: number): Observable<Venta> {
    return this.http.get<Venta>(`${this.base}/${id}`);
  }

  anular(id: number): Observable<Venta> {
    return this.http.post<Venta>(`${this.base}/${id}/anular`, {});
  }
}
