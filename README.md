# ro_frontend — Riesgo Operacional MAF

Interfaz web (React 19 + Vite + React Router 7) del sistema de Registro y Captura de Eventos de Pérdida (EVDP).
Consume la API de [ro_Backend](https://github.com/Dagi08/ro_backend).

## Puesta en marcha

```bash
npm install
npm run dev
```

La app llama a la API en `http://<host-actual>:8003` (ver `API` en las páginas), así que el back debe correr en el puerto 8003 del mismo host.

## Perfiles

| Perfil | Vistas |
| --- | --- |
| **Solicitante** (Usuario) | Inicio, Nueva Solicitud, Mis Solicitudes |
| **Analista RO** (RO / admin) | Inicio, Bandeja de Revisión (análisis RO), Gestión de Usuarios, Configuración |

Un usuario con rol RO puede alternar entre las vistas de Analista y Solicitante desde el menú lateral.

## Estructura

```
public/
  favicon.svg            Favicon (logo MAF)
src/
  assets/maf-logo.svg    Logo MAF (pantalla y PDF)
  components/            Layout, Sidebar, Modal, LoginForm...
  constants/roData.js    Catálogos (tipos de evento, líneas de negocio, procesos)
  pages/
    EVDPForm.jsx         Registro de solicitud (Solicitante)
    EVDPMisEventos.jsx   Mis solicitudes
    EVDPRevision.jsx     Bandeja y análisis RO (Analista)
    AdminUsuarios.jsx    Gestión de usuarios
    AdminConfig.jsx      Configuración de áreas
  styles/                CSS por módulo
  index.css              Tokens de diseño, reset y utilidades globales
```

---

## Historial de cambios

### Registro consolidado (`RegistroConsolidado.jsx`, ruta `/evdp/consolidado`)

Nueva opción **Registro Consolidado** en el menú del Analista RO:

- **Filtros:** mes, año (de registro), clasificación, estado (Abierto / Cerrado) y tipo de evento nivel 1 y nivel 2 (el nivel 2 depende del 1).
- **Tablas:** una para Eventos de Pérdida y otra para Incidentes, cada una con su propia **paginación de 20**, ordenadas del más reciente al más antiguo. Al elegir una clasificación se muestra solo su tabla.
- **Exportar a Excel:** descarga el `.xlsx` con los filtros aplicados.
- Al hacer clic en una fila se abre el análisis del registro.

### Análisis RO — Evento de Pérdida (`EVDPRevision.jsx`)

#### Campos nuevos en el formulario

| Sección | Campo | Tipo | Campo API | Obligatorio |
| --- | --- | --- | --- | --- |
| 2. Descripción del evento | Tipo de pérdida | Select (`Directa` / `Indirecta`) | `tipo_perdida` | Sí |
| 2. Descripción del evento | Causas | Textarea (máx. 500) | `causas` | Sí |
| **8. Plan de acción** *(nueva sección)* | Código de plan de acción | Texto (máx. 100) | `plan_accion` | Sí |
| 8. Plan de acción | Responsable del área | Texto (máx. 200) | `plan_responsable` | No |
| 8. Plan de acción | Descripción del plan | Textarea | `plan_descripcion` | No |
| 8. Plan de acción | Fecha de implementación | Fecha | `plan_fecha_implementacion` | No |

**Proceso** (`proceso`) ahora también se valida como obligatorio, porque el back lo exige.

Estos campos ya existían en pantalla y ahora **se guardan** porque el back tiene sus columnas: `jefe_nombre`, `jefe_cargo`, `factor_riesgo`, `estado_evento`, `descripcion_recupero`, `codigo_riesgo`, `tipo_afectacion_riesgo` y `nivel_exposicion`.

Los campos nuevos también aparecen en el **PDF** (secciones 2 y 8).

#### Correcciones

- **"Evento no encontrado" después de guardar:** al guardar, el back renombra el código (`SOL-` → `EVP-`/`INC-`) y el front volvía a pedir el código viejo de la URL. Ahora vuelve a la bandeja con `navigate('/evdp/revision', { replace: true })`, sin cerrar el detalle a mano, porque React Router 7 aplica la navegación después.
- El mensaje de éxito muestra el código nuevo.

### Logo y favicon

- Logo MAF en `src/assets/maf-logo.svg`, usado en el encabezado de "Registro y Captura de Eventos de Pérdida" y en el PDF. En el PDF va incrustado en el HTML para que se vea aunque la impresión se lance antes de que cargue la imagen.
- `public/favicon.svg` reemplazado por el logo MAF.

### Responsive y UI/UX

| Antes | Después |
| --- | --- |
| En ≤768px el menú lateral se ocultaba sin alternativa | Barra superior con botón ☰ y menú deslizable (se cierra con Esc, tocando fuera o al navegar) |
| Tablas con `overflow: hidden` recortaban columnas | Desplazamiento horizontal (`overflow-x: auto`) |
| `.main-area` crecía con el contenido | `min-width: 0`: las tablas anchas ya no empujan la página |
| Tarjetas del dashboard en 4 columnas fijas | `auto-fit` (mínimo 200px) |
| Grid del dashboard `350px 1fr` | Una columna en ≤1024px |
| 10 grids inline `'1fr 1fr'` (análisis RO y formulario) | Constante `GRID_2`: 2 columnas en pantalla ancha, 1 en angosta |
| Filas de montos, botones de nivel de exposición y botones Excel/PDF/Guardar sin wrap | Bajan de línea (`flexWrap`); en móvil los botones van a todo el ancho |
| Inputs de 14px (iOS hacía zoom) | 16px en móvil |
| `transition: all` | Solo propiedades específicas, 160ms con `--ease-out` |
| Sin respuesta al presionar | `scale(0.97)` en `:active` |
| Hover en todos los dispositivos | Solo con mouse (`hover: hover`) |
| Animación de página de 300ms | 200ms y 4px |
| Sin soporte de movimiento reducido | `prefers-reduced-motion`: solo fundidos |
| `100vh` | `100dvh` |

Archivos modificados: `index.css`, `styles/layout.styles.css`, `styles/evdp.styles.css`, `styles/admin-usuarios.css`, `components/Layout.jsx`, `components/Sidebar.jsx`, `pages/EVDPRevision.jsx`, `pages/EVDPForm.jsx`.

### Pendientes conocidos

- Login y Cambio de contraseña todavía muestran "MAF" como texto, no el logo.
- `EVDPRevision.jsx` (~1.400 líneas) tiene muchos estilos inline repetidos: conviene pasarlos a clases CSS.
- `monto_final_validado` y `estado_final` no tienen campo en el formulario.
