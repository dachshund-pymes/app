/**
 * Netto · Recordatorios de vencimientos por mail
 * Va como archivo nuevo ("recordatorios") en el proyecto de Apps Script "Netto · Bienvenida", de la cuenta
 * nettopymes@gmail.com, para que los mails salgan desde el correo de Netto. Usa los mismos permisos que ese proyecto.
 *
 * Una vez por día (cerca de las 8) revisa la pestaña "Vencimientos" de la planilla de cada cliente activo y le manda
 * al dueño del comercio (Gmail de "Clientes" y los de rol Dueño activos en "Accesos app") UN mail con sus pagos.
 * SOLO a clientes (pedido de Guido, 30/12/2026): nunca les manda a los socios ni a nettopymes, aunque figuren
 * como contacto de un cliente. Si un cliente no tiene Gmail, no se manda nada hasta que se cargue.
 *
 * Cuándo avisa cada pago, mientras no esté Pagado:
 *  7 días antes · 3 días antes · 1 día antes · el mismo día · al día siguiente de vencido · a los 3 días ·
 *  y después una vez por semana hasta los 30 días de vencido.
 * Cada etapa se manda una sola vez: queda anotada en la pestaña "Recordatorios enviados" del backoffice (la crea sola).
 * Si un día el script no corre, al siguiente manda la etapa que corresponda. Si cambia la fecha del pago, empieza de nuevo.
 *
 * Para no mandarle a un cliente: agregar en "Clientes" una columna "Recordatorios" y escribir "No enviar" en su fila.
 * Las filas de prueba (ID o Concepto que empieza con PRUEBA) no se avisan.
 *
 * Instalar, con la cuenta nettopymes:
 *  1. verRecordatorios: muestra en el registro lo que saldría hoy. No manda nada ni escribe nada.
 *  2. probarRecordatorios (opcional): manda una muestra solo a la casilla de nettopymes, con las filas PRUEBA. No anota nada.
 *  3. instalarRecordatorios: lo deja activo todos los días.
 * Para frenarlo: frenarRecordatorios.
 */
const REC = {
  BACKOFFICE_ID: "1pNpI4g6FiWEAJNC7QF_Q4jo3Sft-TUUOwqeWcRkbMJo",
  CUENTA: "nettopymes@gmail.com",
  APP_URL: "https://dachshund-pymes.github.io/app/",
  ZONA: "America/Argentina/Buenos_Aires",
  HORA: 8,
  TOPE_VENCIDO: 30,
  HOJA_LOG: "Recordatorios enviados",
  CAB_LOG: ["Fecha", "ID cliente", "Cliente", "Concepto", "Vencimiento", "Etapa", "Enviado a", "Clave"]
};

/* ---------- Funciones para ejecutar ---------- */

/** Lo que corre todos los días. */
function enviarRecordatorios() {
  const lock = LockService.getScriptLock();
  lock.waitLock(120000); // comparte el candado con enviarBienvenidas
  try {
    const bo = SpreadsheetApp.openById(REC.BACKOFFICE_ID);
    const log = recLog_(bo);
    const r = recJuntar_(bo, recClaves_(log), false);
    r.clientes.forEach(c => {
      try {
        recMandar_(c.para, recMailCliente_(c));
      } catch (err) {
        console.error("Recordatorio " + c.id + ": " + err); // no se anota: mañana se vuelve a intentar
        return;
      }
      recAnotar_(log, c, c.para.join(", "));
    });
  } finally {
    lock.releaseLock();
  }
}

/** Muestra en el registro lo que saldría hoy, sin mandar ni escribir nada. */
function verRecordatorios() {
  const bo = SpreadsheetApp.openById(REC.BACKOFFICE_ID);
  const r = recJuntar_(bo, recClaves_(bo.getSheetByName(REC.HOJA_LOG)), false);
  if (!r.clientes.length) console.log("Hoy no hay recordatorios para mandar.");
  r.clientes.forEach(c => console.log("A " + c.para.join(", ") + "\nAsunto: " + recMailCliente_(c).asunto + "\n" + recLineas_(c.items)));
  if (r.sinMail.length) console.log("Tienen pagos para avisar pero no Gmail de cliente (no se manda): " + r.sinMail.join(", "));
  if (r.errores.length) console.log("No pude leer la planilla de: " + r.errores.join(", "));
}

