/**
 * Netto · Avisos del agente (va en la planilla "Netto · Backoffice": Extensiones > Apps Script)
 *
 * Cada 5 minutos revisa la pestaña "Preguntas" de la planilla de cada cliente del backoffice
 * (columna "Planilla (link)" de la pestaña Clientes). Por cada cliente con preguntas nuevas que
 * su agente no supo responder, manda UN mail a todos los administradores activos (pestaña Usuarios)
 * con el ASUNTO = nombre del comercio, y anota la fecha en la columna "Avisado" para no repetir.
 * Los socios entran al backoffice con el link del mail, responden y el agente aprende.
 *
 * Instalar (una sola vez): elegir la función "instalar" arriba y tocar Ejecutar. Google pide permiso
 * para leer las planillas y mandar mails desde la cuenta de quien lo instala.
 */
const BACKOFFICE_URL = "https://dachshund-pymes.github.io/app/backoffice/";

function instalar() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === "avisarPreguntas")
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("avisarPreguntas").timeBased().everyMinutes(5).create();
  avisarPreguntas();
}

function avisarPreguntas() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const bo = SpreadsheetApp.getActiveSpreadsheet();
    const admins = filas_(bo, "Usuarios")
      .filter(u => /administrador/i.test(u["Rol"]) && String(u["Estado"]).trim() === "Activo")
      .map(u => String(u["Gmail"]).trim())
      .filter(Boolean);
    if (!admins.length) return;

    filas_(bo, "Clientes").forEach(c => {
      if (String(c["Estado"]).trim() && String(c["Estado"]).trim() !== "Activo") return;
      const m = String(c["Planilla (link)"] || "").match(/\/d\/([\w-]{20,})/);
      if (!m) return;
      let hoja;
      try { hoja = SpreadsheetApp.openById(m[1]).getSheetByName("Preguntas"); } catch (e) { return; }
      if (!hoja) return;
      asegurarColumnas_(hoja);

      const v = hoja.getDataRange().getValues();
      const cab = v[0].map(x => String(x).trim());
      const col = n => cab.indexOf(n);
      const iF = col("Fecha"), iG = col("Gmail"), iP = col("Pregunta"), iE = col("Estado"), iC = col("Comercio"), iA = col("Avisado");
      const nuevas = [];
      for (let r = 1; r < v.length; r++) {
        if (!String(v[r][iP]).trim()) continue;
        if (/respondida/i.test(v[r][iE])) continue;
        if (String(v[r][iA]).trim()) continue;
        nuevas.push(r);
      }
      if (!nuevas.length) return;

      const nombre = String(c["Nombre"] || (iC >= 0 && v[nuevas[0]][iC]) || "Cliente").trim();
      const comercioApp = iC >= 0 ? String(v[nuevas[0]][iC] || "").trim() : "";
      const link = BACKOFFICE_URL + "?c=" + encodeURIComponent(c["ID"] || "");
      const items = nuevas.map(r => ({ fecha: fmt_(v[r][iF]), gmail: String(v[r][iG] || ""), preg: String(v[r][iP]) }));

      const texto = "El agente de " + nombre + " no supo responder " +
        (items.length === 1 ? "esta pregunta" : "estas " + items.length + " preguntas") + ":\n\n" +
        items.map(i => "- " + i.preg + "\n  (" + i.fecha + " · " + i.gmail + ")").join("\n") +
        "\n\nEntrá al backoffice, abrí la pestaña del agente y cargá la respuesta para que aprenda:\n" + link +
        "\n\nCliente: " + (c["ID"] || "") + " · " + nombre + (comercioApp && comercioApp !== nombre ? " (en la app: " + comercioApp + ")" : "") +
        "\n\nAviso automático de Netto.";
      const html = "<p>El agente de <b>" + esc_(nombre) + "</b> no supo responder " +
        (items.length === 1 ? "esta pregunta" : "estas " + items.length + " preguntas") + ":</p><ul>" +
        items.map(i => "<li><b>" + esc_(i.preg) + "</b><br><small>" + esc_(i.fecha) + " · " + esc_(i.gmail) + "</small></li>").join("") +
        "</ul><p><a href=\"" + link + "\">Abrir " + esc_(nombre) + " en el backoffice</a> y cargar la respuesta para que el agente aprenda.</p>" +
        "<p style=\"color:#777;font-size:12px\">Cliente " + esc_(c["ID"] || "") +
        (comercioApp && comercioApp !== nombre ? " · en la app: " + esc_(comercioApp) : "") + " · Aviso automático de Netto.</p>";

      MailApp.sendEmail({ to: admins.join(","), subject: nombre, body: texto, htmlBody: html, name: "Netto" });
      const ahora = new Date();
      nuevas.forEach(r => hoja.getRange(r + 1, iA + 1).setValue(ahora));
    });
  } finally {
    lock.releaseLock();
  }
}

function filas_(ss, nombre) {
  const sh = ss.getSheetByName(nombre);
  if (!sh) return [];
  const v = sh.getDataRange().getValues();
  const cab = (v.shift() || []).map(x => String(x).trim());
  return v.map(r => Object.fromEntries(cab.map((k, i) => [k, r[i]])));
}

function asegurarColumnas_(h) {
  const cab = h.getRange(1, 1, 1, Math.max(1, h.getLastColumn())).getValues()[0].map(x => String(x).trim());
  ["Comercio", "Avisado"].forEach(n => {
    if (cab.indexOf(n) >= 0) return;
    const c = h.getLastColumn() + 1;
    if (h.getMaxColumns() < c) h.insertColumnsAfter(h.getMaxColumns(), c - h.getMaxColumns());
    h.getRange(1, c).setValue(n).setFontWeight("bold");
    cab.push(n);
  });
}

function fmt_(d) {
  return d instanceof Date ? Utilities.formatDate(d, "America/Argentina/Buenos_Aires", "dd/MM/yyyy HH:mm") : String(d || "");
}

function esc_(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
}
