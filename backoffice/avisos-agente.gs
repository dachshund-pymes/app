/**
 * Netto · Avisos del agente — RETIRADO (22/12/2026)
 *
 * Los avisos de preguntas sin responder ahora salen desde el correo de Netto (nettopymes@gmail.com),
 * en el script "Netto · Bienvenida" (router/bienvenida.gs del repositorio): al socio que administra
 * cada cuenta, una sola vez, y además los avisos al cliente cuando se le responde o se le enseña al agente.
 *
 * Este proyecto ya no manda mails. Si alguna vez se instaló, ejecutar "desinstalar" una vez para borrar su activador.
 */
function desinstalar() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
}
