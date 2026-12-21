/**
 * NETTO · Router de burbujas (Etapa 1)  ·  Responsable: Maxi (Agente Procesos)
 *
 * Script INDEPENDIENTE (no va dentro del script de avisos de Agustín, para no pisarlo).
 * Publicado como Aplicación web: Ejecutar como "Yo" · Acceso "Cualquier usuario".
 *
 * Qué hace: recibe el access_token de Google que ya tiene la app, verifica con Google quién es
 * (y que el token sea de NUESTRA app), y devuelve SOLO la burbuja de ese Gmail:
 * planilla, módulos, alias y permisos. La planilla Netto · Backoffice nunca se comparte con clientes.
 *
 * Lee Netto · Backoffice POR NOMBRE DE COLUMNA, así no rompe el backoffice de Guido:
 *   - Usuarios  (de Guido): Administradores activos = socios (rol AUDITOR, pueden ver cualquier burbuja).
 *   - Clientes  (de Guido): ID, Nombre, Razón social, Rubro, Gmail (dueño), Planilla (link), Estado,
 *                           y las columnas NUEVAS "Módulos" y "Alias (JSON)" (al final, después de U).
 *   - Accesos app (nueva):  Gmail | Cliente | Rol | Nombre | Estado   (empleados u otros dueños)
 *   - Altas pendientes (nueva): pymes que completaron "Finalizar registro" y esperan alta.
 *
 * Versión 4: la app ya NO pide permiso sobre las planillas de Google. Solo pide el Gmail (openid email)
 * y el Router lee y escribe la planilla de la burbuja en su nombre (action "hoja"), como Maxi.
 * Así el cliente entra sin estar en la lista de prueba de Google y sin cartel de "app no verificada".
 *   action "hoja" + cliente_id + op "leer" | "agregar" | "actualizar" + rango ("Caja!A1:I3000") + valores
 *   Solo pestañas de la lista HOJAS. El OPERADOR no ve Caja ni Vencimientos.
 *   Requisito: la cuenta que publica el Router (Maxi) tiene que poder editar la planilla de cada cliente.
 *
 * Versión 6: el DUEÑO maneja sus operadores desde "Tu perfil" de la app (action "operadores": listar | guardar | baja).
 * Cada operador tiene en "Accesos app" la columna "Permisos": los módulos que el dueño le tildó, más "saldos" si puede ver montos.
 * Si "Permisos" está vacía (filas viejas o cargadas desde el backoffice), el operador ve lo mismo que antes.
 *
 * Llamada desde la app (sin preflight CORS: usar text/plain):
 *   fetch(ROUTER_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},
 *         body:JSON.stringify({action:"resolver",access_token:tok,cliente_id:"C001"})})
 *   action "registrar" + payload {nombre, comercio, telefono, rubro}
 */
