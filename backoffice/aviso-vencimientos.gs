/**
 * Netto · Aviso diario de vencimientos de todas las burbujas
 * (va en la planilla "Netto · Backoffice": Extensiones > Apps Script, como archivo nuevo
 *  al lado de avisos-agente.gs; los nombres no se pisan).
 *
 * Una vez por día revisa la pestaña "Vencimientos" de la planilla de cada cliente activo del
 * backoffice (columna "Planilla (link)" de la pestaña Clientes) y manda UN solo mail a los
 * administradores activos (pestaña Usuarios) con lo que vence en los próximos días y lo que ya
 * venció sin pagar, agrupado por cliente. Si el cliente tiene "Teléfono" cargado, cada vencimiento
 * trae un link de WhatsApp con el mensaje listo para mandarle al dueño. Si no hay nada, no manda mail.
 *
 * Reemplaza a la propuesta de Agustín del 30/11 (aviso de la imprenta sola) y sirve para las 200
 * burbujas: los destinatarios salen de la pestaña Usuarios, así que no hace falta el Gmail de la
 * empresa ni escribir mails en el código.
 *
 * Instalar (una sola vez, con la cuenta que va a mandar los mails):
 *   1. Elegir "vistaPreviaVencimientos" y tocar Ejecutar: Google pide permiso para leer las
 *      planillas y mandar mails. El registro de ejecución muestra lo que saldría, sin mandar nada.
 *   2. Elegir "probarAvisoVencimientos" y Ejecutar: manda el mail de prueba solo a quien lo ejecuta.
 *   3. Elegir "instalarAvisoVencimientos" y Ejecutar: queda el aviso todos los días a las 8.
 * Para frenarlo: "desinstalarAvisoVencimientos".
 */
const VENC_CONFIG = {
  DIAS: 3,                      // avisa lo que vence dentro de estos días y lo ya vencido
  HORA: 8,                      // hora del aviso diario (0 a 23)
  ZONA: "America/Argentina/Buenos_Aires",
  BACKOFFICE_URL: "https://dachshund-pymes.github.io/app/backoffice/",
  HOJA: "Vencimientos",
  REMITENTE: "Netto · Vencimientos",
  // Las filas de prueba (ID o Concepto que empiezan con PRUEBA) no salen en el aviso diario, sí en la prueba.
  IGNORAR_PRUEBAS: true,
};
const VENC_MS_DIA = 24 * 60 * 60 * 1000;

/** Lo que corre todos los días con el disparador. */
function avisarVencimientos() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const bo = SpreadsheetApp.getActiveSpreadsheet();
    const admins = vencAdmins_(bo);
    if (!admins.length) return;
    const r = vencJuntar_(bo, false);
    if (r.total || r.errores.length) vencMandar_(r, admins, false);
  } finally {
    lock.releaseLock();
  }
}

/** Muestra en el registro lo que saldría hoy, sin mandar ningún mail. */
function vistaPreviaVencimientos() {
  const bo = SpreadsheetApp.getActiveSpreadsheet();
  const r = vencJuntar_(bo, false);
  Logger.log("Irían a: " + (vencAdmins_(bo).join(", ") || "(nadie: no hay administradores activos en Usuarios)"));
  Logger.log(r.total ? vencTexto_(r) : "Hoy no vence nada en los próximos " + VENC_CONFIG.DIAS + " días.");
  if (r.errores.length) Logger.log("No pude leer: " + r.errores.join("; "));
  return r;
}

/** Prueba: manda el aviso solo a quien lo ejecuta, aunque no haya nada que avisar. */
function probarAvisoVencimientos() {
  const yo = Session.getEffectiveUser().getEmail() || Session.getActiveUser().getEmail();
  const r = vencJuntar_(SpreadsheetApp.getActiveSpreadsheet(), true);
  vencMandar_(r, [yo], true);
  Logger.log("Prueba enviada a " + yo + " con " + r.total + " vencimiento(s).");
}

/** Crea (o vuelve a crear) el disparador diario. */
function instalarAvisoVencimientos() {
  vencBorrarDisparadores_();
  ScriptApp.newTrigger("avisarVencimientos").timeBased().everyDays(1)
    .atHour(VENC_CONFIG.HORA).inTimezone(VENC_CONFIG.ZONA).create();
  Logger.log("Aviso diario de vencimientos instalado: todos los días cerca de las " + VENC_CONFIG.HORA + " hs.");
}

/** Quita el disparador diario. Los mails dejan de salir. */
function desinstalarAvisoVencimientos() {
  const n = vencBorrarDisparadores_();
  Logger.log(n ? "Aviso diario de vencimientos desinstalado." : "No había ningún aviso de vencimientos instalado.");
}

function vencBorrarDisparadores_() {
  const t = ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === "avisarVencimientos");
  t.forEach(x => ScriptApp.deleteTrigger(x));
  return t.length;
}

