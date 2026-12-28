# Spec 008 · Administración

Estado: **aprobada** por el responsable (2026-12-14; preguntas 1–4 resueltas en D12)
Diseño de origen: [Prototipo, fidelidad y Operaciones](../../superpowers/specs/2026-12-11-prototipo-fidelidad-y-operaciones-design.md) (§2 prioridad, §4 roles y §9 fase 5, «008 (reescrita)»). Reescribe la fila 008 del [roadmap](../../roadmap.md) ([RF-29, RF-60, RF-72 y RNF-06](../../producto/requisitos.md)).\
Referencia: `prototipos-mega-web` @ `7ab149e` — `cms-prototipo/src/components/secondary/AdminSettingsView.tsx`, `context/CMSContext.tsx` (`useCMS`), `types/cms.ts` y `components/layout/Sidebar.tsx`. Capturas [30 Configuración](../../diseno/cms/capturas/30-administracion-configuracion.png), [31 Usuarios](../../diseno/cms/capturas/31-administracion-usuarios.png) y [32 Historial](../../diseno/cms/capturas/32-administracion-historial.png).\
UX: [ux.md](ux.md). Plan: [2026-12-14-008-administracion.md](../../superpowers/plans/2026-12-14-008-administracion.md).\
Depende de: 014 (cinco roles), 015 (plantillas y publicación), 016 (cupos), 018 (editor y kit `_ui`). Una migración (`users`, `settings` y `cms_audit_events`, B1). Sin dependencias nuevas.

## 1. Problema y objetivo

El CMS ya autentica a sus usuarios, pero el alta de Administrador depende de `scripts/admin-bootstrap.ts`. En Catálogos existe un editor de `settings`; los programas ya heredan plantillas y algunas escrituras dejan trazas en `state_changes`, `quota_history` y `operation_audit`. Falta un módulo que reúna la configuración, gestione el ciclo de acceso y permita consultar quién cambió qué y cuándo. En el prototipo, `inviteUser` solo añade una fila simulada al store. RF-29 dispone el alta con contraseña temporal y el repositorio carece de servicio de envío y de un ADR para incorporarlo (D2).

Al terminar esta spec, Administrador gestiona configuración y usuarios, y junto a Producto consulta el historial que le corresponde. Uso interno y solo escritorio (D10).

## 2. Pantallas

| Pantalla | Ruta | Qué muestra |
|---|---|---|
| Administración · Configuración y Plantillas | `/admin/administracion` | Cabecera «Administración» y tres pestañas. Tarjetas «Configuración General» (WhatsApp comercial), plantillas (condiciones, notas de hoteles, tarifas y suplementos) y aviso legal. «Etiqueta de contacto» y «URL de términos generales» se conservan del editor actual. «Guardar configuración» guarda el conjunto. |
| Administración · Usuarios | `/admin/administracion?pestana=usuarios` | «Usuarios (N)», tabla de nombre, correo, rol, último acceso, estado y acciones; «Crear usuario», cambio de rol, desactivar/reactivar, restablecer contraseña y desbloquear. El alta y el restablecimiento muestran la contraseña temporal una vez. |
| Administración · Historial de cambios | `/admin/administracion?pestana=historial` | «Historial de cambios (N)» y tabla Fecha/Hora, Registro, Acción, Responsable y Detalle; filtros por fecha, responsable, acción y registro, y «Siguiente» cuando hay más filas. Producto entra aquí desde el menú y ve esta única pestaña. |
| Cambio obligatorio de contraseña | `/admin/cambiar-contrasena` | Nueva contraseña, confirmación y «Guardar contraseña». Accesible con sesión de cambio obligatorio; tras guardar, abre el CMS con una sesión nueva. |
| Editor · Restaurar plantilla | `/admin/programas/[id]?seccion=tables` y `?seccion=related-conditions` | «Restaurar plantilla global» en cada grupo de notas y condiciones; «Usar aviso legal global» en el aviso. Confirmación y guardado con la versión del programa. |
| Menú | Lateral del CMS | «Administración» (icono `Settings`), después de «Catálogos Maestros» y antes de «Automatizaciones», en «Recursos y configuración». |