const CFG = {
  BACKOFFICE_ID: "1pNpI4g6FiWEAJNC7QF_Q4jo3Sft-TUUOwqeWcRkbMJo",
  CLIENT_ID: "937690472557-l6hfnhbs2b35rds5n1h0e70u17tc9k2h.apps.googleusercontent.com",
  BACKOFFICE_URL: "https://dachshund-pymes.github.io/app/backoffice/",
  TAB_ACCESOS: "Accesos app",
  TAB_ALTAS: "Altas pendientes",
  MAIL_SOCIOS: "", // vacío = avisa a los Administradores activos de la pestaña Usuarios
  // Si la columna "Módulos" está vacía, la burbuja ve lo mismo que hoy (no cambia nada para C001).
  MODULOS_POR_DEFECTO: ["inicio", "trabajos", "nuevo", "plata", "pagos", "clientes", "chat", "agenda"], // mismas claves que el backoffice
  MODULOS_SOLO_DUENO: ["plata", "pagos"],
  HOJAS: ["Trabajos", "Caja", "Vencimientos", "Clientes", "Agente", "Preguntas"],
  HOJAS_SOLO_DUENO: ["Caja", "Vencimientos"],
  HOJA_MODULO: { Caja: "plata", Vencimientos: "pagos" }, // el operador las usa solo si el dueño le tildó ese módulo
  // Carpeta compartida de los socios: ahí se crean las planillas de las burbujas nuevas
  CARPETA_PLANILLAS: "1tDB1Ijy6V3I-33oMBB72lz7YeCOt9o4q",
  MODULOS_NUEVA: "inicio, trabajos, nuevo, plata, pagos, clientes, chat, agenda",
  // Pestañas y encabezados de la planilla de cada burbuja (iguales a la de la imprenta)
  PLANTILLA: {
    Trabajos: ["Nro", "Fecha", "Cliente", "Servicio", "Descripción", "Cantidad", "Entrega prometida", "Estado", "Precio", "Costo materiales", "Tercerizado", "Foto", "Notas"],
    Caja: ["Fecha", "Tipo", "Categoría", "Nro trabajo", "Cliente o proveedor", "Medio de pago", "Importe", "ID", "Comprobante"],
    Vencimientos: ["ID", "Concepto", "Organismo", "Vencimiento", "Monto", "Cuota", "Estado", "Notas", "Tipo", "Repetir"],
    Clientes: ["Cliente", "WhatsApp", "Tipo"],
    Agente: ["Tema", "Palabras clave", "Respuesta", "Cargó", "Fecha"],
    Preguntas: ["Fecha", "Gmail", "Pregunta", "Estado", "Comercio", "Avisado"]
  },
  FECHAS: { Trabajos: [2, 7], Caja: [1], Vencimientos: [4] } // columnas con formato dd/mm/aaaa
};
const VERSION = 6;

function doGet() {
  return out_({ ok: true, servicio: "netto-router", version: VERSION });
}

function doPost(e) {
  let body;
  try { body = JSON.parse((e && e.postData && e.postData.contents) || "{}"); }
  catch (err) { return out_({ ok: false, error: "PEDIDO_INVALIDO" }); }
  try {
    const quien = verificar_(body.access_token);
    if (!quien) return out_({ ok: false, error: "TOKEN_INVALIDO" });
    if (body.action === "registrar") return out_(registrar_(quien, body.payload || {}));
    if (body.action === "hoja") return out_(hoja_api_(quien, body));
    if (body.action === "operadores") return out_(operadores_(quien, body));
    if (body.action === "preparar_burbuja") return out_(preparar_(quien, String(body.cliente_id || "").trim().toUpperCase()));
    return out_(resolver_(quien, String(body.cliente_id || "").trim().toUpperCase()));
  } catch (err) {
    console.error(err); // queda en el registro de ejecuciones; al navegador no se le muestra el detalle interno
    return out_({ ok: false, error: "ERROR_SERVIDOR" });
  }
}

/* ---------- identidad ---------- */
function verificar_(token) {
  token = String(token || "");
  if (token.length < 20) return null;
  const cache = CacheService.getScriptCache();
  const clave = "tk_" + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, token)).slice(0, 40);
  const guardado = cache.get(clave);
  if (guardado) return JSON.parse(guardado);

  const r = UrlFetchApp.fetch("https://oauth2.googleapis.com/tokeninfo?access_token=" +
    encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return null;
  const d = JSON.parse(r.getContentText());
  // El token tiene que ser de la app Netto (si no, cualquier otra app con permiso de email serviría).
  if (d.aud !== CFG.CLIENT_ID && d.azp !== CFG.CLIENT_ID) return null;
  if (!d.email || !(d.email_verified === true || d.email_verified === "true")) return null;
  const vence = Number(d.expires_in || 0);
  if (vence <= 0) return null;
  const quien = { gmail: String(d.email).toLowerCase().trim() };
  cache.put(clave, JSON.stringify(quien), Math.min(300, vence));
  return quien;
}

