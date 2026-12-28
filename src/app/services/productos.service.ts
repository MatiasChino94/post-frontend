import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE } from '../core/api.config';
import { construirHttpParams } from '../core/api-params';
import {
  FotoProductoRespuesta,
  ListarProductosParametros,
  Producto,
  ProductoActivoRespuesta,
  ProductoDto,
  ProductosRespuesta,
} from '../core/models';

/** Catálogo de productos. La foto va como multipart en el campo `foto`. */
@Service()
export class ProductosService {
  private readonly http = inject(HttpClient);
  private readonly base = `${API_BASE}/productos`;

  listar(parametros: ListarProductosParametros = {}): Observable<ProductosRespuesta> {
    return this.http.get<ProductosRespuesta>(this.base, {
      params: construirHttpParams({ ...parametros }),
    });
  }

  obtener(id: number): Observable<Producto> {
    return this.http.get<Producto>(`${this.base}/${id}`);
  }

  obtenerPorCodigo(codigo: string): Observable<Producto> {
    return this.http.get<Producto>(`${this.base}/codigo/${encodeURIComponent(codigo)}`);
  }

  crear(dto: ProductoDto): Observable<Producto> {
    return this.http.post<Producto>(this.base, dto);
  }

  actualizar(id: number, dto: ProductoDto): Observable<Producto> {
    return this.http.put<Producto>(`${this.base}/${id}`, dto);
  }

  /** Baja/reactivación lógica (el DELETE del back también es baja). */
  actualizarActivo(id: number, activo: boolean): Observable<ProductoActivoRespuesta> {
    return this.http.patch<ProductoActivoRespuesta>(`${this.base}/${id}/activo`, { activo });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  subirFoto(id: number, foto: File): Observable<FotoProductoRespuesta> {
    const formData = new FormData();
    formData.append('foto', foto);
    return this.http.post<FotoProductoRespuesta>(`${this.base}/${id}/foto`, formData);
  }

  eliminarFoto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}/foto`);
  }
}