## 3. Backend

En `src/lib/auth/`, `src/lib/content/`, `src/lib/admin/` y `src/app/admin/**/actions.ts`, con tests sobre la base de pruebas.

| ID | Cambio |
|---|---|
| B1 | Migración `0013` con rollback: `users` gana `displayName` y `lastLoginAt` anulables, `active` (por defecto `true`) y `mustChangePassword` (por defecto `false`); `settings` gana `version` (inicial 1). Añadir `cms_audit_events` de solo inserción para actor, fecha, acción, tipo, identificador de registro y detalle estructurado permitido, con índice de paginación por fecha e id. Mantener filas, credenciales, sesiones vigentes y valores actuales; los usuarios existentes empiezan con nombre y último acceso desconocidos. El historial empieza con las trazas reales disponibles. |
| B2 | Reutilizar `can` y `PERMISSIONS`. `settings.write` y nuevo `users.manage` solo Administrador; nuevo `audit.read` Administrador y Producto. Guardas de página antes de cargar datos, `requireRole` literal en las acciones administrativas y permisos actuales de cada bloque para restaurar plantillas. |
| B3 | Usuarios: listar y crear con nombre, correo único normalizado y uno de los cinco roles de 014. Generar la contraseña temporal en servidor y guardar su hash de ADR-003. Alta, cambio de rol, desactivar/reactivar, restablecer y desbloquear se auditan en la misma transacción. Revocar todas las sesiones del usuario al desactivar, cambiar rol o restablecer. Desbloquear limpia contador y vencimiento del bloqueo. Serializar cambios concurrentes que afecten a la última cuenta administradora con acceso permanente (D3). Adaptar el bootstrap según D11. |
| B4 | Extender `authenticate`, `validateSessionToken` y el DAL de autenticación. Una cuenta desactivada recibe el error genérico de acceso. El login revalida cuenta y credencial antes de emitir sesión para cubrir carreras con restablecimiento o baja. La sesión temporal admite cambio de contraseña y cierre de sesión. El proxy redirige la navegación y el DAL y las tres rutas de subida comprueban la restricción en el servidor. Al cambiar, validar sesión y contraseña nueva, sustituir hash, limpiar obligación, revocar sesiones previas y emitir una normal en la misma transacción. Registrar `lastLoginAt` al completar un acceso normal o el cambio obligatorio. |
| B5 | Mover el editor de `/admin/catalogos/configuracion` a Administración con una redirección al destino protegido. Reutilizar `getContentSettings` y la escritura actual sobre `settings.id = 1`. Añadir edición de `whatsapp`, normalizado como número internacional para `whatsappQuoteUrl` (vacío conserva el comportamiento sin número). Aplicar concurrencia optimista según el patrón del ADR-005. Versionar y auditar el conjunto en una transacción, e invalidar las lecturas públicas por la vía de catálogo tras un guardado correcto. |
| B6 | Mantener el alta de `createProgram` con copia de las notas y filas iniciales de condiciones; conservar las copias de la clonación. En la ficha pública y el exportador, las condiciones siguen `useGlobalConditions` y el aviso propio prevalece cuando existe. Al restaurar, copiar las notas vigentes al grupo elegido, reactivar las condiciones globales conservando las propias, o quitar el aviso particular para heredar el global. Cada restauración comprueba y sube `programs.version` y registra el cambio en la misma transacción. |
| B7 | Historial de solo lectura en un listado con cursores de 50 filas ordenado por fecha, origen e id descendentes. Proyectar `state_changes` (transiciones), `quota_history` (cambios de cupo con su origen), los movimientos de `operation_audit` (alta de movimiento, incluido «No devuelto») y `cms_audit_events`. Identificar responsable (nombre o correo del equipo, actor de servicio si corresponde), acción y registro (por ejemplo, MTPE o salida). Aplicar permisos y filtros antes del recuento y la paginación, con fechas de Lima; D6 fija qué datos se proyectan. |
| B8 | Instrumentar escrituras de contenido sin evento propio en el punto de mutación compartido, en la transacción de la escritura: programas y bloques, salidas, catálogos, promociones, banners y pop-ups, medios y sincronización de Mega Blog que cambia el contenido. Incluir altas, cambios y bajas, y los cambios de Administración y contraseña. Reutilizar las trazas de B7 para los hechos que ya registran. Conservar identificación del registro nuevo de auditoría aunque el contenido se elimine. |