/** Prueba: todos los mails le llegan solo a la casilla de Netto, con las filas PRUEBA. No anota nada. */
function probarRecordatorios() {
  const yo = REC.CUENTA;
  const r = recJuntar_(SpreadsheetApp.openById(REC.BACKOFFICE_ID), {}, true);
  r.clientes.forEach(c => { const m = recMailCliente_(c); m.asunto = "[PRUEBA] " + m.asunto; recMandar_([yo], m); });
  console.log("Prueba enviada solo a " + yo + ": " + r.clientes.length + " mail(s) de clientes.");
}

/** Lo deja activo todos los días. Ejecutarlo SOLO con la cuenta nettopymes: los mails salen de la cuenta que lo instala.
 *  (No se controla por código porque eso pediría un permiso nuevo y frenaría "enviarBienvenidas" hasta reautorizar.) */
function instalarRecordatorios() {
  recBorrarReloj_();
  ScriptApp.newTrigger("enviarRecordatorios").timeBased().everyDays(1).atHour(REC.HORA).inTimezone(REC.ZONA).create();
  console.log("Listo: los recordatorios salen todos los días cerca de las " + REC.HORA + ".");
}

/** Los apaga. */
function frenarRecordatorios() {
  console.log(recBorrarReloj_() ? "Recordatorios frenados." : "No estaban activos.");
}

function recBorrarReloj_() {
  const t = ScriptApp.getProjectTriggers().filter(x => x.getHandlerFunction() === "enviarRecordatorios");
  t.forEach(x => ScriptApp.deleteTrigger(x));
  return t.length;
}

/* ---------- Qué hay que avisar ---------- */

/** Etapa del aviso según los días que faltan (negativo = vencido). Vacío = no se avisa. */
function recEtapa_(dias) {
  if (dias > 7) return "";
  if (dias > 3) return "7 días antes";
  if (dias > 1) return "3 días antes";
  if (dias === 1) return "1 día antes";
  if (dias === 0) return "El día";
  const v = -dias;
  if (v > REC.TOPE_VENCIDO) return "";
  if (v < 3) return "Vencido";
  if (v < 7) return "Vencido hace 3 días";
  return "Vencido hace " + Math.floor(v / 7) * 7 + " días";
}

function recJuntar_(bo, yaEnviados, conPruebas) {
  const hoy = recHoy_(), clientes = [], errores = [], sinMail = [], internos = recInternos_(bo);
  const accesos = recTabla_(bo.getSheetByName("Accesos app"));
  recTabla_(bo.getSheetByName("Clientes")).forEach(c => {
    const id = recTxt_(c["ID"]);
    if (!id || !recActivo_(c["Estado"])) return;
    const m = recTxt_(c["Planilla (link)"]).match(/\/d\/([\w-]{20,})/);
    if (!m) return;
    const nombre = recTxt_(c["Nombre"]) || id;
    let filas, zona;
    try {
      const ss = SpreadsheetApp.openById(m[1]);
      zona = ss.getSpreadsheetTimeZone() || REC.ZONA;
      filas = recTabla_(ss.getSheetByName("Vencimientos"));
    } catch (err) {
      console.error("Planilla " + id + ": " + err);
      errores.push(nombre + " (" + id + ")");
      return;
    }
    const items = [];
    filas.forEach(f => {
      const concepto = recTxt_(f["Concepto"]), idV = recTxt_(f["ID"]), dia = recDia_(f["Vencimiento"], zona);
      if (!concepto || dia === null || /pagad|cancelad|anulad/i.test(recTxt_(f["Estado"]))) return;
      if (!conPruebas && (/^prueba/i.test(idV) || /^prueba/i.test(concepto))) return;
      const dias = dia - hoy, etapa = recEtapa_(dias);
      if (!etapa) return;
      const clave = [id, idV || concepto, recFmtDia_(dia), etapa].join("|");
      if (yaEnviados[clave]) return;
      items.push({ concepto: concepto, organismo: recTxt_(f["Organismo"]).replace(/^otro$/i, ""), cuota: recTxt_(f["Cuota"]),
        monto: recMonto_(f["Monto"]), dia: dia, dias: dias, etapa: etapa, clave: clave });
    });
    if (!items.length) return;
    items.sort((a, b) => a.dias - b.dias);
    if (/^no\b/i.test(recTxt_(c["Recordatorios"]))) return;
    const mails = recTxt_(c["Gmail"]).split(/[,;\s]+/)
      .concat(accesos.filter(a => recTxt_(a["Cliente"]) === id && /^due/i.test(recTxt_(a["Rol"])) && recActivo_(a["Estado"])).map(a => recTxt_(a["Gmail"])))
      .map(g => g.toLowerCase()).filter((g, i, l) => recEsMail_(g) && internos.indexOf(g) < 0 && l.indexOf(g) === i);
    if (!mails.length) { sinMail.push(nombre + " (" + id + ")"); return; }
    clientes.push({ id: id, nombre: nombre, duenio: recTxt_(c["Dueño"]).split(/\s+/)[0], para: mails, items: items });
  });
  clientes.sort((a, b) => a.items[0].dias - b.items[0].dias);
  return { clientes: clientes, errores: errores, sinMail: sinMail };
}

