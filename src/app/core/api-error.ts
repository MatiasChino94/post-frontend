import { HttpErrorResponse } from '@angular/common/http';

/**
 * Mensaje legible para cualquier error de la API.
 * El back responde siempre `{ error: "mensaje" }`; si no, se usa un texto por status.
 */
export function mensajeErrorHttp(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    const cuerpo: unknown = err.error;
    if (
      cuerpo !== null &&
      typeof cuerpo === 'object' &&
      'error' in cuerpo &&
      typeof (cuerpo as { error: unknown }).error === 'string'
    ) {
      return (cuerpo as { error: string }).error;
    }
    if (err.status === 0) return 'No se pudo conectar con el servidor. ¿Está corriendo el backend?';
    if (err.status === 401) return 'Usuario o contraseña incorrectos.';
    if (err.status >= 500) return 'Error interno del servidor.';
    return err.message || 'Ocurrió un error inesperado.';
  }
  return err instanceof Error ? err.message : 'Ocurrió un error inesperado.';
}