## 4. Requisitos

| ID | Requisito | Criterio de aceptación |
|---|---|---|
| R1 | Las pantallas de §2 **deberán** seguir la estructura y textos del prototipo con las excepciones de §6. | Capturas lado a lado a 1280 y 1440 px en `qa/`; `qa.md` sin P0 ni P1. |
| R2 | Administrador **deberá** poder acceder a las tres pestañas. Producto solo consulta el historial de contenido; Marketing, Ventas y Reservas quedan fuera del módulo. | Tests por los cinco roles en menú, página, URL directa y acciones; `guard.test.ts` en verde. |
| R3 | El alta y el restablecimiento **deberán** entregar una contraseña temporal una vez y exigir su cambio antes de acceder al CMS (RF-29). | Tests de alta con los cinco roles, correo duplicado, intentos por acceso directo y por API, cambio correcto, invalidación de sesiones previas y rechazo de la contraseña temporal tras el cambio. |
| R4 | Administrador **deberá** poder cambiar rol, desactivar/reactivar y desbloquear sin perder la última cuenta con acceso administrativo permanente. | Tests de revocación inmediata, reactivación sin recuperar sesiones revocadas, desbloqueo, dos mutaciones concurrentes sobre las últimas cuentas elegibles y redeploy que conserva los cambios de Usuarios (D11). |
| R4b | Administrador **deberá** poder eliminar una cuenta (2026-12-28), con confirmación. Se cierran sus sesiones, su correo queda libre, lo que creó se conserva y el historial sigue mostrando su nombre. No puede eliminar la propia ni la última cuenta administrativa permanente. Una cuenta con anulaciones o cierres en Operaciones solo se desactiva. | Tests de permisos, cuenta propia, dos bajas concurrentes, referencias que bloquean, correo reutilizado e historial. |
| R5 | Administrador **deberá** poder guardar la configuración global de su versión y ver el WhatsApp y aviso vigentes en la web pública (RF-60). | Tests del formulario y de una versión obsoleta → `conflict`, sin escritura ni auditoría; test de redirección de Catálogos; QA verifica número, mensaje con programa/fecha (RF-14) y aviso global. |
| R6 | Cada programa nuevo **deberá** recibir las plantillas y cada grupo **deberá** poder restaurarse (RF-57, RF-60). | Tests de alta, clonación, plantillas actualizadas, notas personalizadas, condiciones en ambos modos, aviso con y sin sobreescritura y restauración de una versión obsoleta. |
| R7 | El historial **deberá** permitir identificar responsable, cambio y fecha en las escrituras cubiertas por B7–B8 (RF-72, RNF-06). | Tests de eventos históricos y nuevos, transacción fallida, borrado, cambios de sistema, filtros combinados, empate de fecha sin repetir ni perder filas, permisos y proyección sin datos privados. |
| R8 | Las pantallas **deberán** cumplir AA: teclado, foco visible, nombres accesibles, objetivos ≥ 44 px y contraste AA. | Axe sin hallazgos y recorrido de teclado en `qa.md`. |

## 5. No debe cambiar

- Login con Argon2id, cookie, sesiones de 8 h y bloqueo tras 5 fallos durante 15 min (ADR-003), con la nueva restricción de sesión de B4.
- Los cinco roles de 014 y sus permisos en los demás módulos; los permisos de escritura por bloque del editor.
- El modelo de cupos de Operaciones (016), sus permisos, auditoría privada, almacenamiento y anexos; la 012 conserva la conciliación de correos.
- Catálogos Maestros, clonación, ficha pública y exportación, con los efectos de las plantillas, aviso legal y WhatsApp descritos en B5–B6.

## 6. Decisiones

