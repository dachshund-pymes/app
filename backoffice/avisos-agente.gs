/**
 * Netto · Avisos del agente (va en la planilla "Netto · Backoffice": Extensiones > Apps Script)
 *
 * Cada 5 minutos revisa la pestaña "Preguntas" de la planilla de cada cliente activo del backoffice
 * (columna "Planilla (link)" de la pestaña Clientes). Por cada cliente con preguntas nuevas que el chat
 * no supo responder, manda UN mail SOLO a los socios (Administradores activos de la pestaña Usuarios),
 * con quién la hizo (nombre, comercio y Gmail), cuándo la mandó (día y hora) y el link para responderla
 * desde «Mensajes» del backoffice. Anota "Avisado dd/mm/aaaa hh:mm" en la columna "Avisado" para no repetir.
 * Al cliente no le llega ningún mail: ve la respuesta en «Mensajes» de su app.
 *
 * Instalar (una sola vez): elegir la función "instalar" arriba y tocar Ejecutar. Google pide permiso
 * para leer las planillas y mandar mails desde la cuenta de quien lo instala.
 * Al instalar, las preguntas que ya estaban sin avisar se marcan sin mandar mail (los socios ya las ven
 * en el backoffice); desde ahí, cada pregunta nueva se avisa una sola vez.
 */
const BACKOFFICE_URL = "https://dachshund-pymes.github.io/app/backoffice/";
const ZONA = "America/Argentina/Buenos_Aires";

function instalar() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === "avisarPreguntas")
    .forEach(t => ScriptApp.deleteTrigger(t));
  recorrer_(true);                     // marca lo viejo sin mandar mails
  ScriptApp.newTrigger("avisarPreguntas").timeBased().everyMinutes(5).create();
}

function avisarPreguntas() { recorrer_(false); }

/* Prueba manual: manda a los socios el aviso de la pregunta pendiente más reciente, sin marcarla. */
function probarAviso() {
  const bo = SpreadsheetApp.getActiveSpreadsheet();
  const socios = socios_(bo);
  if (!socios.length) throw new Error("No hay socios (Administradores activos) en Usuarios.");
  const quienes = quienes_(bo);
  let mejor = null;
  clientes_(bo).forEach(c => {
    const d = leerPreguntas_(c);
    if (!d) return;
    d.nuevas.concat(d.viejas).forEach(r => {
      const it = item_(d, r, c, quienes);
      if (!mejor || it.ts > mejor.it.ts) mejor = { c: c, it: it };
    });
  });
  if (!mejor) throw new Error("No hay preguntas sin responder para probar.");
  enviar_(socios, mejor.c, [mejor.it], true);
}

function recorrer_(soloMarcar) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const bo = SpreadsheetApp.getActiveSpreadsheet();
    const socios = socios_(bo);
    if (!socios.length) return;
    const quienes = quienes_(bo);
    const marca = (soloMarcar ? "Sin mail (anterior al aviso) " : "Avisado ") + Utilities.formatDate(new Date(), ZONA, "dd/MM/yyyy HH:mm");
    clientes_(bo).forEach(c => {
      try {
        const d = leerPreguntas_(c);
        if (!d || !d.nuevas.length) return;
        if (!soloMarcar) enviar_(socios, c, d.nuevas.map(r => item_(d, r, c, quienes)), false);
        d.nuevas.forEach(r => d.hoja.getRange(r + 1, d.iA + 1).setValue(marca));
        SpreadsheetApp.flush();
      } catch (e) { console.error((c["ID"] || "") + ": " + e); }
    });
  } finally {
    lock.releaseLock();
  }
}

/* Solo los socios: Administradores con Estado Activo en la pestaña Usuarios. */
function socios_(bo) {
  return filas_(bo, "Usuarios")
    .filter(u => /administrador/i.test(u["Rol"]) && String(u["Estado"]).trim() === "Activo")
    .map(u => String(u["Gmail"]).trim().toLowerCase())
    .filter(g => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g))
    .filter((g, i, a) => a.indexOf(g) === i);
}

