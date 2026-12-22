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
 * Mensajes del chat (pestaña "Preguntas" de la planilla de cada burbuja), todo desde el correo de Netto y una sola vez:
 *  - Pregunta que el chat no supo responder -> mail al socio que administra esa cuenta (columna "Referente" de Clientes;
 *    si no tiene, a todos los socios) con quién la hizo y cuándo. Marca la columna "Avisado".
 *  - El socio le respondió -> mail al cliente: "respondimos tu pregunta sobre «…»".
 *  - El socio se lo enseñó al agente -> mail al cliente: "tu agente ya sabe responder sobre «…»".
 *    Esos dos los pide el backoffice escribiendo "Pendiente: respuesta" o "Pendiente: agente" en la columna "Aviso al cliente";
 *    al mandarlo queda "Enviado dd/mm/aaaa hh:mm". Los mails al cliente aclaran que no se responden por mail: se sigue en Netto.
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

/* ---------- Mensajes del chat: avisos a los socios y a los clientes ---------- */
const BM = { ZONA: "America/Argentina/Buenos_Aires", COL_CLI: "Aviso al cliente", PROP_INICIO: "mensajes:inicio" };
const sinTilde_ = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
const esMail_ = g => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(g || "").trim());
const ahora_ = () => Utilities.formatDate(new Date(), BM.ZONA, "dd/MM/yyyy HH:mm");
const escH_ = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
function tabla_(ss, nombre) {
  const h = ss.getSheetByName(nombre);
  if (!h || h.getLastRow() < 1) return [];
  const v = h.getDataRange().getValues(), cab = v.shift().map(x => String(x).trim());
  return v.map(r => { const o = {}; cab.forEach((k, i) => { if (k) o[k] = r[i]; }); return o; });
}

function avisarMensajes_(bo) {
  const yo = sinTilde_(Session.getEffectiveUser().getEmail());
  const usuarios = tabla_(bo, "Usuarios");
  const socios = usuarios.filter(u => /administrador/i.test(u["Rol"]) && /^activ/i.test(String(u["Estado"] || "Activo").trim()))
    .map(u => ({ nombre: String(u["Nombre"] || "").trim(), gmail: String(u["Gmail"] || "").trim().toLowerCase() }))
    .filter(u => esMail_(u.gmail) && u.gmail !== yo);                          // el correo de Netto no se avisa a sí mismo
  const quien = {};                                                             // Gmail -> {nombre, rol}
  usuarios.forEach(u => { const g = String(u["Gmail"] || "").trim().toLowerCase(); if (g) quien[g] = { nombre: String(u["Nombre"] || "").trim(), rol: "socio de Netto" }; });
  const clientes = tabla_(bo, "Clientes");
  clientes.forEach(c => String(c["Gmail"] || "").split(/[,;\s]+/).forEach(g => { g = g.trim().toLowerCase(); if (esMail_(g) && !quien[g]) quien[g] = { nombre: String(c["Dueño"] || "").trim(), rol: "dueño" }; }));
  tabla_(bo, "Accesos app").forEach(a => { const g = String(a["Gmail"] || "").trim().toLowerCase(); if (esMail_(g) && !(quien[g] && quien[g].rol === "socio de Netto")) quien[g] = { nombre: String(a["Nombre"] || "").trim() || (quien[g] && quien[g].nombre) || "", rol: String(a["Rol"] || "").trim().toLowerCase() }; });

  const props = PropertiesService.getScriptProperties();
  const primeraVez = !props.getProperty(BM.PROP_INICIO);                       // la primera vez solo marca lo viejo, sin mandar mails

  clientes.forEach(c => {
    if (!String(c["ID"] || "").trim() || (String(c["Estado"] || "").trim() && !/^activ/i.test(String(c["Estado"]).trim()))) return;
    const m = String(c["Planilla (link)"] || "").match(/\/d\/([\w-]{20,})/);
    if (!m) return;
    try {
      let h;
      try { h = SpreadsheetApp.openById(m[1]).getSheetByName("Preguntas"); } catch (e) { return; }
      if (!h || h.getLastRow() < 2) return;
      const cab = columnasPreguntas_(h);
      const v = h.getRange(1, 1, h.getLastRow(), cab.length).getValues();
      const k = n => cab.indexOf(n);
      const iF = k("Fecha"), iG = k("Gmail"), iP = k("Pregunta"), iE = k("Estado"), iC = k("Comercio"), iA = k("Avisado"), iK = k("En respuesta a"), iL = k(BM.COL_CLI);
      const nombreCli = String(c["Nombre"] || "").trim() || "Cliente";
      const nuevas = [];
      for (let r = 1; r < v.length; r++) {
        const preg = String(v[r][iP] || "").trim();
        if (!preg) continue;
        // 1) Aviso al socio: pregunta sin responder que todavía no se avisó
        if (!/respondida/i.test(v[r][iE]) && !String(v[r][iA] || "").trim()) {
          if (primeraVez) h.getRange(r + 1, iA + 1).setValue("Sin mail (anterior al aviso)");
          else nuevas.push(r);
        }
        // 2) Aviso al cliente: el backoffice dejó "Pendiente: respuesta" o "Pendiente: agente"
        const pend = iL >= 0 ? String(v[r][iL] || "").trim() : "";
        if (/^pendiente/i.test(pend)) {
          const g = String(v[r][iG] || "").trim().toLowerCase();
          const para = esMail_(g) ? g : String(c["Gmail"] || "").split(/[,;\s]+/).map(x => x.trim()).filter(esMail_)[0];
          if (!para) { h.getRange(r + 1, iL + 1).setValue("Sin Gmail: no se avisó"); continue; }
          const agente = /agente/i.test(pend);
          mailCliente_(para, (quien[para] || {}).nombre || "", preg, agente);
          h.getRange(r + 1, iL + 1).setValue("Enviado " + (agente ? "(agente) " : "") + ahora_());
          SpreadsheetApp.flush();
        }
      }
      if (nuevas.length) {
        // Al socio que administra la cuenta (Referente); si no tiene o no se encuentra, a todos los socios
        const ref = sinTilde_(c["Referente"]);
        let para = ref ? socios.filter(s => sinTilde_(s.nombre) === ref || sinTilde_(s.nombre).split(/\s+/)[0] === ref.split(/\s+/)[0]) : [];
        if (!para.length) para = socios;
        if (para.length) {
          const items = nuevas.map(r => {
            const g = String(v[r][iG] || "").trim(), q = quien[g.toLowerCase()] || {};
            return {
              preg: String(v[r][iP]).trim(), sobre: iK >= 0 ? String(v[r][iK] || "").trim() : "",
              de: (q.nombre ? q.nombre + (q.rol ? " (" + q.rol + ")" : "") + " · " : "") + (g || "sin Gmail"),
              comercio: (iC >= 0 && String(v[r][iC] || "").trim()) || nombreCli, cuando: cuando_(v[r][iF])
            };
          });
          mailSocio_(para, c, nombreCli, items, !!ref && para.length !== socios.length);
          nuevas.forEach(r => h.getRange(r + 1, iA + 1).setValue("Avisado " + ahora_()));
          SpreadsheetApp.flush();
        }
      }
    } catch (err) { console.error("Mensajes " + c["ID"] + ": " + err); }
  });
  if (primeraVez) props.setProperty(BM.PROP_INICIO, new Date().toISOString());
}

