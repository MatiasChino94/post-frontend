<div align="center">

<img src=".github/assets/banner.svg" alt="Almacen Norma — Sistema de Punto de Venta (POS)" width="100%" />

<br />

[![Angular](https://img.shields.io/badge/Angular-22.3-dd0031?style=for-the-badge&logo=angular&logoColor=white)](https://angular.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-06b6d4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0_Strict-3178c6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Vitest-87_Tests_✔-6e9f18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![Locale](https://img.shields.io/badge/Región-es--AR_($)-1d3a5c?style=for-the-badge)](#principios-de-negocio-y-seguridad)

<p align="center">
  <strong>Interfaz de Punto de Venta (POS) rápida, accesible y pensada para el mostrador real de una despensa argentina.</strong><br />
  Construida con <em>Standalone Components</em>, <em>Signals</em>, formularios reactivos e íconos SVG propios — cero librerías externas de UI o gráficos.
</p>

<p align="center">
  <a href="#vista-general">Vista General</a> ·
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#galeria-de-pantallas">Galería de Pantallas</a> ·
  <a href="#atajos-de-teclado">Atajos de Teclado</a> ·
  <a href="#arquitectura">Arquitectura</a> ·
  <a href="#instalacion">Instalación</a>
</p>

</div>

---

## Vista General

**Almacen Norma (`post-frontend`)** es el cliente web de escritorio del sistema POS local para almacén y fiambrería, conectado a la API REST de `post-backend` (`http://127.0.0.1:3000/api`).

Está diseñado bajo una premisa de mostrador: **cobrar sin fricción**, tanto 100 % con teclado como con mouse, soportando mercadería por unidad y venta a granel (gramos, kilogramos o **por monto exacto pedido por el cliente**), arqueo de caja por turno y reportes visuales en tiempo real.

<p align="center">
  <img src=".github/assets/pos-venta.png" alt="Pantalla principal del POS Almacen Norma con catálogo y ticket en curso" width="100%" />
</p>

---

## Funcionalidades

| Módulo | Capacidades principales |
|---|---|
| 🛒 **POS — Nueva Venta** | Buscador con foco automático y `debounce` de 300 ms, filtros rápidos por sección derivados del catálogo, indicadores en vivo de unidades/gramos ya cargados en cada tarjeta y barra inferior fija de cobro en pantallas compactas. |
| ⚖️ **Venta por Peso y por Monto** | Para productos de fiambrería/granel (`kg`), permite ingresar gramos, kilogramos o **el importe exacto en pesos** (*«dame \$ 3.500 de jamón cocido»*), calculando hasta 9 decimales de kg para que el subtotal cierre al centavo. |
| 💵 **Cobro Seguro e Idempotente** | Modalidades **Efectivo** (con cálculo de vuelto en vivo), **Transferencia** y **Mixto** (efectivo + resto automático por transferencia). Protegido con `idempotency_key` (`UUID`) para reintentar ante fallos de red sin duplicar ventas. |
| 🧮 **Caja y Arqueo de Turno** | Bloqueo preventivo del POS si no hay caja abierta, apertura con fondo inicial, ingresos/egresos de efectivo en el turno, arqueo de cierre con diferencia previa (*Justa / Sobrante / Faltante*) e historial paginado de cierres. |
| 🏷️ **Productos y Precios** | Alta guiada paso a paso con subida de foto (`multipart/form-data`, validación local JPG/PNG/WEBP ≤ 2 MB), edición en diálogo modal, sugerencias de sección (`datalist`), baja lógica y reactivación. |
| 📊 **Ventas y Reportes** | Historial filtrable por rango de fechas locales (`YYYY-MM-DD` sin corrimiento UTC), método de pago con conteos en vivo y estado de anulación; detalle de ticket con anulación controlada y reportes con barras 100 % CSS y ranking *Top Productos*. |

---

## Galería de Pantallas

### Flujos de venta a granel y confirmación de cobro

<table>
  <thead>
    <tr>
      <th width="50%" align="center">Cálculo por peso o por monto exacto</th>
      <th width="50%" align="center">Cobro con cálculo de vuelto en vivo</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <img src=".github/assets/pos-peso-dialog.png" alt="Modal de carga por peso o monto exacto del cliente" width="100%" />
      </td>
      <td align="center">
        <img src=".github/assets/pos-cobro-dialog.png" alt="Modal de cobro en efectivo, transferencia o mixto" width="100%" />
      </td>
    </tr>
    <tr>
      <td align="center"><sub>El cliente pide un importe fijo (ej. <strong>$ 3.500</strong>) y el POS calcula los gramos exactos equivalentes.</sub></td>
      <td align="center"><sub>Previsualización inmediata del vuelto antes de confirmar; el monto oficial lo sella el backend.</sub></td>
    </tr>
  </tbody>
</table>

### Administración del catálogo y control del turno de caja

<table>
  <thead>
    <tr>
      <th width="50%" align="center">Catálogo de Productos y Precios</th>
      <th width="50%" align="center">Gestión de Caja, Movimientos y Arqueo</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <img src=".github/assets/productos.png" alt="Pantalla de alta y edición de productos y precios" width="100%" />
      </td>
      <td align="center">
        <img src=".github/assets/caja.png" alt="Pantalla de caja abierta, arqueo de cierre, movimientos e historial" width="100%" />
      </td>
    </tr>
    <tr>
      <td align="center"><sub>Alta con foto a la izquierda y buscador instantáneo con paginación y filtro de dados de baja a la derecha.</sub></td>
      <td align="center"><sub>KPIs del turno en vivo, formulario de arqueo, movimientos del cajón e historial de cierres anteriores.</sub></td>
    </tr>
  </tbody>
</table>

### Auditoría de ventas diarias y reportes por período

<table>
  <thead>
    <tr>
      <th width="50%" align="center">Ventas del turno / rango</th>
      <th width="50%" align="center">Reportes y Top Productos</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td align="center">
        <img src=".github/assets/ventas.png" alt="Listado de ventas con KPIs y filtros por medio de pago" width="100%" />
      </td>
      <td align="center">
        <img src=".github/assets/reportes.png" alt="Reportes por período con barras CSS y ranking de productos" width="100%" />
      </td>
    </tr>
    <tr>
      <td align="center"><sub>Totales por medio de pago, chips con conteo en vivo y acceso al desglose completo y anulación.</sub></td>
      <td align="center"><sub>Presets rápidos (Hoy, Ayer, 7 y 30 días), evolución diaria con barras CSS puras y productos más vendidos.</sub></td>
    </tr>
  </tbody>
</table>

<details>
  <summary><strong>🔐 Ver pantalla de Inicio de Sesión (Autenticación JWT)</strong></summary>
  <br />
  <p align="center">
    <img src=".github/assets/login.png" alt="Pantalla de login de Almacen Norma" width="78%" />
  </p>
</details>

---

## Atajos de Teclado

La interfaz cumple **WCAG AA** (contraste verificado, foco `:focus-visible` siempre presente, roles `dialog` / `alertdialog` / `alert` / `status`) y permite operar el mostrador sin soltar el teclado:

| Tecla | Contexto | Acción |
|---|---|---|
| <kbd>Enter</kbd> | Buscador del POS | Agrega inmediatamente el primer resultado al ticket (o abre *«¿Cuánto lleva?»* si es por kg) y limpia la búsqueda. |
| <kbd>Enter</kbd> | Diálogo *«¿Cuánto lleva?»* | Confirma los gramos/monto calculados y devuelve el foco al buscador del POS. |
| <kbd>Esc</kbd> | Cualquier ventana modal | Cierra el diálogo activo a nivel global (`document`), respetando confirmaciones anidadas y envíos en curso. |
| <kbd>Tab</kbd> / <kbd>Shift</kbd> + <kbd>Tab</kbd> | Toda la aplicación | Recorre controles con contorno de foco verde de alto contraste (`brand-600`) y botones cómodos (≥ 44 px). |

---

## Arquitectura

El proyecto aplica una arquitectura modular por *features* con rutas *lazy-loaded* y dependencia estricta en una sola dirección (`features → services → core`), apoyada en componentes primitivos reutilizables dentro de `shared/`.

```mermaid
flowchart LR
  subgraph UI["features/ (Rutas Lazy)"]
    Page["*.page.ts\n(Contenedor de estado)"]
    Blocks["Subcomponentes UI\ninput() / output() / model()"]
    Page --> Blocks
  end

  subgraph Shared["shared/"]
    Prim["ModalShell · Paginador\nConfirmDialog · AyudaDialog\nAppIcon · Pipes es-AR"]
  end

  subgraph Data["services/"]
    HttpSvc["ProductosService\nVentasService\nCajaService\nReportesService"]
  end

  subgraph Core["core/"]
    CoreMod["AuthService (Signals + /auth/me)\nauthInterceptor (Bearer + 401)\nauthGuard · ToastService\nmodels.ts · api.config.ts"]
  end

  Backend[("post-backend\n127.0.0.1:3000/api\nSQLite")]

  UI --> Shared
  UI --> Data
  UI --> Core
  Data --> Core
  CoreMod --> Backend
  HttpSvc --> Backend
```

### Estructura de carpetas (`src/app/`)

```text
src/app/
├── core/                  # Configuración única de API, modelos readonly, Auth JWT (8 h), interceptor y guards
├── services/              # Un servicio HTTP tipado por recurso (sin lógica de vista)
├── layout/                # Shell con header azul marino (modo Hub en /pos y retorno rápido en subpantallas)
├── shared/                # ModalShell, Paginador, ConfirmDialog, ToastContainer, 24 íconos SVG y pipes es-AR
└── features/
    ├── login/             # LoginPage, RegistroPage, AuthCard y CredencialesForm compartido
    ├── pos/               # PosPage, PosEstadoCaja, PosCatalogo, PosTicket, PosTicketItem, Carrito y diálogos
    ├── productos/         # ProductosPage, ProductoAltaPanel, ProductosLista, ProductoCamposForm, FotoPicker y diálogo
    ├── caja/              # CajaPage, CajaAbrirForm, CajaResumenPanel, CajaMovimientosPanel y CajaHistorialTabla
    ├── ventas/            # VentasPage, VentasKpis, VentasFiltros, VentasLista, VentaDetalleDialog y VentaPagosResumen
    └── reportes/          # ReportesPage, ReportesPeriodo, ReportesKpis, ReportesDesglose y ReportesTopProductos
```

### Principios de negocio y seguridad

> [!IMPORTANT]
> **El servidor manda en plata:** El frontend calcula subtotales, totales, vueltos y diferencias de arqueo únicamente como **vista previa de UX** para guiar al cajero en vivo. El importe oficial de cada venta, el vuelto y el arqueo de cierre son siempre los que calcula y responde `post-backend` con los precios vigentes en base de datos.

- **Tipado estricto de punta a punta:** `"strict": true` y `"strictTemplates": true` activos, cero uso de `any` y contratos `readonly` que espejan las respuestas reales del backend.
- **Sin carreras de red:** las búsquedas, paginaciones y cambios de filtro cancelan automáticamente las suscripciones HTTP previas en vuelo.
- **Fechas locales seguras:** todos los filtros `YYYY-MM-DD` y pipes de visualización operan en hora local (`hoyLocal()`), evitando saltos de día nocturnos por conversión a UTC (`toISOString()`).
- **Sesión validada en el arranque:** `provideAppInitializer` verifica el token guardado contra `GET /api/auth/me` antes del primer render; cualquier `401` posterior limpia la sesión y redirige a `/login`.

---

## Instalación

### Requisitos previos

- **Node.js** 20 LTS o 22+ y **npm** 11+
- El repositorio hermano **`post-backend`** corriendo localmente en `http://127.0.0.1:3000`

### 1. Iniciar el backend (`post-backend`)

```powershell
cd ..\post-backend
npm install
npm run dev
# API disponible en http://127.0.0.1:3000
```

### 2. Iniciar el frontend (`post-frontend`)

```powershell
cd ..\post-frontend
npm install
npm start
# Abrir en el navegador: http://localhost:4200
```

> [!TIP]
> La primera vez que arranques con una base de datos vacía, entrá en **`Crear el primer usuario`** (`/registro`) desde la pantalla de login para dar de alta al usuario administrador. Una vez creado, el backend bloquea automáticamente nuevos registros (`403`).

### Comandos de desarrollo y verificación

| Comando | Acción |
|---|---|
| `npm start` | Levanta el servidor de desarrollo con recarga en caliente en `http://localhost:4200` |
| `npm test -- --watch=false` | Ejecuta las **20 suites (87 tests)** unitarios y de integración en **Vitest** |
| `npm run build` | Genera el bundle optimizado de producción en `dist/post-frontend/` |

### Configuración del origen de API

La URL del servidor e imágenes está centralizada en un único archivo ([`src/app/core/api.config.ts`](src/app/core/api.config.ts)):

```ts
export const API_ORIGIN = 'http://127.0.0.1:3000';
export const API_BASE = `${API_ORIGIN}/api`;
```