/* Quién es cada Gmail: accesos de la app (nombre y burbuja), dueño del cliente o socio del backoffice. */
function quienes_(bo) {
  const q = {};
  filas_(bo, "Usuarios").forEach(u => { const g = String(u["Gmail"] || "").trim().toLowerCase(); if (g) q[g] = { nombre: String(u["Nombre"] || "").trim(), socio: true }; });
  filas_(bo, "Clientes").forEach(c => String(c["Gmail"] || "").split(/[,;\s]+/).forEach(g => {
    g = g.trim().toLowerCase(); if (g.indexOf("@") > 0 && !q[g]) q[g] = { nombre: String(c["Dueño"] || "").trim(), rol: "Dueño" };
  }));
  filas_(bo, "Accesos app").forEach(a => { const g = String(a["Gmail"] || "").trim().toLowerCase(); if (g && (!q[g] || !q[g].socio)) q[g] = { nombre: String(a["Nombre"] || "").trim() || (q[g] && q[g].nombre) || "", rol: String(a["Rol"] || "").trim() }; });
  return q;
}

function clientes_(bo) {
  return filas_(bo, "Clientes").filter(c => {
    const e = String(c["Estado"] || "").trim();
    return (!e || e === "Activo") && /\/d\/[\w-]{20,}/.test(String(c["Planilla (link)"] || ""));
  });
}

function leerPreguntas_(c) {
  const m = String(c["Planilla (link)"] || "").match(/\/d\/([\w-]{20,})/);
  let hoja;
  try { hoja = SpreadsheetApp.openById(m[1]).getSheetByName("Preguntas"); } catch (e) { return null; }
  if (!hoja || hoja.getLastRow() < 2) return null;
  asegurarColumnas_(hoja);
  const v = hoja.getDataRange().getValues();
  const cab = v[0].map(x => String(x).trim());
  const col = n => cab.indexOf(n);
  const d = { hoja: hoja, v: v, iF: col("Fecha"), iG: col("Gmail"), iP: col("Pregunta"), iE: col("Estado"), iC: col("Comercio"), iA: col("Avisado"), iK: col("En respuesta a"), nuevas: [], viejas: [] };
  for (let r = 1; r < v.length; r++) {
    if (!String(v[r][d.iP] || "").trim()) continue;
    if (/respondida/i.test(v[r][d.iE])) continue;
    (String(v[r][d.iA] || "").trim() ? d.viejas : d.nuevas).push(r);
  }
  return d;
}

function item_(d, r, c, quienes) {
  const f = d.v[r];
  const gmail = String(f[d.iG] || "").trim();
  const q = quienes[gmail.toLowerCase()] || {};
  const comercio = (d.iC >= 0 && String(f[d.iC] || "").trim()) || String(c["Nombre"] || "").trim();
  const cuando = fecha_(f[d.iF]);
  return {
    preg: String(f[d.iP]).trim(),
    sobre: d.iK >= 0 ? String(f[d.iK] || "").trim() : "",
    gmail: gmail,
    nombre: q.nombre || "",
    rol: q.socio ? "socio de Netto" : (q.rol || ""),
    comercio: comercio,
    cuando: cuando.txt,
    ts: cuando.ts
  };
}