/** Administradores activos de la pestaña Usuarios. */
function vencAdmins_(bo) {
  return vencFilas_(bo.getSheetByName("Usuarios"))
    .filter(u => /administrador/i.test(u["Rol"]) && String(u["Estado"]).trim() === "Activo")
    .map(u => String(u["Gmail"]).trim())
    .filter((g, i, a) => /@/.test(g) && a.indexOf(g) === i);
}

/** Junta, por cliente activo, los vencimientos pendientes a avisar. */
function vencJuntar_(bo, conPruebas) {
  const hoy = vencDia_(new Date());
  const clientes = [], errores = [];
  let total = 0, vencidos = 0;
  vencFilas_(bo.getSheetByName("Clientes")).forEach(c => {
    const estado = String(c["Estado"] || "").trim();
    if (estado && estado !== "Activo") return;
    const m = String(c["Planilla (link)"] || "").match(/\/d\/([\w-]{20,})/);
    if (!m) return;
    const nombre = String(c["Nombre"] || c["ID"] || "Cliente").trim();
    let filas;
    try {
      const hoja = SpreadsheetApp.openById(m[1]).getSheetByName(VENC_CONFIG.HOJA);
      if (!hoja) return; // el cliente no usa el módulo de pagos
      filas = vencFilas_(hoja);
    } catch (e) {
      errores.push(nombre + " (" + (c["ID"] || "") + ")");
      return;
    }
    const tel = vencTelefono_(c["Teléfono"]);
    const items = [];
    filas.forEach(f => {
      const fecha = vencFecha_(f["Vencimiento"]);
      const concepto = String(f["Concepto"] || "").trim();
      if (!fecha || !concepto) return;
      if (!conPruebas && VENC_CONFIG.IGNORAR_PRUEBAS && /^prueba/i.test(String(f["ID"] || "") + " " + concepto)) return;
      // Una fila sin estado se trata como pendiente: mejor avisar de más.
      const est = String(f["Estado"] || "").trim() || "Pendiente";
      if (/pagad|cancelad/i.test(est)) return;
      const dias = vencDia_(fecha) - hoy;
      if (dias > VENC_CONFIG.DIAS) return;
      items.push({
        concepto: concepto,
        organismo: String(f["Organismo"] || "").trim(),
        cuota: String(f["Cuota"] || "").trim(),
        monto: f["Monto"],
        fijo: /fijo/i.test(String(f["Tipo"] || "")),
        fecha: fecha,
        dias: dias,
      });
    });
    if (!items.length) return;
    items.sort((a, b) => a.dias - b.dias);
    items.forEach(v => { v.wa = vencWhatsApp_(tel, nombre, v); });
    total += items.length;
    vencidos += items.filter(v => v.dias < 0).length;
    clientes.push({ id: String(c["ID"] || ""), nombre: nombre, items: items, peor: items[0].dias });
  });
  clientes.sort((a, b) => a.peor - b.peor || a.nombre.localeCompare(b.nombre));
  return { clientes: clientes, total: total, vencidos: vencidos, errores: errores };
}

function vencAsunto_(r, prueba) {
  return (prueba ? "[PRUEBA] " : "") + (r.total
    ? r.total + (r.total === 1 ? " vencimiento" : " vencimientos") +
      (r.vencidos ? " (" + r.vencidos + (r.vencidos === 1 ? " vencido)" : " vencidos)") : "") +
      " en " + r.clientes.length + (r.clientes.length === 1 ? " cliente" : " clientes")
    : "Sin vencimientos en los próximos " + VENC_CONFIG.DIAS + " días");
}

function vencTexto_(r) {
  return r.clientes.map(c => c.nombre + ":\n" + c.items.map(v =>
    "  - " + v.concepto + (v.cuota ? " (cuota " + v.cuota + ")" : "") + (v.organismo ? " · " + v.organismo : "") +
    " · " + vencFmtFecha_(v.fecha) + (vencMonto_(v.monto) ? " · " + vencMonto_(v.monto) : "") + " · " + vencPlazo_(v.dias) +
    (v.wa ? "\n    Avisar al dueño: " + v.wa : "")).join("\n")).join("\n\n");
}

