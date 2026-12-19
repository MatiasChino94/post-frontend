import { HttpParams } from '@angular/common/http';

type ValorParam = string | number | boolean | undefined | null;

/**
 * Arma los query params de la API: descarta undefined/null/vacíos
 * y traduce booleanos al formato que espera el back (`1` = sí).
 */
export function construirHttpParams(parametros: Readonly<Record<string, ValorParam>>): HttpParams {
  let params = new HttpParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor === undefined || valor === null || valor === '') continue;
    const texto = typeof valor === 'boolean' ? (valor ? '1' : '') : String(valor);
    if (texto === '') continue;
    params = params.set(clave, texto);
  }
  return params;
}
