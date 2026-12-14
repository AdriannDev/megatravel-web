# Spec 008 · UX

Estado: **borrador** (pendiente de aprobación del responsable)

| ID | Criterio |
|---|---|
| UX1 | Fidelidad de escritorio a 1280 y 1440 px contra las capturas 30–32, con comparativas en `qa/` para las tres pestañas y capturas del cambio de contraseña y las restauraciones. La página no se desborda en horizontal (D10). |
| UX2 | Reutilizar el kit 018 (`PageHeader`, `AdminDialog`, `StatePill`, `Toaster`, formularios y segmentado), iconos `lucide-react` y tokens `--color-mt-*`. Pestañas como enlaces con `aria-current`; Producto ve únicamente «Historial de cambios». |
| UX3 | Configuración: conservar el orden de WhatsApp, condiciones, notas y aviso legal. Indicar «WhatsApp comercial» y pedir número internacional. Una fila por condición o nota, con borrado identificado y foco al añadir. «Guardar configuración» informa éxito o error y, ante conflicto, permite recargar la versión actual. |
| UX4 | Usuarios: «Crear usuario» abre nombre, correo y rol (Administrador, Producto, Marketing, Ventas o Reservas). Tabla con estado textual («Activo», «Cambio de contraseña pendiente», «Bloqueado» o «Desactivado», con prioridad al estado que impide el acceso) y «Último acceso» en fecha de Lima o «—» con nombre accesible. Para cuentas sin nombre, mostrar «Sin nombre». |
| UX5 | Crear/restablecer presenta «Contraseña temporal» con «Copiar contraseña» y aviso de entrega directa. Al cerrar se descarta el resultado con la contraseña. El cambio obligatorio muestra el requisito de 15 a 1024 caracteres, confirmación y errores junto al campo, y permite cerrar sesión. |
| UX6 | Cambio de rol, desactivación y restablecimiento requieren confirmación con el usuario identificado y el efecto de cerrar sus sesiones. Reactivar y desbloquear explican el resultado al guardar. Si la acción dejaría al CMS sin Administrador con acceso permanente, mostrar «Debe quedar al menos un administrador activo con contraseña permanente». |
| UX7 | Historial: «Desde», «Hasta», «Responsable», «Acción» y «Registro» (por ejemplo, MTPE); «Aplicar filtros» y «Limpiar filtros» conservan un foco predecible. N indica resultados autorizados con los filtros actuales. Mostrar «Aún no hay cambios registrados» o «No hay cambios para estos filtros», según corresponda, y «Siguiente» cuando haya cursor. Fecha y hora en es-PE, America/Lima. |
| UX8 | Restaurar: confirmación que identifica el grupo y su efecto, con foco inicial en «Cancelar». Si hay ediciones sin guardar en ese grupo, avisar que se sustituirán al confirmar. La restauración actualiza el grupo con la nueva versión y ofrece recargar ante un conflicto. Las condiciones propias guardadas siguen disponibles al volver al modo propio. |
| UX9 | Objetivos ≥ 44 px, foco visible, texto ≥ 12 px con contraste AA y estados distinguibles por texto. Diálogos con foco atrapado y devuelto, controles con nombre accesible y mensajes de guardado, espera o fallo anunciados. |