/* Encabezados de Preguntas: E Comercio, F Avisado y "Aviso al cliente" (los crea si faltan, sin pisar nada). */
function columnasPreguntas_(h) {
  const cab = h.getRange(1, 1, 1, Math.max(1, h.getLastColumn())).getValues()[0].map(x => String(x).trim());
  [["Comercio", 5], ["Avisado", 6], [BM.COL_CLI, 12]].forEach(([n, pos]) => {
    if (cab.indexOf(n) >= 0) return;
    const c = !cab[pos - 1] ? pos : cab.length + 1;
    if (h.getMaxColumns() < c) h.insertColumnsAfter(h.getMaxColumns(), c - h.getMaxColumns());
    h.getRange(1, c).setValue(n).setFontWeight("bold");
    while (cab.length < c) cab.push("");
    cab[c - 1] = n;
  });
  return cab;
}

/* "9/12/2026, 10:01:34 p. m." (como la anota la app) -> "09/12/2026 a las 22:01" */
function cuando_(x) {
  if (x instanceof Date) return Utilities.formatDate(x, BM.ZONA, "dd/MM/yyyy 'a las' HH:mm");
  const m = String(x || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2}):(\d{2})(?::\d{2})?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?)?/i);
  if (!m) return String(x || "sin fecha");
  const p2 = n => ("0" + n).slice(-2);
  let hh = +(m[4] || 0);
  if (m[6] && /p/i.test(m[6]) && hh < 12) hh += 12;
  if (m[6] && /a/i.test(m[6]) && hh === 12) hh = 0;
  return p2(m[1]) + "/" + p2(m[2]) + "/" + m[3] + (m[4] ? " a las " + p2(hh) + ":" + m[5] : "");
}

