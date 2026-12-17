# Estilo del login del CMS — diseño corto

**Fecha:** 2026-12-17 · **Estado:** aprobado (opción A) · **Ruta corta**, sin spec numerada.

## Intención
`/admin/login` es la entrada de Producto, Marketing, Administrador y Operaciones y hoy se ve con los estilos del navegador. Debe verse como el resto del CMS.

## Enfoques
- **A · Tarjeta como «Cambiar contraseña» (elegido).** Reutiliza la pantalla ya resuelta (`/admin/cambiar-contrasena`): tarjeta blanca centrada sobre `bg-mt-canvas`, kit `_ui/styles.ts`. Coherente y sin piezas nuevas.
- **B · Pantalla dividida con foto de destino.** Más marca, pero exige elegir y cargar una imagen y diseñar una pantalla nueva. Descartado por el responsable.

## Decidido
- Tarjeta `max-w-md` centrada, con el logo `/megatravel-logo.png` (alt «Megatravel»), título «Iniciar sesión» y la línea «Entra con tu email y tu contraseña del CMS.».
- Campos y botón del kit (`field`, `buttonPrimary` a todo el ancho). «Ingresar» pasa a «Ingresando…» mientras envía.
- El error se muestra bajo los campos con `role="alert"`, y los dos campos quedan `aria-invalid` y enlazados al mensaje.
- Las dos pantallas sin marco (login y cambio de contraseña) usan DM Sans en el cuerpo, como el resto del CMS.

## No cambia
Acción `login`, redirecciones, `noindex`, ids, `autocomplete`, `maxLength`, `required` y textos de error. Sin dependencias, migraciones ni imágenes nuevas.

## Para quien lo construye
Espaciados y detalle visual dentro de los tokens `mt-*`. CMS solo escritorio: se revisa a 1280 y 1440 px.
