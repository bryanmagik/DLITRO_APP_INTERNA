# Estado actual de DLITRO

> **Lectura obligatoria al inicio de cada sesión.** Pendientes conocidos y diferencias entre ambientes.
> Actualizar este archivo cuando un punto se resuelva o aparezca uno nuevo.
>
> **Última actualización:** 21 de diciembre de 2026 (tarde).

Ambientes: staging `vbvyodvwvbsypzriortb` (branch `staging`, preview) · producción `uwymxjmyasnlmkitzvej`. Ver [`CLAUDE.md`](../CLAUDE.md) y [`STAGING.md`](../STAGING.md).

## Ramas y copia de trabajo

- Copia de trabajo única: `C:\dev\DLITRO`. Las carpetas de OneDrive son copias congeladas de agosto (todo su contenido ya está en GitHub).
- Rama de trabajo: `staging/security-hardening`.
- `main` está desactualizada: no usarla para builds ni PRs hasta reconciliarla.
- `rescate/main-agosto`: cambios de agosto sin integrar (incluye el buscador de usuarios). No mergear sin revisión.

## Staging

- Recreado el **2026-12-21** como branch preview `staging` (`vbvyodvwvbsypzriortb`) y cargado con las **43 migraciones del repo** (`db push --linked`).
- Esquema de tablas verificado: **42 tablas con columnas idénticas a producción**. Funciones y políticas difieren a propósito (staging tiene el hardening, `dispatch_map_branch_directory` y `worker_prices_order_entry_read`).
- Datos de prueba cargados con `supabase/seeds/staging_base.sql` (2026-12-21): sucursales `STAGING Centro` y `STAGING Norte`, 11 usuarios `<rol>@staging.dlitro.test` (uno por rol, más un tomador en Norte), productos `TEST …` y las tarifas de despacho de producción. La contraseña de los usuarios de prueba no está en el repo. Sin pedidos ni turnos.
- Observación: `dueno_dlitro` no ve sucursales ni productos (0 filas por RLS). Confirmar si es intencional.
- La staging anterior (`suscxwjloggmbsqdlgpj`) desapareció por ser preview; los registros históricos la siguen mencionando.

## Pendientes conocidos

### Seguridad / base de datos

- **Producción no tiene el hardening de funciones que ya está en staging:**
  - 7 funciones sin `search_path` fijo. — **Preparado, pendiente de aplicar.**
  - `is_superadmin` y `get_turno_abierto` ejecutables por `authenticated`. — **Preparado, pendiente de aplicar.**
  - Extensión `pg_trgm` instalada en el schema `public`. — Sin preparar (fuera de alcance del hardening).

  Archivos en `supabase/migrations_production_emergency/`: `20261103_harden_function_search_path_prod.sql`, su `_ROLLBACK.sql` y `_VERIFY.sql`. Antes de aplicar: correr VERIFY y guardar la salida como snapshot; el ROLLBACK asume un ACL previo que debe coincidir con ese snapshot.
- **Leaked password protection desactivada** en ambos ambientes (Supabase Auth).
- **22 vulnerabilidades en dependencias npm** (2 críticas, 5 altas). Revisar con `npm audit`; no usar `npm audit fix --force`.

### Migraciones

- **El historial de migraciones de PRODUCCIÓN no es reproducible:** 29 de sus 42 tablas (incluidas `pedidos`, `usuarios`, `sucursales`, `turnos`, `pagos_turno`) se crearon fuera de migraciones, y la primera migración registrada ya depende de ellas. Por eso cualquier branch nueva queda en `MIGRATIONS_FAILED` y vacía. **Pendiente: reconciliar** (baseline actual del esquema de producción + `migration repair`).
- **Historial divergente:** hay migraciones con el mismo nombre y distinto timestamp entre producción y el repo (p. ej. `order_audit_*`). **Nunca usar `supabase db push` contra producción hasta reconciliar.**
- `20260926120000_worker_prices_order_entry_read.sql` está aplicada **solo en staging**, no en producción.
- `20261016033406_dispatch_map_branch_directory.sql` **solo existe en staging**. El instalador 0.2.7 depende de ella, así que 0.2.7 no puede publicarse antes de aplicarla en producción.

### Releases

- Última release publicada: **v0.2.6**. La 0.2.7 está bloqueada por `dispatch_map_branch_directory` (ver arriba).
- La **clave privada de firma de Tauri** no está en el laptop actual (estaba en `C:\Users\bryan\.tauri\` del PC antiguo). Sin ella, las actualizaciones automáticas de escritorio no se pueden firmar.
- Para compilar el instalador faltan **Rust** y **Visual Studio C++ Build Tools** en el laptop actual.

### Pedidos y pagos

- **Uber y Rappi se registran con `metodo_pago = 'cortesia'` a propósito:** la plataforma cobra directo al cliente y la sucursal no recibe dinero; solo se registra la salida de producto. El `total` sí se conserva.
  - `cortesia` con tipo `local`/`puerta`/`despacho`/`retiro` y total 0 = regalo real.
  - Cualquier reporte de ventas, caja o rentabilidad debe distinguirlos por `tipo`, nunca solo por `metodo_pago`.
- **Descuadres pago vs. total vienen de propinas, no de atomicidad:** todo lo que se ingresa sobre el total al entregar se guarda en `pagos_turno` y se marca `[PROPINA]` en `notas` (`MisPedidosTab.tsx`, cálculo `pagoDiferencia`), sin campo propio ni tope. Hay errores de digitación tomados como propina (p. ej. $115.000 registrados en un pedido de $11.500; $200.000 en uno de $14.000). **Etapa 1 hecha (2026-12-21, solo frontend, pendiente de publicar):** al entregar (`MisPedidosTab`) y al crear con pago inmediato (`NuevoPedidoTab`) se exige reescribir el monto si la propina supera $5.000 o el 50 % del total, o si el cobro es menor al 50 % del total (`src/lib/validacionPago.ts`, `ConfirmacionMontoDialog`). Pendiente etapa 2: campo `propina` separado + RPC atómica de entrega (hoy se borran y reinsertan los pagos desde el navegador en dos pasos; si falla el segundo, el pedido queda sin pagos). Pendiente etapa 3: corregir el historial con `corregir_pagos_pedido_entregado`.
- Descuento de jarros aplicado sin ajustar el pago genera descuadres negativos menores.
- La devolución de jarros al stock se hace desde el frontend con lectura y luego escritura (`MisPedidosTab.tsx`): no es atómica y puede perder conteos con entregas simultáneas.
- El default de `pedidos.estado` en la BD sigue siendo `'tomado'` (estado sin uso). Hoy el frontend envía `en_preparacion` explícitamente.
