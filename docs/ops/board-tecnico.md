# Board Técnico Megatravel

El Board delega en el bot **Board** de Orca el cierre de gates técnicos de olas que ya autorizó. Claude conserva la coordinación del Run y el despacho de tareas.

## Solicitud de cierre

Claude consulta al bot por el correo de Orca con una pregunta que identifica el Run, la ola, el gate técnico, la tarea bloqueada y el registro de aprobación humana de esa ola. Incluye el contrato del gate, la lista de revisiones requeridas y las referencias a los informes en Orca. Envía la consulta al terminar las revisiones, sin programar comprobaciones periódicas.

El bot lee los registros del Run antes de emitir el veredicto. Debe comprobar lo siguiente.

1. La ola tiene aprobación humana registrada y está habilitada. Una pausa explícita, una autorización vencida o la falta de registro impiden el cierre.
2. El gate está pendiente, pertenece al mismo Run y solo habilita una tarea técnica dentro del alcance aprobado. El cierre de un gate resuelto se informa con su resolución existente.
3. Cada revisión requerida viene del revisor independiente que indica el contrato. Su veredicto final se refiere al SHA que se integrará, consta en el informe de Orca y es favorable. Si hay rondas, cuenta la última revisión de ese SHA. El estado de una tarea o despacho por sí solo no prueba un veredicto.
4. Se cumplen las comprobaciones del contrato. En un gate de integración, todos los informes deben confirmar que no hay P0/P1 pendientes y las notas restantes se tratan como exige el contrato.

## Decisión y continuación

- Si todo se cumple, el bot responde **Cerrar**, con Run, ola, gate, autorización, informe y SHA por entrega, veredictos y notas. Puede resolver el gate con `gate-resolve` solo si Orca autoriza a su sesión. Si Orca reserva el cierre al coordinador, Claude registra el veredicto en el gate con la misma evidencia.
- Si falta una comprobación, el bot responde **Pendiente** y señala la evidencia que falta o la decisión que debe tomar el Board. La tarea conserva su bloqueo y Claude puede seguir con las tareas independientes de la ola habilitada.
- Claude confirma en Orca que el gate quedó resuelto y vuelve a comprobar qué tareas están listas. Continúa dentro de la misma ola según el contrato y deja la decisión y las referencias en el Run.
- El Board conserva el arranque de olas, los cambios de alcance, la aprobación de specs y ADR, y la autorización de publicación y despliegue. El bot actúa por solicitud de Claude y se limita a las decisiones técnicas descritas en esta guía.
