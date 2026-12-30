# Spec 007 · UX

Estado: **aprobada** por el responsable (2026-12-14; preguntas 1–5 resueltas en D8).

| ID | Criterio de UX |
|---|---|
| UX1 | Web pública a 360, 768, 1280 y 1440 px. Reutilizar tipografía, tokens `--color-mt-*`, botones y diálogos de la web de 017. Mantener visibles la navegación y las acciones fijas de la ficha sin desborde horizontal, incluso con el aviso abierto. |
| UX2 | Los enlaces de programa mantienen el título visible y apuntan a la ficha vigente. Compartir usa el enlace vigente y conserva sus acciones. Una ficha retirada muestra el estado existente y la acción para volver al catálogo. |
| UX3 | Con GA4 habilitado y sin elección vigente, mostrar en toda la web pública un aviso no modal que permite seguir navegando. Explicar la finalidad de las cookies de analítica. «Aceptar» y «Rechazar» se ven juntos, con igual peso visual y táctil. Mostrar «Configurar» y «Privacidad» en el aviso. El aviso no roba el foco al abrirse. |
| UX4 | «Configurar» abre las preferencias con un control para «Analítica» (D10). Indicar qué mide y mostrar la elección guardada, desactivada si aún no hay decisión. Ofrecer «Guardar preferencias» y «Rechazar todo». Cerrar o pulsar Escape conserva la decisión vigente. Al guardar, anunciar «Preferencias guardadas» y devolver el foco al control que abrió el diálogo o al enlace de preferencias del pie si el aviso ya se cerró. |
| UX5 | Con GA4 habilitado, mantener el enlace «Preferencias de cookies» en el pie para cambiar o retirar permisos en cualquier momento. «Privacidad» lleva a `/privacidad` cuando se publica el texto aprobado. Con GA4 apagado, ocultar el aviso y el enlace de preferencias (D10). |
| UX6 | En cada embed social, mostrar la red, su enlace y el ▶ para reproducir, sin aviso de cookies (D10). Usar miniatura local o de R2 público si hay una aprobada, con respaldo textual. Pulsar carga solo esa pieza y conserva el enlace externo si falla. |
| UX7 | Controles alcanzables por teclado con orden de foco lógico, contraste AA, foco visible y objetivos táctiles de al menos 44 px. Nombrar el diálogo y los iframes, mantener el foco dentro del diálogo mientras esté abierto y anunciar cambios de preferencias. Verificar que el contenido y los controles de un embed cargado se pueden recorrer y abandonar con teclado. |
| UX8 | La portada y la ficha tienen vistas previas sociales con el título identificable, su descripción y una imagen legible al recorte horizontal. Una ficha sin imagen conserva una tarjeta completa con la imagen institucional. |