/* ---------- resolver la burbuja ---------- */
function resolver_(quien, pedido) {
  const bo = SpreadsheetApp.openById(CFG.BACKOFFICE_ID);
  const g = quien.gmail;
  const esSocio = filas_(bo, "Usuarios").some(u =>
    norm_(u["Gmail"]) === g && /administrador/i.test(u["Rol"]) && activo_(u["Estado"]));

  const clientes = filas_(bo, "Clientes").filter(c => String(c["ID"]).trim()).map(c => ({
    id: String(c["ID"]).trim().toUpperCase(),
    comercio: String(c["Nombre"] || "").trim(),
    razon_social: String(c["Razón social"] || "").trim(),
    rubro: String(c["Rubro"] || "").trim(),
    duenos: String(c["Gmail"] || "").split(/[,;\s]+/).map(norm_).filter(Boolean),
    sheet_id: idPlanilla_(c["Planilla (link)"]),
    estado: String(c["Estado"] || "").trim() || "Activo",
    modulos: lista_(c["Módulos"]),
    alias: json_(c["Alias (JSON)"])
  }));
  const porId = {};
  clientes.forEach(c => porId[c.id] = c);

  // Membresías: dueño (columna Gmail de Clientes) + Accesos app
  const miembro = {};
  clientes.forEach(c => { if (c.duenos.indexOf(g) >= 0) miembro[c.id] = { rol: "DUENO", nombre: "" }; });
  filas_(bo, CFG.TAB_ACCESOS).forEach(a => {
    const id = String(a["Cliente"] || "").trim().toUpperCase();
    if (norm_(a["Gmail"]) !== g || !activo_(a["Estado"]) || !porId[id]) return;
    const rol = /oper/i.test(a["Rol"]) ? "OPERADOR" : "DUENO";
    if (!miembro[id] || miembro[id].rol === "OPERADOR") miembro[id] = { rol: rol, nombre: String(a["Nombre"] || ""),
      perm: String(a["Permisos"] || "").trim() ? lista_(a["Permisos"]) : null };
  });

  const permitidos = esSocio ? clientes.filter(c => activo_(c.estado)).map(c => c.id) : Object.keys(miembro);
  if (!permitidos.length) {
    const pendiente = filas_(bo, CFG.TAB_ALTAS).some(a => norm_(a["Gmail"]) === g && /pendiente/i.test(a["Estado"]));
    return { ok: true, status: pendiente ? "PENDIENTE_ALTA" : "NO_REGISTRADO", usuario: { gmail: g } };
  }
  if (pedido && permitidos.indexOf(pedido) < 0) {
    return { ok: false, error: "SIN_ACCESO_A_ESE_CLIENTE", usuario: { gmail: g } };
  }
  // Por defecto: su propia burbuja; un socio sin burbuja propia cae en la primera activa (hoy C001).
  const propios = Object.keys(miembro).filter(id => permitidos.indexOf(id) >= 0 || !esSocio);
  const id = pedido || propios[0] || permitidos[0];
  const b = porId[id];
  if (!activo_(b.estado)) return { ok: true, status: b.estado.toUpperCase(), usuario: { gmail: g } };
  if (!b.sheet_id) return { ok: false, error: "BURBUJA_SIN_PLANILLA", usuario: { gmail: g } };

  const rol = esSocio && !miembro[id] ? "AUDITOR" : (miembro[id] ? miembro[id].rol : "AUDITOR");
  const base = b.modulos.length ? b.modulos : CFG.MODULOS_POR_DEFECTO;
  const perm = rol === "OPERADOR" && miembro[id] ? miembro[id].perm : null;
  // Operador: lo que el dueño le tildó; sin "Permisos" (filas viejas), todo menos Plata y Pagos, como antes
  const modulos = rol !== "OPERADOR" ? base : perm ? base.filter(m => perm.indexOf(m) >= 0) : base.filter(m => CFG.MODULOS_SOLO_DUENO.indexOf(m) < 0);

  return {
    ok: true,
    status: "ACTIVO",
    usuario: { gmail: g, nombre: miembro[id] ? miembro[id].nombre : "", rol: rol, es_socio: esSocio },
    burbuja: {
      cliente_id: b.id, comercio: b.comercio, razon_social: b.razon_social, rubro: b.rubro,
      sheet_id: b.sheet_id, modulos: modulos, alias: b.alias,
      permisos: {
        ver_saldos: rol !== "OPERADOR" || !!(perm && perm.indexOf("saldos") >= 0),
        editar_vencimientos: rol !== "OPERADOR" || modulos.indexOf("pagos") >= 0,
        entrenar_agente: rol === "AUDITOR",
        gestionar_operadores: rol === "DUENO" || rol === "AUDITOR"
      }
    },
    otras_burbujas: permitidos.filter(x => x !== id).map(x => ({ cliente_id: x, comercio: porId[x].comercio }))
  };
}

