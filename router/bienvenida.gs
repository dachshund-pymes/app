/**
 * Netto · Bienvenida
 * Va en un proyecto de Apps Script DE LA CUENTA nettopymes@gmail.com, para que el mail salga desde el correo de Netto.
 * Cada 10 minutos revisa la pestaña Clientes del backoffice y manda la bienvenida a cada burbuja que ya está lista
 * (Estado Activo, con Gmail, planilla y módulos) y que todavía no la recibió. Anota "Enviada dd/mm/aaaa hh:mm"
 * en la columna "Bienvenida" (la crea si falta), así nunca manda dos veces.
 * Para no mandarle la bienvenida a un cliente, escribí cualquier cosa en su celda de "Bienvenida" (por ejemplo "No enviar").
 * Instalación: pegar este código, Ejecutar > instalar (una sola vez) y aceptar los permisos con la cuenta nettopymes.
 */
const BW = {
  BACKOFFICE_ID: "1pNpI4g6FiWEAJNC7QF_Q4jo3Sft-TUUOwqeWcRkbMJo",
  APP_URL: "https://dachshund-pymes.github.io/app/",
  COL: "Bienvenida"
};

function enviarBienvenidas() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const h = SpreadsheetApp.openById(BW.BACKOFFICE_ID).getSheetByName("Clientes");
    const v = h.getDataRange().getValues();
    const cab = v[0].map(x => String(x).trim());
    let iB = cab.indexOf(BW.COL);
    if (iB < 0) { iB = cab.length; h.getRange(1, iB + 1).setValue(BW.COL).setFontWeight("bold"); }
    const c = k => cab.indexOf(k);
    for (let i = 1; i < v.length; i++) {
      const r = v[i];
      if (String(r[iB] || "").trim()) continue;                                   // ya enviada o marcada para no enviar
      if (!String(r[c("ID")] || "").trim()) continue;
      const est = String(r[c("Estado")] || "").trim();
      if (est && !/^activ/i.test(est)) continue;
      const gmails = String(r[c("Gmail")] || "").split(/[,;\s]+/).map(x => x.trim()).filter(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x));
      if (!gmails.length) continue;
      if (!/\/d\/[\w-]{20,}|^[\w-]{30,}$/.test(String(r[c("Planilla (link)")] || "").trim())) continue; // falta la planilla
      if (!String(r[c("Módulos")] || "").trim()) continue;                         // faltan los módulos
      const m = mensaje_(String(r[c("Dueño")] || "").trim().split(/\s+/)[0], String(r[c("Nombre")] || "").trim());
      GmailApp.sendEmail(gmails.join(","), m.asunto, m.texto, { name: "Netto", htmlBody: m.html });
      h.getRange(i + 1, iB + 1).setValue("Enviada " + Utilities.formatDate(new Date(), "America/Argentina/Buenos_Aires", "dd/MM/yyyy HH:mm"));
      SpreadsheetApp.flush();
    }
  } finally {
    lock.releaseLock();
  }
}

/* Texto aprobado por los socios (21/12/2026). */
function mensaje_(nombre, empresa) {
  nombre = nombre || ""; empresa = empresa || "tu pyme";
  const asunto = nombre ? nombre + ", te damos la bienvenida a Netto" : "Te damos la bienvenida a Netto";
  const pasos = ["Revisar que los datos de tu empresa estén bien.", "Cargar tus ventas y gastos de esta semana.", "Hacernos tu primera consulta."];
  const texto =
    "Hola" + (nombre ? " " + nombre : "") + ":\n\n" +
    "¡Gracias por sumar a " + empresa + " a Netto! Ya dimos de alta tu cuenta.\n\n" +
    "Desde hoy te acompañamos a ordenar los números de tu pyme, separar lo personal de lo del negocio y encontrar dónde mejorar tu margen.\n\n" +
    "Entrá a tu perfil desde acá:\n" + BW.APP_URL + "\n\n" +
    "Para empezar, te recomendamos:\n\n" + pasos.map(p => "- " + p).join("\n") + "\n\n" +
    "Si algo no te queda claro, respondé este mail y te ayudamos.\n\n" +
    "Un saludo,\nNetto | Ordená tu pyme. Mejorá tu margen.";
  const e = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const html =
    '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2933;max-width:560px">' +
    "<p>Hola" + (nombre ? " " + e(nombre) : "") + ":</p>" +
    "<p>¡Gracias por sumar a <b>" + e(empresa) + "</b> a Netto! Ya dimos de alta tu cuenta.</p>" +
    "<p>Desde hoy te acompañamos a ordenar los números de tu pyme, separar lo personal de lo del negocio y encontrar dónde mejorar tu margen.</p>" +
    '<p>Entrá a tu perfil desde acá:<br><a href="' + BW.APP_URL + '">' + BW.APP_URL + "</a></p>" +
    "<p>Para empezar, te recomendamos:</p><ul>" + pasos.map(p => "<li>" + e(p) + "</li>").join("") + "</ul>" +
    "<p>Si algo no te queda claro, respondé este mail y te ayudamos.</p>" +
    "<p>Un saludo,<br><b>Netto</b> | Ordená tu pyme. Mejorá tu margen.</p></div>";
  return { asunto: asunto, texto: texto, html: html };
}

function instalar() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "enviarBienvenidas").forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("enviarBienvenidas").timeBased().everyMinutes(10).create();
  enviarBienvenidas();
}