function vencMandar_(r, para, prueba) {
  const td = x => '<td style="border:1px solid #E5E7EB;padding:6px 10px;vertical-align:top">' + x + "</td>";
  const bloques = r.clientes.map(c => {
    const link = VENC_CONFIG.BACKOFFICE_URL + "?c=" + encodeURIComponent(c.id);
    return '<h3 style="margin:18px 0 6px;font-family:Arial,sans-serif;color:#6D28D9">' + vencEsc_(c.nombre) +
      ' <a style="font-size:12px;font-weight:normal" href="' + link + '">abrir en el backoffice</a></h3>' +
      '<table style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px">' +
      '<tr style="background:#F3E8FF">' + ["Concepto", "Organismo", "Vence", "Monto", "Plazo", "WhatsApp"].map(t => td("<b>" + t + "</b>")).join("") + "</tr>" +
      c.items.map(v => "<tr>" +
        td(vencEsc_(v.concepto) + (v.cuota ? "<br><small>Cuota " + vencEsc_(v.cuota) + "</small>" : "") + (v.fijo ? "<br><small>Pago fijo</small>" : "")) +
        td(vencEsc_(v.organismo)) + td(vencFmtFecha_(v.fecha)) + td(vencEsc_(vencMonto_(v.monto))) +
        td('<b style="color:' + (v.dias < 0 ? "#DC2626" : "#D97706") + '">' + vencEsc_(vencPlazo_(v.dias)) + "</b>") +
        td(v.wa ? '<a href="' + v.wa + '">Avisar al dueño</a>' : '<small style="color:#777">sin teléfono</small>') + "</tr>").join("") +
      "</table>";
  }).join("");
  const html = (r.total ? "<p>Vencimientos de los clientes de Netto para atender:</p>" + bloques
                        : "<p>No vence nada en los próximos " + VENC_CONFIG.DIAS + " días.</p>") +
    (r.errores.length ? '<p style="color:#DC2626">No pude leer la planilla de: ' + vencEsc_(r.errores.join(", ")) + ". Revisar que quien instaló el aviso tenga acceso.</p>" : "") +
    "<p>Cuando se pague, marcarlo como <b>Pagado</b> en la app (Ya lo pagué) o en la planilla.</p>" +
    '<p style="color:#777;font-size:12px">Aviso automático de Netto · se manda una vez por día.</p>';
  const texto = (r.total ? "Vencimientos de los clientes de Netto para atender:\n\n" + vencTexto_(r)
                         : "No vence nada en los próximos " + VENC_CONFIG.DIAS + " días.") +
    (r.errores.length ? "\n\nNo pude leer la planilla de: " + r.errores.join(", ") : "") + "\n\nAviso automático de Netto.";
  MailApp.sendEmail({ to: para.join(","), subject: vencAsunto_(r, prueba), body: texto, htmlBody: html, name: VENC_CONFIG.REMITENTE });
}

// ---------- utilidades (con prefijo venc para no chocar con avisos-agente.gs) ----------

function vencFilas_(sh) {
  if (!sh) return [];
  const v = sh.getDataRange().getValues();
  const cab = (v.shift() || []).map(x => String(x).trim());
  return v.map(r => Object.fromEntries(cab.map((k, i) => [k, r[i]])));
}

/** Teléfono argentino a formato wa.me (549 + característica + número). Vacío si no sirve. */
function vencTelefono_(t) {
  let d = String(t || "").replace(/\D/g, "");
  if (!d) return "";
  if (d.indexOf("00") === 0) d = d.slice(2);
  if (d.indexOf("54") === 0) { d = d.slice(2); if (d[0] === "9") d = d.slice(1); }
  if (d[0] === "0") d = d.slice(1);
  d = d.replace(/^(\d{2,4})15(\d{6,8})$/, "$1$2"); // saca el 15 del celular
  return d.length === 10 ? "549" + d : "";
}

function vencWhatsApp_(tel, comercio, v) {
  if (!tel) return "";
  const msg = "Hola! Te recordamos que " + v.concepto + (v.cuota ? " (cuota " + v.cuota + ")" : "") +
    (v.dias < 0 ? " venció el " : " vence el ") + vencFmtFecha_(v.fecha) +
    (vencMonto_(v.monto) ? ", por " + vencMonto_(v.monto) : "") + ". Cualquier duda nos avisás. Netto";
  return "https://wa.me/" + tel + "?text=" + encodeURIComponent(msg);
}

function vencPlazo_(d) {
  if (d < 0) return d === -1 ? "Venció ayer" : "Venció hace " + (-d) + " días";
  if (d === 0) return "Vence hoy";
  return d === 1 ? "Vence mañana" : "Vence en " + d + " días";
}

/** Número de día (sin hora) en la zona horaria del negocio, para restar fechas. */
function vencDia_(d) {
  const p = Utilities.formatDate(d, VENC_CONFIG.ZONA, "yyyy-MM-dd").split("-").map(Number);
  return Math.round(Date.UTC(p[0], p[1] - 1, p[2]) / VENC_MS_DIA);
}

/** Acepta fechas de la planilla, dd/mm/aaaa o aaaa-mm-dd. */
function vencFecha_(x) {
  if (x instanceof Date && !isNaN(x.getTime())) return x;
  const s = String(x || "").trim();
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return new Date(+m[3], +m[2] - 1, +m[1], 12);
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null;
}

function vencFmtFecha_(d) { return Utilities.formatDate(d, VENC_CONFIG.ZONA, "dd/MM/yyyy"); }

function vencMonto_(m) {
  if (m === "" || m === null || m === undefined) return "";
  if (typeof m !== "number") {
    const s = String(m).trim(), n = Number(s.replace(/[$\s.]/g, "").replace(",", "."));
    if (!s || isNaN(n)) return s;
    m = n;
  }
  return "$" + Math.round(m).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}

function vencEsc_(s) {
  return String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]));
}
