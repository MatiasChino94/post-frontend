/**
 * Única fuente de la URL de la API (regla del proyecto).
 * El backend escucha solo en esta máquina: http://127.0.0.1:3000.
 */
export const API_ORIGIN = 'http://127.0.0.1:3000';
export const API_BASE = `${API_ORIGIN}/api`;

/**
 * El back devuelve las fotos como ruta relativa (`/uploads/...`).
 * Acá se antepone el origen para usarlas en `<img src>`.
 */
export function urlImagen(imagenUrl: string | null): string | null {
  if (!imagenUrl) return null;
  if (imagenUrl.startsWith('http://') || imagenUrl.startsWith('https://')) return imagenUrl;
  return `${API_ORIGIN}${imagenUrl.startsWith('/') ? '' : '/'}${imagenUrl}`;
}