function mailSocio_(para, c, nombreCli, items, esReferente) {
  const n = items.length;
  const link = BW.BACKOFFICE_URL + "?v=mensajes&c=" + encodeURIComponent(c["ID"] || "");
  const asunto = (n === 1 ? "Pregunta sin responder de " : n + " preguntas sin responder de ") + nombreCli;
  const pie = "Cliente " + (c["ID"] || "") + " · " + nombreCli + (esReferente ? ". Te llega porque administrás esta cuenta." : ". Te llega porque esta cuenta no tiene socio referente.");
  const texto = "Hola " + para.map(p => p.nombre).join(", ") + ":\n\n" +
    "El chat de " + nombreCli + " no supo responder " + (n === 1 ? "esta pregunta" : "estas " + n + " preguntas") + ":\n\n" +
    items.map(i => "- «" + i.preg + "»\n  De: " + i.de + "\n  Comercio: " + i.comercio + "\n  Enviada: " + i.cuando +
      (i.sobre ? "\n  Responde sobre: «" + i.sobre + "»" : "")).join("\n\n") +
    "\n\nRespondela desde Mensajes del backoffice (le llega al cliente en Mensajes de su app):\n" + link + "\n\n" + pie + "\n\nAviso automático de Netto.";
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2933;max-width:600px">' +
    "<p>Hola " + escH_(para.map(p => p.nombre).join(", ")) + ":</p>" +
    "<p>El chat de <b>" + escH_(nombreCli) + "</b> no supo responder " + (n === 1 ? "esta pregunta" : "estas " + n + " preguntas") + ":</p>" +
    items.map(i => '<div style="border:1px solid #e5e7eb;border-radius:10px;padding:10px 14px;margin:0 0 10px">' +
      '<div style="font-size:16px"><b>«' + escH_(i.preg) + "»</b></div>" +
      (i.sobre ? '<div style="color:#6b7280;font-style:italic;font-size:13px">Responde sobre: «' + escH_(i.sobre) + "»</div>" : "") +
      '<table style="font-size:14px;margin-top:6px;border-collapse:collapse">' +
      '<tr><td style="color:#6b7280;padding-right:10px">De</td><td>' + escH_(i.de) + "</td></tr>" +
      '<tr><td style="color:#6b7280;padding-right:10px">Comercio</td><td>' + escH_(i.comercio) + "</td></tr>" +
      '<tr><td style="color:#6b7280;padding-right:10px">Enviada</td><td>' + escH_(i.cuando) + "</td></tr></table></div>").join("") +
    '<p><a href="' + link + '" style="background:#6d28d9;color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;display:inline-block">Responder en el backoffice</a></p>' +
    '<p style="color:#6b7280;font-size:12px">' + escH_(pie) + " Aviso automático de Netto.</p></div>";
  GmailApp.sendEmail(para.map(p => p.gmail).join(","), asunto, texto, { name: "Netto", htmlBody: html });
}

function mailCliente_(para, nombre, preg, agente) {
  const corta = preg.length > 70 ? preg.slice(0, 67).trim() + "…" : preg;
  const asunto = agente ? "Tu agente de Netto ya sabe responder sobre «" + corta + "»" : "Respondimos tu pregunta sobre «" + corta + "»";
  const cuerpo = agente
    ? ["Le enseñamos a tu agente a responder tu pregunta sobre «" + preg + "».", "Desde ahora te contesta eso al instante en el chat de Netto. La respuesta también te quedó en Mensajes."]
    : ["Un socio de Netto respondió tu pregunta sobre «" + preg + "».", "Podés leer la respuesta en Mensajes, dentro de Netto."];
  const aviso = "Este mail es solo un aviso: no lo respondas, porque las respuestas por mail no se leen. Para ver la respuesta o seguir la conversación, entrá a Netto.";
  const texto = "Hola" + (nombre ? " " + nombre : "") + ":\n\n" + cuerpo.join("\n\n") + "\n\nEntrá a Netto > Mensajes:\n" + BW.APP_URL + "\n\n" + aviso + "\n\nNetto | Ordená tu pyme. Mejorá tu margen.";
  const html = '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2933;max-width:560px">' +
    "<p>Hola" + (nombre ? " " + escH_(nombre) : "") + ":</p>" + cuerpo.map(p => "<p>" + escH_(p) + "</p>").join("") +
    '<p><a href="' + BW.APP_URL + '" style="background:#6d28d9;color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;display:inline-block">Ver en Netto › Mensajes</a></p>' +
    '<p style="background:#f3f4f6;border-radius:8px;padding:8px 12px;color:#4b5563;font-size:13px">' + escH_(aviso) + "</p>" +
    "<p>Un saludo,<br><b>Netto</b> | Ordená tu pyme. Mejorá tu margen.</p></div>";
  GmailApp.sendEmail(para, asunto, texto, { name: "Netto", htmlBody: html });
}

function enviarBienvenidas() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return;
  try {
    const bo = SpreadsheetApp.openById(BW.BACKOFFICE_ID);
    try { avisarAltas_(bo); } catch (err) { console.error("Aviso de altas: " + err); }
    try { avisarMensajes_(bo); } catch (err) { console.error("Avisos de mensajes: " + err); }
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