/** Casillas a las que nunca se les manda: nettopymes y todos los de la pestaña Usuarios (los socios). */
function recInternos_(bo) {
  return [REC.CUENTA].concat(recTabla_(bo.getSheetByName("Usuarios")).map(u => recTxt_(u["Gmail"]).toLowerCase()).filter(Boolean));
}

/* ---------- Registro de lo enviado ---------- */

function recLog_(bo) {
  let h = bo.getSheetByName(REC.HOJA_LOG);
  if (!h) {
    h = bo.insertSheet(REC.HOJA_LOG, bo.getSheets().length);
    h.getRange(1, 1, 1, REC.CAB_LOG.length).setValues([REC.CAB_LOG]).setFontWeight("bold");
    h.setFrozenRows(1);
  }
  return h;
}

function recClaves_(h) {
  const o = {};
  recTabla_(h).forEach(f => { const k = recTxt_(f["Clave"]); if (k) o[k] = true; });
  return o;
}

function recAnotar_(h, c, a) {
  c.items.forEach(v => recFila_(h, [recAhora_(), c.id, c.nombre, v.concepto, recFmtDia_(v.dia), v.etapa, a, v.clave]));
  SpreadsheetApp.flush();
}

/** Escribe todo como texto: ni fechas reinterpretadas ni fórmulas. */
function recFila_(h, fila) {
  const n = h.getLastRow() + 1;
  if (n > h.getMaxRows()) h.insertRowsAfter(h.getMaxRows(), 200);
  h.getRange(n, 1, 1, fila.length).setNumberFormat("@").setValues([fila.map(x => /^[=+\-@]/.test(x) ? "'" + x : String(x))]);
}

/* ---------- Mails ---------- */

function recMandar_(para, m) {
  GmailApp.sendEmail(para.join(","), m.asunto, m.texto, { name: "Netto", htmlBody: m.html });
}

function recAsunto_(items) {
  if (items.length === 1) return recPlazo_(items[0].dias) + ": " + items[0].concepto.replace(/\s+/g, " ").slice(0, 80);
  const venc = items.filter(v => v.dias < 0).length, hoy = items.filter(v => v.dias === 0).length, prox = items.length - venc - hoy, p = [];
  if (venc) p.push(venc + (venc === 1 ? " vencido" : " vencidos"));
  if (hoy) p.push(hoy + (hoy === 1 ? " vence hoy" : " vencen hoy"));
  if (prox) p.push(prox + (prox === 1 ? " por vencer" : " por vencer"));
  return "Tus pagos: " + p.join(", ");
}

function recMailCliente_(c) {
  const saludo = "Hola" + (c.duenio ? " " + c.duenio : "") + ":";
  const intro = (c.items.length === 1 ? "Te recordamos este pago de " : "Te recordamos estos pagos de ") + c.nombre + ":";
  const cierre = "Si ya lo pagaste, marcalo en Netto con «Ya lo pagué» y no te lo recordamos más.";
  const pie = "Te avisamos 7, 3 y 1 día antes, el día del vencimiento y, si sigue sin pagar, después de vencido. " +
    "Los datos son los que están cargados en Netto. Si no querés recibir estos avisos, respondé este mail.";
  return {
    asunto: recAsunto_(c.items),
    texto: saludo + "\n\n" + intro + "\n\n" + recLineas_(c.items) + "\n\n" + cierre + "\n" + REC.APP_URL + "\n\n" + pie + "\n\nNetto | Ordená tu pyme. Mejorá tu margen.",
    html: '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#1f2933;max-width:560px">' +
      "<p>" + recEsc_(saludo) + "</p><p>" + recEsc_(intro) + "</p>" + recTarjetas_(c.items) +
      "<p>" + recEsc_(cierre) + "</p>" +
      '<p><a href="' + REC.APP_URL + '" style="background:#6d28d9;color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;display:inline-block">Abrir Netto</a></p>' +
      '<p style="color:#6b7280;font-size:12px">' + recEsc_(pie) + "</p>" +
      "<p>Un saludo,<br><b>Netto</b> | Ordená tu pyme. Mejorá tu margen.</p></div>"
  };
}