/* ---------- leer y escribir la planilla de la burbuja (en nombre del cliente) ---------- */
function burbujaCache_(quien, pedido) {
  const cache = CacheService.getScriptCache();
  const clave = "bb_" + Utilities.base64EncodeWebSafe(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, quien.gmail + "|" + pedido)).slice(0, 40);
  const g = cache.get(clave);
  if (g) return JSON.parse(g);
  const r = resolver_(quien, pedido);
  if (r.ok && r.status === "ACTIVO") cache.put(clave, JSON.stringify(r), 60); // un minuto: los cambios del backoffice se notan enseguida
  return r;
}
function hoja_api_(quien, b) {
  const r = burbujaCache_(quien, String(b.cliente_id || "").trim().toUpperCase());
  if (!r.ok || r.status !== "ACTIVO") return { ok: false, error: r.error || r.status || "SIN_BURBUJA" };
  const m = String(b.rango || "").match(/^'?([^'!]+)'?!([A-Z]{1,3}\d*(?::[A-Z]{1,3}\d*)?)$/);
  if (!m) return { ok: false, error: "RANGO_INVALIDO" };
  const nombre = m[1].trim(), a1 = m[2];
  if (CFG.HOJAS.indexOf(nombre) < 0) return { ok: false, error: "HOJA_NO_PERMITIDA" };
  if (r.usuario.rol === "OPERADOR" && CFG.HOJAS_SOLO_DUENO.indexOf(nombre) >= 0 && r.burbuja.modulos.indexOf(CFG.HOJA_MODULO[nombre]) < 0) return { ok: false, error: "SIN_PERMISO" };
  const ss = SpreadsheetApp.openById(r.burbuja.sheet_id);
  const h = ss.getSheetByName(nombre);
  if (!h) return { ok: false, error: "SIN_HOJA" };
  const op = String(b.op || "leer");
  if (op === "leer") {
    const rg = h.getRange(a1);
    let v = rg.getDisplayValues();
    // Como la API de Sheets: sin filas vacías al final ni celdas vacías al final de cada fila
    while (v.length && !v[v.length - 1].some(c => c !== "")) v.pop();
    v = v.map(f => { let n = f.length; while (n && f[n - 1] === "") n--; return f.slice(0, n); });
    return { ok: true, values: v };
  }
  const vals = (Array.isArray(b.valores) ? b.valores : []).filter(Array.isArray).slice(0, 500);
  if (!vals.length) return { ok: false, error: "SIN_VALORES" };
  const ancho = Math.max.apply(null, vals.map(f => f.length));
  if (!ancho || ancho > 30) return { ok: false, error: "VALORES_INVALIDOS" };
  const filas = vals.map(f => { const o = f.map(celda_); while (o.length < ancho) o.push(""); return o; });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: "OCUPADO_REINTENTAR" };
  try {
    const ini = h.getRange(a1);
    if (op === "agregar") {
      h.getRange(h.getLastRow() + 1, ini.getColumn(), filas.length, ancho).setValues(filas);
    } else if (op === "actualizar") {
      h.getRange(ini.getRow(), ini.getColumn(), filas.length, ancho).setValues(filas);
    } else return { ok: false, error: "OP_INVALIDA" };
    SpreadsheetApp.flush();
    return { ok: true };
  } finally {
    lock.releaseLock();
  }
}
// Cada celda: número o texto, sin fórmulas (=, +, @) y sin textos larguísimos
function celda_(c) {
  if (typeof c === "number" && isFinite(c)) return c;
  if (typeof c === "boolean") return c;
  let s = String(c == null ? "" : c).slice(0, 5000);
  if (/^[=+@\t\r]|^-(?!\d)/.test(s)) s = "'" + s;
  return s;
}

