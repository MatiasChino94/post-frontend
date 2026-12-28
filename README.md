# Almacen Norma — POS Frontend (`post-frontend`)

Frontend de punto de venta (POS) de escritorio para **Almacen Norma**, construido con **Angular 22** (standalone components, signals, lazy routing y formularios reactivos) y **Tailwind CSS v4**, sin librerías externas de UI ni de gráficos.

Funciona junto al backend local `post-backend` (`http://127.0.0.1:3000/api`).

---

## Requisitos

- **Node.js** LTS (v20+ / v22+) y **npm** 11+
- Repositorio hermano **`post-backend`** corriendo en la misma máquina en `http://127.0.0.1:3000`

---

## Puesta en marcha

### 1. Levantar el backend (`post-backend`)

```powershell
cd ..\post-backend
npm install
npm run dev
# Escucha en http://127.0.0.1:3000
```

### 2. Levantar el frontend (`post-frontend`)

```powershell
npm install
npm start
# Abre el servidor de desarrollo en http://localhost:4200 (o http://127.0.0.1:4200)
```

---

## Scripts disponibles

| Comando | Descripción |
|---|---|
| `npm start` / `npx ng serve` | Servidor de desarrollo con recarga en vivo (`:4200`) |
| `npm run build` / `npx ng build` | Build de producción optimizado en `dist/post-frontend/` |
| `npm test` / `npx ng test --watch=false` | Suite de tests unitarios y de integración con **Vitest** |

---

## Configuración de la API

La única fuente de la URL del backend vive en [`src/app/core/api.config.ts`](src/app/core/api.config.ts):

- `API_ORIGIN = 'http://127.0.0.1:3000'`
- `API_BASE = 'http://127.0.0.1:3000/api'`
- `urlImagen(imagenUrl)` antepone `API_ORIGIN` a las rutas relativas `/uploads/...` devueltas por el servidor.

No se guardan secretos en el frontend.

---

## Arquitectura y estructura de carpetas

Dependencias estrictas en una sola dirección: `features → services → core` (y primitivos reutilizables en `shared/`).

```text
src/app/
  core/        Modelos tipados del backend, AuthService (signals + validación /auth/me),
               authInterceptor (Bearer + manejo de 401), guards, ToastService y api.config.ts
  services/    Un servicio HTTP tipado por recurso: productos, ventas, caja y reportes
  layout/      Shell principal con header azul marino (hub en POS y "Volver a la Caja" en subpantallas)
  shared/      ModalShell, Paginador, ConfirmDialog, AyudaDialog, ToastContainer,
               set propio de íconos SVG, pipes es-AR (moneda, fechaCorta, fechaHora) y utilidades
  features/
    login/     Login y registro del primer usuario (AuthCard + CredencialesForm)
    pos/       Nueva venta por unidad o por peso (g/kg o monto exacto), carrito con signals y cobro
               (efectivo, transferencia o mixto) con idempotency_key
    productos/ Alta con foto multipart, buscador con debounce, filtro de inactivos y diálogo de edición
    ventas/    KPIs del rango, filtros por método/fecha/anuladas, listado paginado y detalle con anulación
    caja/      Apertura de turno, resumen en vivo, arqueo de cierre, movimientos e historial paginado
    reportes/  Presets de período, KPIs, barras CSS por método y por día, y top productos vendidos
```

---

## Principios clave de negocio

- **El servidor manda en plata:** el frontend muestra subtotales, totales, vueltos y diferencias de arqueo solo como **vista previa** de UX; los montos oficiales son siempre los que calcula y responde la API.
- **Idempotencia en cobros:** cada intento de venta envía un `idempotency_key` (`crypto.randomUUID()`) que se conserva ante errores de red para reintentar sin duplicar ventas.
- **Formato `es-AR` y fechas locales:** moneda `$ 1.234,56` y fechas `YYYY-MM-DD` calculadas en hora local (nunca mediante `toISOString()`).
