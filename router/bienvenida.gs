/**
 * Netto · Bienvenida
 * Va en un proyecto de Apps Script DE LA CUENTA nettopymes@gmail.com, para que el mail salga desde el correo de Netto.
 * Al instante (lo llama el Router) y además cada 5 minutos revisa la pestaña Clientes del backoffice y manda la bienvenida a cada burbuja que ya está lista
 * (Estado Activo, con Gmail, planilla y módulos) y que todavía no la recibió. Anota "Enviada dd/mm/aaaa hh:mm"
 * en la columna "Bienvenida" (la crea si falta), así nunca manda dos veces.
 * Para no mandarle la bienvenida a un cliente, escribí cualquier cosa en su celda de "Bienvenida" (por ejemplo "No enviar").
* Nunca manda dos veces la bienvenida al mismo Gmail, aunque alguien borre la marca de la columna "Bienvenida"
* (lo recuerda en las propiedades del script; en la celda queda "Ya enviada antes: no se repite").
 * También avisa a los socios de cada alta nueva de "Altas pendientes" (columna "Avisado"), desde el correo de Netto.
 * Instalación: pegar este código, Ejecutar > instalar (una sola vez) y aceptar los permisos con la cuenta nettopymes.
 */
const BW = {
  BACKOFFICE_ID: "1pNpI4g6FiWEAJNC7QF_Q4jo3Sft-TUUOwqeWcRkbMJo",
  APP_URL: "https://dachshund-pymes.github.io/app/",
  COL: "Bienvenida",
  COL_AVISO: "Avisado",
  BACKOFFICE_URL: "https://dachshund-pymes.github.io/app/backoffice/"
};

/* Avisa a los socios (Administradores activos de Usuarios) cada alta pendiente que todavía no avisó. */
function avisarAltas_(bo) {
  const h = bo.getSheetByName("Altas pendientes");
  if (!h || h.getLastRow() < 2) return;
  const v = h.getDataRange().getValues();
  const cab = v[0].map(x => String(x).trim());
  let iA = cab.indexOf(BW.COL_AVISO);
  if (iA < 0) {
    iA = cab.length;
    if (iA + 1 > h.getMaxColumns()) h.insertColumnsAfter(h.getMaxColumns(), iA + 1 - h.getMaxColumns());
    h.getRange(1, iA + 1).setValue(BW.COL_AVISO).setFontWeight("bold");
  }
  const c = k => cab.indexOf(k), val = (r, k) => c(k) < 0 ? "" : String(r[c(k)] == null ? "" : r[c(k)]).replace(/^'/, "").trim();
  const u = bo.getSheetByName("Usuarios").getDataRange().getValues();
  const uc = u[0].map(x => String(x).trim());
  const para = u.slice(1).filter(r => /administrador/i.test(r[uc.indexOf("Rol")]) && (!String(r[uc.indexOf("Estado")]).trim() || /^activ/i.test(String(r[uc.indexOf("Estado")]))))
    .map(r => String(r[uc.indexOf("Gmail")]).trim()).filter(Boolean).join(",");
  if (!para) return;
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (String(r[iA] || "").trim() || !val(r, "Gmail")) continue; // avisa toda alta nueva, aunque ya la hayan aprobado
    const com = val(r, "Comercio") || val(r, "Gmail");
    GmailApp.sendEmail(para, "Nueva pyme en Netto: " + com,
      "Una pyme completó el registro en Netto y espera el alta:\n\n" +
      "Comercio: " + (val(r, "Comercio") || "-") + "\nContacto: " + (val(r, "Nombre") || "-") +
      "\nGmail: " + val(r, "Gmail") + "\nTeléfono: " + (val(r, "Teléfono") || "-") + "\nRubro: " + (val(r, "Rubro") || "-") +
      "\nA qué se dedica: " + (val(r, "A qué se dedica") || "-") + "\nQué quiere resolver: " + (val(r, "Qué quiere resolver") || "-") +
      "\nSu problema, con sus palabras: " + (val(r, "Su problema") || "-") +
      "\n\nPara darla de alta: backoffice > Altas pendientes > Aprobar. Se crea su burbuja con planilla y módulos," +
      " y Netto le manda el mail de bienvenida.\n" + BW.BACKOFFICE_URL + "\n\nAviso automático de Netto.",
      { name: "Netto" });
    h.getRange(i + 1, iA + 1).setValue("Avisado " + Utilities.formatDate(new Date(), "America/Argentina/Buenos_Aires", "dd/MM/yyyy HH:mm"));
    SpreadsheetApp.flush();
  }
}

function enviarBienvenidas() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const bo = SpreadsheetApp.openById(BW.BACKOFFICE_ID);
    try { avisarAltas_(bo); } catch (err) { console.error("Aviso de altas: " + err); }
    const h = bo.getSheetByName("Clientes");
    const v = h.getDataRange().getValues();
    const cab = v[0].map(x => String(x).trim());
    let iB = cab.indexOf(BW.COL);
    if (iB < 0) { iB = cab.length; h.getRange(1, iB + 1).setValue(BW.COL).setFontWeight("bold"); }
    const c = k => cab.indexOf(k);
const yaP = PropertiesService.getScriptProperties(), clave = g => "bienvenida:" + String(g).trim().toLowerCase();
// Los que ya figuran como enviados quedan registrados, así no se repiten si alguien borra la marca
v.slice(1).forEach(r => {
  if (!/^enviada/i.test(String(r[iB] || "").trim())) return;
  String(r[c("Gmail")] || "").split(/[,;\s]+/).filter(x => x.indexOf("@") > 0).forEach(g => { if (!yaP.getProperty(clave(g))) yaP.setProperty(clave(g), "anterior"); });
});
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
      const nuevos = gmails.filter(g => !yaP.getProperty(clave(g)));
if (!nuevos.length) { h.getRange(i + 1, iB + 1).setValue("Ya enviada antes: no se repite"); SpreadsheetApp.flush(); continue; }
GmailApp.sendEmail(nuevos.join(","), m.asunto, m.texto, { name: "Netto", htmlBody: m.html });
nuevos.forEach(g => yaP.setProperty(clave(g), new Date().toISOString()));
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

/* Publicado como Aplicación web (Ejecutar como: nettopymes · Acceso: cualquier usuario).
   El Router lo llama apenas alguien se registra o se aprueba un alta, para que los mails salgan al instante.
   No recibe datos: solo revisa las planillas y manda lo pendiente, así que llamarlo de más no duplica nada. */
function doPost() { return correr_(); }
function doGet() { return correr_(); }
function correr_() {
  let ok = true;
  try { enviarBienvenidas(); } catch (err) { ok = false; console.error(err); }
  return ContentService.createTextOutput(JSON.stringify({ ok: ok, servicio: "netto-bienvenida" })).setMimeType(ContentService.MimeType.JSON);
}

function instalar() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "enviarBienvenidas").forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("enviarBienvenidas").timeBased().everyMinutes(5).create();
  enviarBienvenidas();
}