/* ---------- operadores del comercio (los maneja el dueño desde "Tu perfil") ---------- */
function operadores_(quien, b) {
  const id = String(b.cliente_id || "").trim().toUpperCase();
  const r = resolver_(quien, id);
  if (!r.ok || r.status !== "ACTIVO") return { ok: false, error: r.error || r.status || "SIN_BURBUJA" };
  if (r.usuario.rol !== "DUENO" && r.usuario.rol !== "AUDITOR") return { ok: false, error: "SOLO_DUENO" };
  const elegibles = r.burbuja.modulos.slice();
  const bo = SpreadsheetApp.openById(CFG.BACKOFFICE_ID);
  const h = hoja_(bo, CFG.TAB_ACCESOS, ["Gmail", "Cliente", "Rol", "Nombre", "Estado", "Fecha", "Agregado por", "Permisos"]);
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: "OCUPADO_REINTENTAR" };
  try {
    const cab = h.getRange(1, 1, 1, Math.max(1, h.getLastColumn())).getValues()[0].map(x => String(x).trim());
    if (cab.indexOf("Permisos") < 0) { h.getRange(1, cab.length + 1).setValue("Permisos"); cab.push("Permisos"); }
    const col = k => cab.indexOf(k);
    const leer = () => h.getLastRow() > 1 ? h.getRange(2, 1, h.getLastRow() - 1, cab.length).getValues() : [];
    const esOp = f => String(f[col("Cliente")]).trim().toUpperCase() === id && /oper/i.test(f[col("Rol")]);
    const datos = leer();
    const op = String(b.op || "listar");
    if (op === "guardar" || op === "baja") {
      const g = norm_(b.gmail);
      if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(g)) return { ok: false, error: "GMAIL_INVALIDO" };
      const i = datos.findIndex(f => norm_(f[col("Gmail")]) === g && esOp(f));
      if (op === "baja") {
        if (i < 0) return { ok: false, error: "NO_ENCONTRADO" };
        h.getRange(i + 2, col("Estado") + 1).setValue("Inactivo");
      } else {
        if (g === quien.gmail) return { ok: false, error: "ES_VOS" };
        const esDueno = datos.some(f => norm_(f[col("Gmail")]) === g && String(f[col("Cliente")]).trim().toUpperCase() === id &&
          !/oper/i.test(f[col("Rol")]) && activo_(f[col("Estado")])) ||
          filas_(bo, "Clientes").some(c => String(c["ID"]).trim().toUpperCase() === id &&
          String(c["Gmail"] || "").split(/[,;\s]+/).map(norm_).indexOf(g) >= 0);
        if (esDueno) return { ok: false, error: "ES_DUENO" };
        const nombre = limpio_(b.nombre);
        if (nombre.length < 2) return { ok: false, error: "FALTA_NOMBRE" };
        const pedidos = (Array.isArray(b.permisos) ? b.permisos : []).map(norm_);
        const perm = elegibles.filter(m => pedidos.indexOf(m) >= 0);
        if (!perm.length) return { ok: false, error: "SIN_MODULOS" };
        if (pedidos.indexOf("saldos") >= 0) perm.push("saldos");
        const fila = i >= 0 ? datos[i].slice() : cab.map(() => "");
        const pon = (k, v) => { if (col(k) >= 0) fila[col(k)] = v; };
        pon("Gmail", g); pon("Cliente", id); pon("Rol", "Operador"); pon("Nombre", nombre); pon("Estado", "Activo"); pon("Permisos", perm.join(", "));
        if (i < 0) { pon("Fecha", new Date()); pon("Agregado por", quien.gmail); h.appendRow(fila); }
        else h.getRange(i + 2, 1, 1, fila.length).setValues([fila]);
      }
      SpreadsheetApp.flush();
    }
    const lista = (op === "listar" ? datos : leer()).filter(esOp).map(f => ({
      gmail: norm_(f[col("Gmail")]), nombre: String(f[col("Nombre")] || ""),
      activo: activo_(f[col("Estado")]), permisos: lista_(f[col("Permisos")])
    }));
    return { ok: true, operadores: lista, elegibles: elegibles };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- alta de una pyme nueva ---------- */