- **D1 · Navegación y permisos** (diseñador): tres pestañas con URL enlazable y menú según §2. Configuración es la entrada de Administrador. Para Producto se redirige a Historial y una petición a otra pestaña se rechaza antes de cargar sus datos. Para asignar roles se aplica la lista de cinco roles de 014 y del diseño §4, que amplía la enumeración de RF-29.
- **D2 · Alta y recuperación** (diseñador): contraseña temporal generada con el patrón de `admin:create` y mostrada una vez para entrega directa por Administrador, como dispone RF-29. La nueva contraseña es distinta de la temporal y tiene entre 15 y 1024 caracteres. El cambio obligatorio invalida la temporal y sus sesiones. La contraseña, los hashes y los tokens quedan fuera de logs, cachés e historial (pregunta 1).
- **D3 · Continuidad de acceso** (diseñador): mantener al menos un Administrador activo con contraseña permanente. Un bloqueo transitorio tiene la caducidad de ADR-003 y cuenta como recuperable. Desactivar o degradar la última cuenta elegible se rechaza; Administrador pide a otro Administrador que le restablezca la contraseña. Las cuentas se conservan para mantener la autoría.
- **D4 · Configuración** (diseñador): el prototipo ofrece contacto/WhatsApp, vigencia, condiciones, notas de hoteles y tarifas, y aviso legal. El store también tiene notas de suplementos y etiqueta de contacto. Se conserva la edición de estos y de la URL de términos del editor actual. WhatsApp se introduce como número internacional y la zona horaria permanece como configuración existente. La vigencia queda fuera por 016 R4 y 018 C12 (pregunta 2).
- **D5 · Herencia y concurrencia** (diseñador): las notas son copias editables, las condiciones siguen la plantilla vigente mientras se use el modo global y el aviso local prevalece sobre el global. Restaurar actúa sobre un grupo. La versión de cada formulario detecta escrituras concurrentes. La versión sirve para guardar y el historial para consultar eventos.
- **D6 · Fuentes y proyección del historial** (diseñador): combinar trazas existentes con eventos nuevos, una fila por hecho, distinguiendo movimiento y cambio de cupo. El detalle resume los campos o grupos afectados, o la transición del estado o el cupo. Proyectar campos permitidos por fuente y excluir datos de reservas, pasajeros y adjuntos, y textos libres de Operaciones. Los eventos de cuentas son visibles solo para Administrador. El recuento «N» indica los resultados autorizados tras filtrar. Los eventos anteriores cubren solo lo que se registró y aún existe.
- **D7 · Retención** (diseñador): mantener los eventos hasta que se apruebe una política de conservación. El historial es de solo lectura y las escrituras nuevas no pierden sus eventos al eliminar contenido (pregunta 3).
- **D8 · Correos observados** (diseñador): la cuarta pestaña aparece en el prototipo y queda para la 012. Omitir su enlace, contador y mención en el encabezado de Administración.
- **D9 · Construcción** (responsable, 2026-12-14): backend y QA con Codex `gpt-6.2-sol` high; UI con Codex `gpt-6.3-astra` high, impeccable y Playwright autorizados. Revisión breve con Claude Opus medium si divergen las capturas.
- **D10 · Solo escritorio** (responsable, 2026-12-14): aceptación a 1280 px (mínimo) y 1440 px sin desbordamiento horizontal de la página; 360 y 768 px quedan fuera de la aceptación.
- **D11 · Bootstrap** (diseñador): hoy el pre-deploy de `develop` restablece la cuenta si ya existe. Proponer que el modo automático solo cree una cuenta ausente y que un modo explícito de recuperación la reactive, la desbloquee y restablezca sus credenciales y rol, con revocación y auditoría transaccional (pregunta 4).

- **D12 · Respuestas del responsable** (responsable, 2026-12-14): (1) A, contraseña temporal entregada por Administrador y cambio obligatorio (D2, RF-29 sin cambios); (2) A, sin vigencia de cupos: RF-60, RF-63 y sus referencias se alinean con 016 y 018 (D4); (3) A, historial sin purga automática (D7); (4) A, el pre-deploy solo crea la cuenta de bootstrap si falta y la recuperación es una ejecución explícita (D11). B8 se mantiene completo.

## 7. Preguntas abiertas

Ninguna: resueltas en D12.
