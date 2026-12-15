# ADR-012 · Script de analítica de la web pública

- Estado: **Propuesto**. Borrador pendiente del responsable de [007](../../specs/007-seo-analitica/spec.md#7-preguntas-abiertas).
- Fecha: 2026-12-14 · Revisar en la activación y cuando cambien el volumen, la retención, las condiciones del proveedor o las rutas de colección.

## Decisión

Recomendar **A · Umami Cloud sin cookies**, con un sitio propiedad de la agencia. Mantener `ANALYTICS_PROVIDER=off` hasta aprobar proveedor, aviso de privacidad, condiciones de tratamiento y evidencia de red de 007. Implementar el proveedor seleccionado mediante `next/script` con `afterInteractive` en la web pública. Pasar al cliente únicamente el identificador público validado que requiere el script. Usar el mismo contrato R4 en ambas opciones. [Script de Next.js 16](https://nextjs.org/docs/app/api-reference/components/script)

## Motivo

| Opción | Privacidad y RNF-15 | Coste y control de datos | Next.js 16 y mantenimiento |
|---|---|---|---|
| A · Umami Cloud | El tracker web funciona sin cookies. Desactivar la inicialización automática y enviar vistas y eventos por payload explícito, sin referente ni parámetros. Desactivar captura de errores, replay e identificadores personalizados. El proveedor recibe datos técnicos de la conexión al servir el script y la colección. El aviso contextual de redes se mantiene. [FAQ](https://docs.umami.is/docs/faq), [Configuración](https://docs.umami.is/docs/tracker-configuration), [Funciones](https://docs.umami.is/docs/tracker-functions) | Hobby USD 0, 1 sitio, 100 000 eventos al mes y 6 meses de retención. Pro USD 20 al mes, 1 millón de eventos incluidos, 2 años de retención y acceso por API. La agencia administra la cuenta y los datos se procesan por su cuenta en Umami Cloud bajo su DPA. Confirmar en la cuenta el alcance de exportación del plan antes de activar. [Precios](https://umami.is/pricing), [Privacidad](https://umami.is/privacy), [DPA](https://umami.is/dpa) | `next/script` con el snippet del sitio, identificador UUID y llamadas explícitas tras carga. Limitar el dominio de medida al aprobado y verificar el payload y los orígenes de la versión servida. La agencia controla acceso, exportación y cuota. [Instalación](https://docs.umami.is/docs/collect-data), [Funciones](https://docs.umami.is/docs/tracker-functions) |
| B · Google Analytics 4 | Consent Mode básico. Montar la etiqueta solo con aceptación de analítica. GA4 guarda cookies propias con un identificador técnico de medición cuando se permite ese almacenamiento. Desactivar medición mejorada y vistas automáticas, publicidad y Google signals. Omitir `user_id` y referentes y usar ubicación canónica explícita. Incluye aviso global, revocación y retirada de cookies propias. [Consent Mode](https://developers.google.com/tag-platform/security/concepts/consent-mode), [Cookies GA4](https://support.google.com/analytics/answer/11397207), [Configuración GA4](https://developers.google.com/analytics/devguides/collection/ga4/reference/config) | GA4 estándar sin coste de licencia. La agencia administra la propiedad alojada por Google y puede controlar sus propias exportaciones en BigQuery. BigQuery puede generar costes tras superar el tramo gratuito. Definir acceso y retención en la propiedad. [Google Analytics](https://marketingplatform.google.com/about/analytics/), [BigQuery Export](https://support.google.com/analytics/answer/9358801), [Retención](https://support.google.com/analytics/answer/7667196) | `next/script` para `gtag.js` con ID `G-…` y eventos explícitos. Inicializar permisos de publicidad denegados. Ante revocación, bloquear el envío antes de limpiar cookies y verificar también la siguiente navegación. La agencia mantiene la propiedad y sus ajustes de consentimiento y colección. [Eventos](https://developers.google.com/analytics/devguides/collection/ga4/events), [Consentimiento](https://developers.google.com/tag-platform/security/guides/consent) |

Se propone A para medir los eventos de 007 con una integración acotada, sin cookies de analítica. B queda disponible para una propiedad GA4 de la agencia si se valida el tratamiento del identificador técnico, la configuración de colección y el consentimiento de R5. La aplicación excluye datos personales y datos de contacto de los payloads en ambas opciones.

## Coste

- Cada opción añade un script remoto y su tráfico de colección. Usar las APIs de la plataforma y Next.js sin paquetes npm ni cambios de esquema. Medir el coste de red y los objetivos de R6 con datos sintéticos. Verificar en el navegador las solicitudes con proveedor bloqueado, apagado y, para B, pendiente, aceptado y revocado.
- Revisar la CSP efectiva en el entorno de destino. Para A, autorizar en `script-src` y `connect-src` solo los orígenes HTTPS del snippet y su colector constatados en la cuenta. Para B, empezar con el origen de `gtag.js` y los hosts de recolección GA4 indicados en su guía, y comprobar qué orígenes requiere la propiedad con las funciones opcionales apagadas. Mantener `frame-src` limitado a los proveedores de embed ya aceptados por el sanitizador y solo en la web pública. Comprobar la política en modo de informe antes de hacer obligatorio cualquier cambio de CSP. Evitar ampliar permisos de CMS, habilitar `unsafe-*` por el script o introducir un nonce global que cambie el caché de la web. [Configuración del tracker Umami](https://docs.umami.is/docs/tracker-configuration), [CSP de Google](https://developers.google.com/tag-platform/security/guides/csp)
- Infraestructura custodia las variables por entorno y verifica la activación. Marketing mantiene el acceso a informes y controla la cuota y retención del plan. El responsable designado aprueba aviso y condiciones antes de la primera colección real.

## Cómo revertir

Cambiar `ANALYTICS_PROVIDER` a `off` y redesplegar el servicio web. Verificar cero tráfico al proveedor y retirar sus permisos CSP y su identificador del servicio cuando ya no se usen. Limpiar las cookies propias de analítica si se activó B. Gestionar exportación o eliminación de datos desde la cuenta de la agencia según la retención aprobada. El aviso de redes por recurso permanece activo.

## Fuentes (consultadas el 2026-12-14)

- Umami Cloud, configuración y payload del tracker, precios y acuerdo de tratamiento enlazados en la opción A.
- Google Analytics, Consent Mode básico, cookies, configuración, exportación y guía CSP enlazados en la opción B y en Coste.
- Next.js, carga diferida de scripts en App Router enlazada en Decisión.