function enviar_(socios, c, items, prueba) {
  const nombre = String(c["Nombre"] || "Cliente").trim();
  const link = BACKOFFICE_URL + "?v=mensajes&c=" + encodeURIComponent(c["ID"] || "");
  const quien = i => (i.nombre ? i.nombre + (i.rol ? " (" + i.rol + ")" : "") + " · " : "") + (i.gmail || "sin Gmail");
  const n = items.length;
  const asunto = (prueba ? "[Prueba] " : "") + (n === 1 ? "Pregunta sin responder de " : n + " preguntas sin responder de ") + nombre;
  const texto = (prueba ? "Esto es una PRUEBA del aviso: la pregunta no se marcó como avisada.\n\n" : "") +
    "El chat de " + nombre + " no supo responder " + (n === 1 ? "esta pregunta" : "estas " + n + " preguntas") + ":\n\n" +
    items.map(i =>
      "- «" + i.preg + "»\n" +
      "  De: " + quien(i) + "\n" +
      "  Comercio: " + i.comercio + "\n" +
      "  Enviada: " + i.cuando +
      (i.sobre ? "\n  Responde sobre: «" + i.sobre + "»" : "")).join("\n\n") +
    "\n\nRespondela desde Mensajes del backoffice (le llega al cliente en Mensajes de su app):\n" + link +
    "\n\nCliente " + (c["ID"] || "") + " · " + nombre + ". Este aviso llega solo a los socios de Netto.";
  const e = esc_;
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2933;max-width:600px">' +
    (prueba ? '<p style="background:#fef3c7;padding:6px 10px;border-radius:6px">Esto es una <b>prueba</b> del aviso: la pregunta no se marcó como avisada.</p>' : "") +
    "<p>El chat de <b>" + e(nombre) + "</b> no supo responder " + (n === 1 ? "esta pregunta" : "estas " + n + " preguntas") + ":</p>" +
    items.map(i =>
      '<div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px 14px;margin:0 0 10px">' +
      '<div style="font-size:16px"><b>«' + e(i.preg) + '»</b></div>' +
      (i.sobre ? '<div style="color:#6b7280;font-style:italic;font-size:13px">Responde sobre: «' + e(i.sobre) + "»</div>" : "") +
      '<table style="font-size:14px;margin-top:6px;border-collapse:collapse">' +
      '<tr><td style="color:#6b7280;padding-right:10px">De</td><td>' + e(quien(i)) + "</td></tr>" +
      '<tr><td style="color:#6b7280;padding-right:10px">Comercio</td><td>' + e(i.comercio) + "</td></tr>" +
      '<tr><td style="color:#6b7280;padding-right:10px">Enviada</td><td>' + e(i.cuando) + "</td></tr></table></div>").join("") +
    '<p><a href="' + link + '" style="background:#6d28d9;color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;display:inline-block">Responder en el backoffice</a></p>' +
    '<p style="color:#6b7280;font-size:12px">Le llega al cliente en Mensajes de su app. Cliente ' + e(c["ID"] || "") + " · " + e(nombre) +
    ". Este aviso llega solo a los socios de Netto.</p></div>";
  MailApp.sendEmail({ to: socios.join(","), subject: asunto, body: texto, htmlBody: html, name: "Netto" });
}

/* "9/12/2026, 10:01:34 p. m." (como la guarda la app) o una fecha de la planilla -> "09/12/2026 a las 22:01" */
function fecha_(x) {
  let d = null;
  if (x instanceof Date) d = x;
  else {
    const m = String(x || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?)?/i);
    if (m) {
      let h = +(m[4] || 0);
      const pm = m[6] && /p/i.test(m[6]), am = m[6] && /a/i.test(m[6]);
      if (pm && h < 12) h += 12;
      if (am && h === 12) h = 0;
      const p2 = n => ("0" + n).slice(-2), dia = p2(m[1]) + "/" + p2(m[2]) + "/" + m[3];
      const ts = new Date(+m[3], +m[2] - 1, +m[1], h, +(m[5] || 0)).getTime();
      return { txt: m[4] ? dia + " a las " + p2(h) + ":" + m[5] : dia, ts: ts };   // tal cual la anotó la app (hora de Argentina)
    }
  }
  if (!d || isNaN(d)) return { txt: String(x || "sin fecha"), ts: 0 };
  return { txt: Utilities.formatDate(d, ZONA, "dd/MM/yyyy 'a las' HH:mm"), ts: d.getTime() };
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
  [["Comercio", 5], ["Avisado", 6]].forEach(([n, pos]) => {   // su lugar es E y F; si está ocupado, al final
    if (cab.indexOf(n) >= 0) return;
    const c = !cab[pos - 1] ? pos : cab.length + 1;
    while (cab.length < c - 1) cab.push("");
    if (h.getMaxColumns() < c) h.insertColumnsAfter(h.getMaxColumns(), c - h.getMaxColumns());
    h.getRange(1, c).setValue(n).setFontWeight("bold");
    cab[c - 1] = n;
  });
}

function esc_(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
}