function registrar_(quien, p) {
  const g = quien.gmail;
  const cache = CacheService.getScriptCache();
  if (cache.get("alta_" + g)) return { ok: true, status: "PENDIENTE_ALTA" }; // evita repetir mails
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return { ok: false, error: "OCUPADO_REINTENTAR" };
  try {
    const bo = SpreadsheetApp.openById(CFG.BACKOFFICE_ID);
    const ya = resolver_(quien, "");
    if (ya.status === "ACTIVO") return { ok: true, status: "YA_REGISTRADO" };
    const hoja = hoja_(bo, CFG.TAB_ALTAS,
      ["Fecha", "Gmail", "Nombre", "Comercio", "Teléfono", "Rubro", "Estado", "Revisó", "A qué se dedica", "Qué quiere resolver", "Su problema"]);
    if (filas_(bo, CFG.TAB_ALTAS).some(a => norm_(a["Gmail"]) === g && /pendiente/i.test(a["Estado"]))) {
      cache.put("alta_" + g, "1", 600);
      return { ok: true, status: "PENDIENTE_ALTA" };
    }
    const d = {
      nombre: limpio_(p.nombre), comercio: limpio_(p.comercio),
      telefono: limpio_(p.telefono), rubro: limpio_(p.rubro) || "Sin indicar",
      actividad: limpio_(p.actividad), problemas: largo_(p.problemas, 400), detalle: largo_(p.detalle, 800)
    };
    hoja.appendRow([new Date(), g, d.nombre, d.comercio, d.telefono, d.rubro, "Pendiente", "", d.actividad, d.problemas, d.detalle]);
    cache.put("alta_" + g, "1", 600);

    const para = CFG.MAIL_SOCIOS || filas_(bo, "Usuarios")
      .filter(u => /administrador/i.test(u["Rol"]) && activo_(u["Estado"]))
      .map(u => String(u["Gmail"]).trim()).filter(Boolean).join(",");
    if (para) {
      MailApp.sendEmail({
        to: para, name: "Netto",
        subject: "Nueva pyme en Netto: " + (d.comercio || g),
        body: "Una pyme completó el registro en Netto y espera el alta:\n\n" +
          "Comercio: " + (d.comercio || "-") + "\nContacto: " + (d.nombre || "-") +
          "\nGmail: " + g + "\nTeléfono: " + (d.telefono || "-") + "\nRubro: " + d.rubro +
          "\nA qué se dedica: " + (d.actividad || "-") + "\nQué quiere resolver: " + (d.problemas || "-") +
          "\nSu problema, con sus palabras: " + (d.detalle || "-") +
          "\n\nPara darla de alta: backoffice > Altas pendientes > Aprobar. Se crea su burbuja con planilla y módulos," +
          " y Netto le manda el mail de bienvenida.\n" + CFG.BACKOFFICE_URL +
          "\n\nAviso automático de Netto."
      });
    }
    return { ok: true, status: "PENDIENTE_ALTA" };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- utilidades ---------- */
function filas_(ss, nombre) {
  const h = ss.getSheetByName(nombre);
  if (!h || h.getLastRow() < 2) return [];
  const v = h.getDataRange().getValues();
  const cab = v[0].map(x => String(x).trim());
  return v.slice(1).map(r => { const o = {}; cab.forEach((k, i) => { if (k) o[k] = r[i]; }); return o; });
}
function hoja_(ss, nombre, cab) {
  let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.appendRow(cab); h.setFrozenRows(1); }
  return h;
}
function norm_(s) { return String(s || "").toLowerCase().trim(); }
function activo_(s) { const t = String(s || "").trim(); return !t || /^activ/i.test(t); }
function lista_(s) { return String(s || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean); }
function json_(s) { try { return s ? JSON.parse(s) : {}; } catch (e) { return {}; } }
function idPlanilla_(s) {
  s = String(s || "").trim();
  const m = s.match(/\/d\/([\w-]{20,})/);
  return m ? m[1] : (/^[\w-]{30,}$/.test(s) ? s : "");
}
// Evita fórmulas inyectadas (=, +, -, @) y textos larguísimos
function limpio_(s) {
  s = String(s || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 120);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}
// Texto largo (problema contado por el cliente): sin fórmulas, cortado a n caracteres
function largo_(s, n) {
  s = String(s || "").replace(/\t+/g, " ").trim().slice(0, n);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/* ---------- burbuja nueva: planilla + módulos (lo pide el backoffice al aprobar un alta) ---------- */
function preparar_(quien, id) {
  const bo = SpreadsheetApp.openById(CFG.BACKOFFICE_ID);
  const esSocio = filas_(bo, "Usuarios").some(u =>
    norm_(u["Gmail"]) === quien.gmail && /administrador/i.test(u["Rol"]) && activo_(u["Estado"]));
  if (!esSocio) return { ok: false, error: "SOLO_SOCIOS" };
  if (!/^C\d{3,}$/.test(id)) return { ok: false, error: "CLIENTE_INVALIDO" };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, error: "OCUPADO_REINTENTAR" };
  try {
    const h = bo.getSheetByName("Clientes");
    const v = h.getDataRange().getValues(), cab = v[0].map(x => String(x).trim());
    const col = k => cab.indexOf(k);
    const iId = col("ID"), iPl = col("Planilla (link)"), iMod = col("Módulos"), iNom = col("Nombre");
    if (iId < 0 || iPl < 0 || iMod < 0) return { ok: false, error: "FALTAN_COLUMNAS" };
    const f = v.findIndex((r, i) => i > 0 && String(r[iId]).trim().toUpperCase() === id);
    if (f < 0) return { ok: false, error: "SIN_CLIENTE" };
    let url = String(v[f][iPl] || "").trim(), creada = false;
    if (!idPlanilla_(url)) {
      const nombre = String(v[f][iNom] || id).trim();
      const ss = SpreadsheetApp.create("Netto · " + nombre + " (" + id + ")");
      ss.setSpreadsheetLocale("es_AR");
      ss.setSpreadsheetTimeZone("America/Argentina/Buenos_Aires");
      const primera = ss.getSheets()[0];
      Object.keys(CFG.PLANTILLA).forEach((t, i) => {
        const s = i === 0 ? primera.setName(t) : ss.insertSheet(t);
        const c = CFG.PLANTILLA[t];
        s.getRange(1, 1, 1, c.length).setValues([c]).setFontWeight("bold");
        s.setFrozenRows(1);
        (CFG.FECHAS[t] || []).forEach(n => s.getRange(2, n, s.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy"));
      });
      // Moverla a la carpeta compartida necesita el permiso de Drive; si todavía no se dio, queda en el Drive de Maxi
      try { DriveApp.getFileById(ss.getId()).moveTo(DriveApp.getFolderById(CFG.CARPETA_PLANILLAS)); }
      catch (err) { console.warn("No se pudo mover la planilla a la carpeta: " + err); }
      // Que la vean y editen los socios (Administradores activos), esté donde esté
      filas_(bo, "Usuarios").filter(u => /administrador/i.test(u["Rol"]) && activo_(u["Estado"]))
        .map(u => String(u["Gmail"]).trim()).filter(Boolean)
        .forEach(g => { try { ss.addEditor(g); } catch (err) { console.warn("No se pudo compartir con " + g + ": " + err); } });
      url = ss.getUrl();
      h.getRange(f + 1, iPl + 1).setValue(url);
      creada = true;
    }
    if (!String(v[f][iMod] || "").trim()) h.getRange(f + 1, iMod + 1).setValue(CFG.MODULOS_NUEVA);
    return { ok: true, url: url, creada: creada };
  } finally {
    lock.releaseLock();
  }
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* Prueba manual desde el editor (Ejecutar > probar): muestra la burbuja de quien ejecuta. */
function probar() {
  Logger.log(JSON.stringify(resolver_({ gmail: Session.getActiveUser().getEmail().toLowerCase() }, ""), null, 2));
}
