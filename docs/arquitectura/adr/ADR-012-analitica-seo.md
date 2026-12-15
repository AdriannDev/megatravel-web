# ADR-012 · Script de analítica de la web pública

- Estado: **Aceptado** por el responsable el 2026-12-14. [Spec 007, D8](../../specs/007-seo-analitica/spec.md#6-decisiones)
- Fecha: 2026-12-14 · Revisar en la activación y cuando cambien el volumen, la retención, las condiciones del proveedor o las rutas de colección.

## Decisión

El responsable eligió **B · Google Analytics 4 con Consent Mode básico** el 2026-12-14. Usar una propiedad de la agencia. Mantener `ANALYTICS_PROVIDER=off` hasta publicar `/privacidad` con el texto aprobado, validar las condiciones de tratamiento y revisar la evidencia de red de 007. Al activar, fijar `ANALYTICS_PROVIDER=ga4` y `ANALYTICS_SITE_ID` al ID de medición `G-…` en el despliegue. Pasar al cliente solo el identificador público validado que requiere la etiqueta.

Cargar `gtag.js` mediante `next/script` con `afterInteractive` en la web pública elegible, tras una elección vigente que permita analítica. Antes de aceptar hay cero solicitudes y cookies de GA4. Inicializar `ad_storage`, `ad_user_data` y `ad_personalization` como `denied` y mantenerlos así. El aviso global cubre analítica y redes según R5. Los embeds mantienen la acción contextual por recurso. [Script de Next.js 16](https://nextjs.org/docs/app/api-reference/components/script), [Consent Mode básico](https://developers.google.com/tag-platform/security/concepts/consent-mode), [Configuración de consentimiento](https://developers.google.com/tag-platform/security/guides/consent)

Desactivar Google signals y la medición mejorada en la propiedad. Configurar `send_page_view: false` y emitir solo los eventos explícitos de R4 desde la aplicación. Omitir `user_id`, referentes y datos personales o de contacto, y enviar la URL canónica limpia. Revisar los campos técnicos que añade GA4 en el tráfico real de prueba. Al revocar, bloquear el envío con el mecanismo de inhabilitación de la etiqueta antes de expirar las cookies propias de GA4 del sitio, incluidas `_ga` y `_ga_<container-id>` donde se hayan creado. Verificar la retirada y cero tráfico en la navegación siguiente. [Google signals](https://support.google.com/analytics/answer/9445345), [Medición mejorada](https://support.google.com/analytics/answer/9216061), [Configuración de GA4](https://developers.google.com/analytics/devguides/collection/ga4/reference/config), [Inhabilitación de la etiqueta](https://developers.google.com/tag-platform/security/guides/privacy), [Cookies de GA4](https://support.google.com/analytics/answer/11397207)

## Motivo

| Opción | Privacidad y RNF-15 | Coste y control de datos | Next.js 16 y mantenimiento |
|---|---|---|---|
| A · Umami Cloud (descartada) | El tracker web funciona sin cookies y habría permitido enviar vistas y eventos explícitos sin referente, captura de errores, replay ni identificadores personalizados. El proveedor recibe datos técnicos de la conexión al servir el script y la colección. El aviso contextual de redes se mantiene. [FAQ](https://docs.umami.is/docs/faq), [Configuración](https://docs.umami.is/docs/tracker-configuration), [Funciones](https://docs.umami.is/docs/tracker-functions) | Hobby USD 0, 1 sitio, 100 000 eventos al mes y 6 meses de retención. Pro USD 20 al mes, 1 millón de eventos incluidos, 2 años de retención y acceso por API. La agencia administraría la cuenta y Umami Cloud procesaría los datos bajo su DPA. [Precios](https://umami.is/pricing), [Privacidad](https://umami.is/privacy), [DPA](https://umami.is/dpa) | `next/script` con el snippet del sitio, identificador UUID y llamadas explícitas tras carga. La agencia habría controlado el dominio de medida, el acceso, la exportación y la cuota. [Instalación](https://docs.umami.is/docs/collect-data), [Funciones](https://docs.umami.is/docs/tracker-functions) |
| B · Google Analytics 4 (aceptada) | Consent Mode básico. GA4 guarda cookies propias con un identificador técnico de medición tras la aceptación. Incluye aviso global, revocación y retirada de cookies propias. | GA4 estándar sin coste de licencia. La agencia administra la propiedad alojada por Google y puede controlar sus exportaciones en BigQuery. BigQuery puede generar costes tras superar el tramo gratuito. Definir acceso y retención en la propiedad. [Google Analytics](https://marketingplatform.google.com/about/analytics/), [BigQuery Export](https://support.google.com/analytics/answer/9358801), [Retención](https://support.google.com/analytics/answer/7667196) | `next/script` para `gtag.js` con ID `G-…` y eventos explícitos. La agencia mantiene la propiedad y sus ajustes de consentimiento y colección. [Eventos](https://developers.google.com/analytics/devguides/collection/ga4/events) |

## Coste

- GA4 añade un script remoto y su tráfico de colección tras la aceptación. Usar las APIs de la plataforma y Next.js sin paquetes npm ni cambios de esquema. Medir el coste de red y los objetivos de R6 con datos sintéticos. Verificar en el navegador el proveedor bloqueado o apagado y los estados pendiente, rechazado, aceptado y revocado.
- Probar primero `Content-Security-Policy-Report-Only` en el entorno de destino. Limitar las adiciones a los orígenes HTTPS documentados por Google para GA4 sin funciones publicitarias que requiera la propiedad. Verificar `script-src-elem`, `img-src` y `connect-src` con las funciones opcionales apagadas. Mantener `frame-src` limitado a los proveedores de embed aceptados por el sanitizador en la web pública. Evitar ampliar permisos de CMS, habilitar `unsafe-*` por el script o introducir un nonce global que cambie el caché de la web. [CSP de Google](https://developers.google.com/tag-platform/security/guides/csp)
- Infraestructura custodia las variables por entorno y verifica la activación. Marketing mantiene el acceso a informes y controla la cuota y retención del plan. El responsable designado aprueba aviso y condiciones antes de la primera colección real.

## Cómo revertir

Cambiar `ANALYTICS_PROVIDER` a `off` y redesplegar el servicio web. Limpiar las cookies propias de GA4 si existen. Verificar cero tráfico al proveedor y retirar sus permisos CSP y su identificador del servicio cuando ya no se usen. Gestionar exportación o eliminación de datos desde la cuenta de la agencia según la retención aprobada. El aviso de redes por recurso permanece activo.

## Fuentes (consultadas el 2026-12-14)

- Umami Cloud, configuración y payload del tracker, precios y acuerdo de tratamiento enlazados en la opción A.
- Google Analytics, Consent Mode básico, cookies, privacidad, configuración, exportación y guía CSP enlazados en Decisión, la opción B y Coste.
- Next.js, carga diferida de scripts en App Router enlazada en Decisión.