function recDetalle_(v) {
  return [v.organismo, v.cuota ? "cuota " + v.cuota : "", (v.dias < 0 ? "venció el " : "vence el ") + recFmtDia_(v.dia)].filter(Boolean).join(" · ");
}
function recLineas_(items) {
  return items.map(v => "- " + recPlazo_(v.dias) + ": " + v.concepto + (v.monto ? " · " + v.monto : "") + " · " + recDetalle_(v)).join("\n");
}
function recTarjetas_(items) {
  return items.map(v => {
    const color = v.dias < 0 ? "#b91c1c" : v.dias <= 1 ? "#b45309" : "#6d28d9";
    return '<div style="border:1px solid #e5e7eb;border-left:4px solid ' + color + ';border-radius:8px;padding:10px 14px;margin:0 0 10px">' +
      '<div style="color:' + color + ';font-weight:bold;font-size:13px">' + recPlazo_(v.dias) + "</div>" +
      '<div style="font-size:16px"><b>' + recEsc_(v.concepto) + "</b>" + (v.monto ? " · " + recEsc_(v.monto) : "") + "</div>" +
      '<div style="color:#6b7280;font-size:13px">' + recEsc_(recDetalle_(v)) + "</div></div>";
  }).join("");
}

/* ---------- Utilidades ---------- */

function recTxt_(x) { return String(x === null || x === undefined ? "" : x).trim(); }
function recActivo_(e) { const t = recTxt_(e); return !t || /^activ/i.test(t); }
function recEsMail_(g) { return /^[^@\s,;]+@[^@\s,;]+\.[^@\s,;]+$/.test(g); }
function recEsc_(s) { return String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch])); }
function recAhora_() { return Utilities.formatDate(new Date(), REC.ZONA, "dd/MM/yyyy HH:mm"); }

function recTabla_(h) {
  if (!h || h.getLastRow() < 2) return [];
  const v = h.getDataRange().getValues(), cab = v.shift().map(recTxt_);
  return v.map(r => { const o = {}; cab.forEach((k, i) => { if (k && !(k in o)) o[k] = r[i]; }); return o; });
}

/* Los días se cuentan como números enteros (días desde 1970), sin horas de por medio. */
function recNum_(a, m, d) {
  const t = new Date(Date.UTC(a, m - 1, d));
  return t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? Math.round(t.getTime() / 864e5) : null;
}
function recHoy_() { return recDia_(new Date(), REC.ZONA); }
/** Acepta fechas de la planilla (en la zona horaria de ESA planilla), dd/mm/aaaa, aaaa-mm-dd y el número de serie de Sheets. */
function recDia_(x, zona) {
  if (Object.prototype.toString.call(x) === "[object Date]") {
    if (isNaN(x.getTime())) return null;
    const p = Utilities.formatDate(x, zona, "yyyy-MM-dd").split("-").map(Number);
    return recNum_(p[0], p[1], p[2]);
  }
  const s = recTxt_(x);
  let m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return recNum_(+m[3], +m[2], +m[1]);
  m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) return recNum_(+m[1], +m[2], +m[3]);
  return /^\d{5}$/.test(s) ? Number(s) - 25569 : null;
}
function recFmtDia_(n) {
  const d = new Date(n * 864e5), p = x => ("0" + x).slice(-2);
  return p(d.getUTCDate()) + "/" + p(d.getUTCMonth() + 1) + "/" + d.getUTCFullYear();
}
function recPlazo_(d) {
  if (d < 0) return d === -1 ? "Venció ayer" : "Venció hace " + -d + " días";
  return d === 0 ? "Vence hoy" : d === 1 ? "Vence mañana" : "Vence en " + d + " días";
}
function recMonto_(x) {
  let n = x;
  if (typeof x !== "number") {
    const s = recTxt_(x).replace(/[$\s]/g, "");
    if (!s) return "";
    n = /^\d+\.\d{1,2}$/.test(s) ? Number(s) : Number(s.replace(/\./g, "").replace(",", "."));
    if (isNaN(n)) return recTxt_(x);
  }
  if (!n) return "";
  const p = Math.abs(n).toFixed(2).split(".");
  return (n < 0 ? "-$" : "$") + p[0].replace(/\B(?=(\d{3})+$)/g, ".") + (p[1] === "00" ? "" : "," + p[1]);
}
