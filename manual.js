/* ===== Manual de uso de Netto (lo lee el chat) =====
   Cada tema explica una función de la app. El chat lo usa para contestar preguntas como
   "¿cómo cargo un pago?", "¿dónde veo lo que me deben?" o "¿cómo instalo la app?".

   REGLA PARA TODOS LOS AGENTES Y SOCIOS: si un cambio agrega, saca o modifica algo que el cliente ve
   o usa en la app, en el MISMO pull request se actualiza este archivo (agregar, cambiar o borrar el tema).
   Un control automático de GitHub ("Manual del chat al día") avisa si index.html cambió y este archivo no.
   Si el cambio no toca nada que el cliente use (arreglo interno, estilos), escribir [manual: sin cambios]
   en la descripción del pull request.

   Cada tema:
     t = título del tema (único)
     c = palabras o frases con las que el cliente lo puede preguntar, separadas por coma
     r = respuesta, en castellano rioplatense, corta y paso a paso
     s = (opcional) preguntas sugeridas para seguir
   Los temas también arman la guía del chat («¿Cómo se usa la app?»): elegís una sección y después el tema. Cada
   en("grupo",[...]) es una sección de esa guía (nombres y orden en GRUPOS). Un tema nuevo va adentro del grupo que
   le corresponde y aparece solo.
   Orden de prioridad del chat: 1) lo que los socios cargan en la pestaña "Agente" de cada cliente,
   2) este manual, 3) los números del comercio, 4) si no sabe, la pregunta va a los socios. */
(function(raiz){
/* Secciones de la guía del chat, en el orden en que se ven. ir = sección de la app a la que lleva; mod = módulo que tiene que estar prendido */
const GRUPOS=[
{id:"app",t:"Primeros pasos",d:"Las secciones, instalar la app, volver atrás y qué hacer si algo falla"},
{id:"inicio",t:"Inicio",d:"Lo que tenés para hacer hoy",ir:"inicio",mod:"inicio"},
{id:"trabajos",t:"Trabajos",d:"Cargar pedidos, cambiarles el estado y cobrarlos",ir:"trabajos",mod:"trabajos"},
{id:"plata",t:"Movimientos",d:"La plata que entra y la que sale",ir:"plata",mod:"plata"},
{id:"pagos",t:"Pagos",d:"Impuestos, gastos fijos, cuotas y cheques por pagar",ir:"pagos",mod:"pagos"},
{id:"clientes",t:"Clientes",d:"Tu lista de clientes y lo que te deben",ir:"clientes",mod:"clientes"},
{id:"mensajes",t:"Mensajes",d:"Las respuestas de los socios de Netto",ir:"mensajes",mod:"mensajes"},
{id:"tablero",t:"Tablero",d:"Cómo te fue en el período que elijas, con Excel",ir:"tablero",mod:"tablero"},
{id:"rapida",t:"Carga rápida",d:"Dictar lo del día o sacarle una foto a una factura",mod:"chat"},
{id:"chat",t:"El chat",d:"Preguntarle por tus números y anotar cosas hablando",mod:"chat"},
{id:"perfil",t:"Perfil y equipo",d:"Tus datos y las personas que usan la app con vos"},
{id:"entrar",t:"Entrar y registrarse",d:"Entrar con Google, el alta y cerrar sesión"}];
const en=(g,L)=>L.map(e=>Object.assign(e,{g}));
const MANUAL=[].concat(
/* --- Entrar y registrarse --- */
en("entrar",[
{t:"Entrar a Netto",c:"entrar, ingresar, iniciar sesion, login, loguearme, acceder, entrar con google, no puedo entrar, como entro",
 r:"Para entrar a Netto:\n1. Abrí la app y tocá «Entrar con Google».\n2. Elegí el Gmail de tu comercio (el mismo con el que te diste de alta).\n3. Listo: se abre tu espacio con los datos de tu comercio.\nSi aparece «Falta entrar con Google», volvé a tocar ese botón."},
{t:"Registrarse en Netto",c:"registrarme, registro, finalizar registro, darme de alta, alta, crear cuenta, suscribirme, empezar a usar",
 r:"Para darte de alta:\n1. Entrá con Google con el Gmail de tu comercio.\n2. Tocá «Finalizar registro» (arriba).\n3. Completá el nombre del comercio, tu nombre y apellido, el teléfono, a qué se dedica el comercio y qué te gustaría resolver primero.\n4. Tocá «Finalizar registro».\nUn socio de Netto revisa tu alta y prepara tu espacio. Cuando te avisen, volvé a entrar con el mismo Gmail."},
{t:"Alta en revisión",c:"alta en revision, en revision, cuando me habilitan, espacio se esta preparando, falta que un socio, sin burbuja, todavia no puedo usar",
 r:"Si ves «Alta en revisión» o «Tu espacio se está preparando», los socios de Netto todavía están armando tu espacio (tu planilla). No tenés que hacer nada: cuando esté listo te avisan, y volvés a entrar con el mismo Gmail tocando «Ya me avisaron: volver a entrar» o «Probar de nuevo»."},
{t:"Sesión vencida o se cerró sola",c:"sesion vencida, se vencio, me saca, me deslogueo, dura una hora, volver a entrar, needs reauth, se cerro la sesion",
 r:"Por seguridad, el ingreso con Google dura 1 hora. Cuando volvés a abrir la app, entra sola de nuevo con tu Gmail. Si Google te pide elegir la cuenta, la app te muestra «Entrar con Google»: tocalo, elegí tu Gmail y seguís donde estabas. Si estabas guardando algo, volvé a tocar «Guardar»."},
{t:"Cerrar sesión o cambiar de Gmail",c:"cerrar sesion, salir, desloguear, otro gmail, cambiar de cuenta, usar otro gmail, otra cuenta",
 r:"Para salir tocá «Cerrar sesión»: abrí el menú (☰, arriba a la izquierda) y está al final. Para entrar con otro Gmail, cerrá sesión y volvé a tocar «Entrar con Google» eligiendo la otra cuenta. En la pantalla de registro también está el botón «Usar otro Gmail»."},
{t:"Qué es una burbuja",c:"burbuja, que es la burbuja, mi burbuja, entrando a tu burbuja, espacio",
 r:"La «burbuja» es tu espacio en Netto: tu planilla, tus secciones y tus permisos. Cada comercio tiene la suya y nadie más ve tus datos, salvo los socios de Netto que te asesoran."},
]),

/* --- La app en general --- */
en("app",[
{t:"Instalar la app",c:"instalar, descargar la app, bajar la app, app en el celular, aplicacion, icono, acceso directo, pantalla de inicio, iphone, android",
 r:"Netto se instala como una app más:\n• Android o computadora: abrí el menú (☰, arriba a la izquierda), tocá «Instalar app» y aceptá.\n• iPhone: abrí Netto en Safari, tocá Compartir (el cuadrado con la flecha) y después «Agregar a inicio».\nNo hace falta buscarla en ninguna tienda de aplicaciones."},
{t:"Actualizaciones de la app",c:"actualizar la app, version nueva, novedades, se recargo sola, version",
 r:"Netto se actualiza sola: cuando hay una versión nueva, al abrir la app se recarga (salvo que estés escribiendo algo). No tenés que descargar nada. La versión que usás figura al final del menú (☰), debajo de «Cerrar sesión»."},
{t:"Actualizar saldos",c:"actualizar saldos, actualizar, refrescar, recargar, no se ven los cambios, no aparece lo que cargue, datos viejos",
 r:"Los datos se actualizan solos cada pocos minutos. Si querés verlos al instante, tocá «Actualizar saldos» (arriba). Arriba de todo figura la hora de la última lectura de tu planilla."},
{t:"No me deja guardar o da error",c:"no me deja guardar, no se guarda, no guarda, error al guardar, no se pudo guardar, la planilla cambio, google no respondio, rechazo el cambio, no se pudo leer, falla, anda mal",
 r:"Si algo no se guarda o no carga:\n• «Tu sesión de Google venció»: tocá «Entrar con Google» y volvé a «Guardar».\n• «La planilla cambió mientras tanto»: tocá «Actualizar saldos» y probá de nuevo.\n• «Google no respondió»: puede que se haya guardado igual. Tocá «Actualizar saldos» antes de reintentar, así no queda repetido.\n• Si sigue, contame qué mensaje te aparece y se lo paso a los socios de Netto."},
{t:"Dónde se guardan mis datos",c:"donde se guardan, mis datos, planilla, google sheets, privacidad, seguridad, quien ve mis datos, confidencial, ley 25326",
 r:"Todo lo que cargás queda en la planilla de Google de tu comercio. Netto lee y escribe ahí con tu ingreso de Google. Tus datos son solo tuyos y de los socios de Netto que te asesoran (Ley 25.326). Las fotos de facturas se leen en tu teléfono y no se guardan en ningún lado."},
{t:"Secciones de la app",c:"secciones, menu, menu lateral, hamburguesa, pestañas, barra de abajo, donde estan las secciones, para que sirve cada seccion, partes de la app, como se usa la app",
 r:"Las secciones están en el menú (☰, arriba a la izquierda): ahí están tu perfil, las secciones, «Instalar app» y «Cerrar sesión».\n• Inicio: lo que tenés para hacer hoy.\n• Trabajos: los pedidos de tus clientes, por estado.\n• Movimientos: la plata que entró y salió.\n• Pagos: impuestos, planes de pago, gastos fijos y cheques por vencer.\n• Clientes: tu lista de clientes y lo que te deben.\n• Mensajes: las respuestas de los socios de Netto a lo que el chat no supo responder.\n• Tablero: cómo te fue en cualquier período, con Excel.\nSegún tu comercio, algunas secciones pueden tener otro nombre o no estar.",
 s:["¿Qué muestra el Inicio?","¿Cómo uso el Tablero?"]},
{t:"Guía de uso en el chat",c:"instrucciones de uso, explicacion de cada funcion, aprender a usar la app, paso a paso de cada funcion",
 r:"En este chat te explico cada función de la app:\n1. Tocá «¿Cómo se usa la app?» o escribí «ayuda».\n2. Elegí la sección y después el tema.\nTambién me lo podés preguntar directo, por ejemplo «¿cómo cargo un cheque?».",
 s:["¿Cómo se usa la app?"]},
{t:"No veo una sección",c:"no veo, no aparece la seccion, falta una seccion, desaparecio, no tengo movimientos, no tengo obligaciones, oculta",
 r:"Las secciones que ves dependen de lo que tiene activado tu comercio y de tus permisos. Si entrás como operador, el dueño elige qué podés ver. Si sos el dueño y te falta algo, pedíselo a los socios de Netto."},
{t:"Volver atrás o salir de una pantalla",c:"volver, volver atras, ir para atras, salir de una pantalla, como salgo, como vuelvo, boton volver, cerrar ventana, regresar, pantalla anterior",
 r:"Arriba de cada pantalla tenés el botón «← Volver».\n• En una sección te dice a dónde vas, por ejemplo «Volver a Inicio».\n• En un concepto del Tablero (Clientes, Gastos), te lleva al resumen.\n• En una ficha o un formulario, te lleva a lo que estabas viendo antes.\n• En el celular, el chat también tiene «Volver» arriba.\nEl «atrás» del teléfono o del navegador hace lo mismo. Si escribiste algo y no lo guardaste, te avisa antes: tocá Volver otra vez para salir sin guardar."},
{t:"Indicadores de arriba",c:"indicadores, panel de arriba, saldo del mes, cuentas por cobrar, proximos vencimientos, numeros de arriba, kpi",
 r:"Arriba, cada sección muestra sus 3 indicadores:\n• Inicio: Saldo del mes, Me deben y Próximos vencimientos (de hoy a 7 días).\n• Trabajos: Me deben, En curso y Atrasados.\n• Movimientos: Entró, Salió y Saldo (con el margen) del período elegido.\n• Pagos: Pendientes, Próximos vencimientos y Vencidas.\n• Clientes: Me deben, Mayor deuda y Con trabajos este mes.\nTocá cualquiera y te lleva a su sección."},
{t:"Apariencia y modo oscuro",c:"modo oscuro, tema oscuro, fondo blanco, colores, apariencia, cambiar el color, oscuro",
 r:"Abrí el menú (☰, arriba a la izquierda), tocá el nombre de tu comercio y en «Apariencia» elegí Automático (como tu teléfono), Fondo blanco u Oscuro. Se aplica al instante y queda guardado en ese dispositivo."},
]),

/* --- Inicio y Tablero --- */
en("inicio",[
{t:"Inicio y para hacer hoy",c:"inicio, para hacer hoy, pendientes del dia, que tengo que hacer, pantalla principal, tareas",
 r:"En Inicio, «Para hacer hoy» te junta lo urgente:\n• Trabajos atrasados.\n• Trabajos listos para avisarle al cliente.\n• Trabajos entregados que falta cobrar.\n• Pagos que vencen en 3 días o menos (o ya vencidos).\nTocá cada uno para resolverlo. Más abajo ves los pagos que vencen, quién te debe y qué vendiste más."},
]),
en("tablero",[
{t:"Ver los mejores y peores clientes en el Tablero",c:"mejores clientes, peores clientes, ranking de clientes, cliente que mas compra, cliente que menos compra, clientes que dejan ganancia, clientes que mas deben",
 r:"1. Andá a Tablero y tocá «Clientes».\n2. Elegí «Los mejores», «Los peores» o «Todos».\n3. En «Según» elegí el criterio: lo que compran, la ganancia que dejan o lo que deben.\nTocá un cliente para ver qué te compró, o el título de una columna para ordenar la tabla. La ganancia sale de los materiales y terceros que cargás en cada trabajo."},
{t:"Ver la composición de los gastos en el Tablero",c:"composicion de gastos, porcentaje de gastos, que servicios pago, servicios que estoy pagando, gastos fijos, gasto que mas pesa, a que proveedor le pago mas",
 r:"1. Andá a Tablero y tocá «Gastos y servicios».\n2. La tabla muestra cada tipo de gasto con su importe y su porcentaje del total. Tocá uno para ver a quién le pagaste.\n3. En «Agrupar por» podés verlos por proveedor o servicio, o por medio de pago.\nAbajo están los servicios y gastos fijos que pagás todos los meses: salen de los Pagos cargados como pago «Fijo»."},
{t:"Usar el Tablero",c:"tablero, dashboard, resumen, como me fue, estadisticas, graficos, reportes, informe, analisis",
 r:"El Tablero muestra cómo te fue en el período que elijas:\n1. Elegí arriba Año y Mes, o tocá «Rango de fechas».\n2. Arriba tenés una frase que resume el período: cuánto te quedó o perdiste, cuánto te deben y cuánto tenés por pagar. Si elegiste un mes, lo compara con el anterior.\n3. Abajo: cuánto entró y salió cada mes (arriba de cada mes, lo que te quedó), en qué se fue la plata, qué vendiste, tus mejores clientes y cómo te pagaron.\n4. Con los botones de arriba ves un solo tema en detalle: Clientes, Gastos y servicios, Ventas, Cobros u Pagos.\nTambién me lo podés preguntar acá: «¿cómo me fue en noviembre?».",
 s:["¿Cómo descargo el Excel?","¿Cómo me fue este mes?"]},
{t:"Descargar Excel",c:"excel, descargar, exportar, bajar, informe en excel, planilla excel, reporte, xlsx, contador",
 r:"Para bajar el Excel:\n1. Andá a Tablero.\n2. Elegí el período (Año, Mes o Rango de fechas).\n3. Tocá «Descargar Excel».\nTrae un resumen con los números y el detalle de gastos por concepto, ventas por servicio, movimientos, trabajos, pagos y clientes de ese período. También me lo podés pedir acá: «pasame el Excel de noviembre»."},
{t:"Filtrar por fecha",c:"filtrar, filtro, por fecha, por mes, por año, rango de fechas, ver todo, periodo, desde hasta",
 r:"En Tablero, Movimientos, Trabajos y Pagos podés filtrar:\n• Elegí Año y Mes, o\n• Tocá «Rango de fechas» y poné Desde y Hasta.\n• «Ver todo» saca el filtro.\nMovimientos filtra por la fecha del movimiento, Trabajos por la fecha de carga y Pagos por el vencimiento."},
]),

/* --- Carga rápida --- */
en("rapida",[
{t:"Contar lo del día",c:"contar lo del dia, dictar, dictado, voz, hablar, microfono, cargar varios, resumen del dia, cargar rapido",
 r:"Para cargar todo el día de una:\n1. Abrí este chat.\n2. Escribí o dictá con el micrófono, por ejemplo: «Vendí 380 mil en efectivo, pagué 90 mil de harina por transferencia».\n3. Te muestro una tarjeta por cada movimiento: revisala y corregí lo que haga falta.\n4. Confirmá cada una.\nNada se guarda sin que lo revises."},
{t:"El micrófono no anda",c:"microfono no anda, no funciona el microfono, no me escucha, no dicta, dictado no funciona, no graba, permiso microfono, microfono bloqueado",
 r:"La primera vez que tocás el micrófono, el navegador te pregunta si Netto puede usarlo: tocá «Permitir». Si el micrófono no te escucha:\n• En la compu: tocá el candado al lado de la dirección, en Micrófono elegí «Permitir» y probá de nuevo. Dictar anda en Chrome y en Edge.\n• En iPhone: fijate en Ajustes › Safari › Micrófono que esté en «Permitir» y que el dictado esté prendido (Ajustes › General › Teclado › Activar dictado). Si el dictado de Safari no responde, Netto usa el micrófono del teclado. Tocá donde se escribe, después el 🎤 de abajo a la derecha, y hablá. Si no ves ese 🎤: Ajustes › General › Teclado › Activar dictado.\n• En Android: tocá donde se escribe y usá el 🎤 del teclado.\nSiempre podés escribirlo."},
{t:"Foto de factura",c:"foto, factura, qr, codigo qr, arca, afip, escanear, camara, sacar foto, comprobante",
 r:"Para cargar una factura con una foto:\n1. Tocá la cámara 📷 de este chat.\n2. Sacale una foto con el código QR de ARCA bien visible, derecho y con buena luz.\n3. Netto lee el tipo, número, CUIT, fecha e importe.\n4. Elegí si compraste (sale plata) o vendiste (entra plata), revisá y tocá «Guardar».\nLa foto se lee en tu teléfono y no se guarda en ningún lado. Si la factura no tiene QR, cargala a mano."},
]),

/* --- Plata: movimientos --- */
en("plata",[
{t:"Cargar un cobro o ingreso",c:"cargar cobro, cobrar, registrar cobro, ingreso, entro plata, me pagaron, cargar venta, venta, seña, adelanto, anticipo",
 r:"Para cargar plata que entró:\n1. En Movimientos tocá «＋ Entró plata».\n2. Elegí el motivo: Seña, Cobro de trabajo u Otro ingreso.\n3. Poné el importe y el medio de pago.\n4. Si es de un trabajo, elegilo en «Trabajo»: así baja lo que te debe ese cliente.\n5. Revisá la fecha y tocá «Guardar».\nO contámelo acá: «cobré 50.000 a Juan por transferencia».",
 s:["¿Cómo cobro un trabajo?","¿Cómo cargo un gasto?"]},
{t:"Cargar un gasto",c:"cargar gasto, gasto, egreso, salio plata, pague, compre, registrar gasto, compra, proveedor, pague algo",
 r:"Para cargar plata que salió:\n1. En Movimientos tocá «＋ Salió plata».\n2. Elegí el motivo: Papel e insumos, Tercerizados, Alquiler, Servicios, Impuestos, Sueldos, Mantenimiento, Retiro del dueño u Otros gastos.\n3. Poné el importe, el medio de pago y a quién le pagaste.\n4. Revisá la fecha y tocá «Guardar».\nO contámelo acá: «pagué 30 mil de luz».\nSi es un pago que vence más adelante (impuesto, cuota, cheque), cargalo en Pagos.",
 s:["¿Cómo cargo un pago a vencer?","¿Qué es el retiro del dueño?"]},
{t:"Medios de pago",c:"medio de pago, medios de pago, efectivo, transferencia, mercado pago, tarjeta, cuenta corriente, echeq, cheque, forma de pago",
 r:"Al cargar un movimiento elegís el medio de pago: Efectivo, Transferencia, Mercado Pago, Tarjeta, Cuenta corriente, Echeq o Cheque. Después, en el Tablero, «Cobros» te muestra cuánto entró por cada medio."},
{t:"Retiro del dueño",c:"retiro del dueño, retiro, sacar plata para mi, gastos personales, plata personal, sueldo del dueño, mezclo la plata",
 r:"Cuando sacás plata del negocio para vos, cargala como gasto con el motivo «Retiro del dueño». Así no se mezcla con los gastos del comercio y ves cuánto retirás por mes. Consejo: fijate un monto mensual y respetalo."},
{t:"Ver movimientos",c:"movimientos, ver movimientos, caja, plata, historial, lo que entro y salio, saldo de caja, listado",
 r:"En Movimientos ves cada entrada (verde) y salida (rojo) con fecha, quién, medio de pago y trabajo. Arriba tenés Entró, Salió y Quedó del período elegido (arranca en el mes actual). Al pie figura el saldo de caja total, sin el saldo inicial."},
{t:"Corregir o borrar un movimiento",c:"borrar movimiento, eliminar, corregir, me equivoque, editar movimiento, anular, cargue mal, duplicado, modificar movimiento",
 r:"En Movimientos tocá el movimiento:\n• «Editar»: cambiá la fecha, el motivo, el importe, el medio o a quién, y tocá «Guardar».\n• «Borrar»: tocá «Borrar» y después «Sí, borrar este movimiento». Se borra de la planilla y no se puede deshacer desde la app.\nLo pueden hacer el dueño y los socios de Netto; los operadores no."},
]),

/* --- Trabajos --- */
en("trabajos",[
{t:"Cargar un trabajo",c:"cargar trabajo, nuevo trabajo, pedido, encargo, orden, presupuesto, agregar trabajo, registrar pedido",
 r:"Para cargar un trabajo:\n1. En Trabajos tocá «＋ Nuevo trabajo».\n2. Poné el cliente (si es nuevo, se agrega solo a Clientes).\n3. Elegí el servicio (las opciones son las de tu rubro), y completá descripción, cantidad y precio.\n4. Poné para cuándo lo prometiste y el estado (arranca en Presupuestado).\n5. Opcional: lo que gastaste en materiales y lo que pagaste a terceros.\n6. Tocá «Guardar».\nO contámelo acá: «me encargaron 500 tarjetas para Tanza por 40.000».",
 s:["¿Cómo cambio el estado de un trabajo?","¿Cómo cobro un trabajo?"]},
{t:"Estados de un trabajo",c:"estado, estados, cambiar estado, presupuestado, en produccion, en maquina, en proceso, listo para retirar, terminado, entregado, empezar, pasar de estado",
 r:"Un trabajo pasa por: Presupuesto → En proceso → Terminado → Entregado.\nPara avanzarlo, en Trabajos tocá el trabajo y después «Empezar», «Terminado» o «Entregado». También me lo podés contar: «entregué el pedido del bar», «el pedido de Ana ya está listo» o «Marta aceptó el presupuesto»; te pregunto y lo marco. Los presupuestos no cuentan como venta hasta que pasan a En proceso."},
{t:"Editar un trabajo",c:"editar trabajo, modificar trabajo, cambiar precio, corregir trabajo, cambiar fecha de entrega",
 r:"En Trabajos tocá el trabajo y después «Editar». Cambiá lo que necesites (cliente, servicio, precio, fecha, estado, costos o notas) y tocá «Guardar»."},
{t:"Cancelar un trabajo",c:"cancelar trabajo, anular trabajo, borrar trabajo, eliminar trabajo, se cayo el pedido",
 r:"En Trabajos tocá el trabajo, después «Cancelar trabajo» y tocá de nuevo para confirmar. O decime «cancelá el pedido de Ana» y te pregunto antes de hacerlo. Los cancelados no cuentan como venta ni como deuda, y quedan listados al pie de Trabajos por si necesitás verlos."},
{t:"Cobrar un trabajo",c:"cobrar trabajo, cobro de trabajo, saldo del trabajo, falta cobrar, pagar trabajo, cliente me pago, registrar pago del cliente",
 r:"Para cobrar un trabajo:\n1. En Trabajos tocá el trabajo.\n2. Tocá «Cobrar»: se abre el cobro con el cliente y el saldo ya puestos.\n3. Ajustá el importe si te pagó una parte, elegí el medio de pago y tocá «Guardar».\nLo que te debe ese cliente baja al instante."},
{t:"Avisar al cliente por WhatsApp",c:"avisar al cliente, whatsapp, mandar mensaje, trabajo listo, avisarle, notificar al cliente",
 r:"Cuando un trabajo está «Terminado», tocalo y después «Avisar al cliente»: se abre WhatsApp con el mensaje armado (incluye el saldo si falta cobrar). Para eso el cliente tiene que tener su WhatsApp cargado en Clientes."},
{t:"Trabajo atrasado",c:"atrasado, atraso, demorado, vencio la entrega, rojo, se paso la fecha",
 r:"Un trabajo figura «Atrasado» (en rojo) cuando la fecha que le prometiste al cliente ya pasó y todavía está En proceso o Terminado. Aparece primero en Inicio. Para sacarlo, entregalo o cambiale la fecha con «Editar»."},
{t:"Ganancia de un trabajo",c:"ganancia del trabajo, me queda, margen del trabajo, cuanto gano, costo, materiales, tercerizado, rentabilidad",
 r:"Al abrir un trabajo, «Me queda» te muestra el precio menos lo que gastaste en materiales y lo que pagaste a terceros, con el porcentaje. Para que sea real, cargá esos costos en «Editar»."},
{t:"Lo que me deben",c:"me deben, deudas de clientes, cuentas por cobrar, saldo, quien me debe, deudores, cobranzas",
 r:"Lo que te deben sale de tus trabajos confirmados: precio menos lo que ya cobraste de cada uno. Lo ves arriba y en Inicio («Me deben») y en Clientes. También me podés preguntar «¿cuánto me deben?»."},
 ]),

/* --- Pagos (antes Obligaciones) --- */
en("pagos",[
{t:"Cargar un pago a vencer",c:"cargar obligacion, pago a vencer, vencimiento, impuesto, iva, ingresos brutos, monotributo, cargar impuesto, nueva obligacion, agendar pago",
 r:"Para cargar un pago a vencer:\n1. En Pagos tocá «＋ Nuevo pago».\n2. En «¿Qué es?» elegí «Pago o impuesto».\n3. Escribí qué hay que pagar (ej.: «IVA noviembre»), el organismo, el vencimiento y el monto.\n4. Elegí si es Eventual (una vez) o Fijo (todos los meses).\n5. Tocá «Guardar».\nO contámelo acá: «el 20/12 vence el IVA, 80.000».",
 s:["¿Cómo cargo un plan de pagos?","¿Cómo marco un pago como pagado?"]},
{t:"Pagos fijos todos los meses",c:"pago fijo, gasto fijo, todos los meses, mensual, alquiler, cuota mensual, servicio mensual, recurrente, repetir",
 r:"Para un pago que se repite (alquiler, servicio, cuota):\n1. Cargá el pago y elegí «Fijo».\n2. En «¿Hasta cuándo?» elegí «Siempre».\nCada vez que lo marques pagado, Netto agenda solo el del mes siguiente."},
{t:"Plan de pagos en cuotas",c:"plan de pago, cuotas, plan de pagos, moratoria, financiacion, en cuotas, 12 cuotas",
 r:"Para un plan de pagos:\n1. Cargá el pago con el primer vencimiento y el monto de la cuota.\n2. Elegí «Fijo» y en «¿Hasta cuándo?» elegí «Cantidad de meses».\n3. Poné cuántas cuotas son (de 2 a 120).\nSe cargan todas de una vez, una por mes, numeradas («3 de 12»)."},
{t:"Cheques y echeqs emitidos",c:"cheque, echeq, cheque diferido, cheque emitido, di un cheque, cheque a cobrar, cheques por vencer",
 r:"Para los cheques o Echeqs que diste y todavía no se cobraron:\n1. En Pagos tocá «＋ Nuevo pago».\n2. En «¿Qué es?» elegí «Echeq» o «Cheque».\n3. Poné número, banco, a quién se lo diste, la fecha de cobro y el monto.\n4. Tocá «Guardar».\nCuando se cobre, marcalo «Ya lo pagué» y anotá la salida de plata."},
{t:"Marcar un pago como pagado",c:"ya lo pague, marcar pagado, pagado, pague el impuesto, saldar, cancelar deuda, registrar pago de impuesto",
 r:"En Pagos (o Inicio) tocá el pago y después «Ya lo pagué». Se abre la carga de la salida de plata: revisá el importe, la fecha y el medio de pago, y tocá «Guardar». Recién ahí figura «Pagado» en la misma tarjeta de ese pago, con la fecha y con qué lo pagaste (si no guardás, no cambia nada). Si un pago viejo no muestra esos datos, tocalo y cargalos en «Editar». Si era un pago fijo de todos los meses, se agenda solo el próximo y queda en la misma tarjeta.\nO decímelo acá: «ya pagué el IVA». Si pagaste una parte («le pagué 50 mil a la distribuidora»), te pregunto si seguís debiendo la diferencia y te la dejo anotada."},
{t:"Editar un pago",c:"editar obligacion, cambiar vencimiento, modificar pago, corregir impuesto, cambiar monto",
 r:"En Pagos tocá el pago y después «Editar». Cambiá lo que necesites y tocá «Guardar». Ojo: al editar un pago fijo se cambia solo ese mes; no se crean ni se borran los otros."},
{t:"Estados de los pagos",c:"vencido, vence pronto, en termino, colores de los pagos, semaforo",
 r:"En Pagos hay una sola tarjeta por concepto, con lo que falta pagar y lo ya pagado. Cada pago figura como:\n• Vencido: ya pasó la fecha y no lo marcaste pagado.\n• Vence pronto: vence en 3 días o menos.\n• En término: falta más.\n• Pagado: muestra la fecha y con qué lo pagaste. Los pagos anteriores se ven tocando «Ver pagos anteriores»."},
{t:"Avisos de vencimientos por mail",c:"recordatorio, recordatorios, aviso, avisos, mail, correo, que me avise, me avisan, avisame antes, aviso de vencimiento, recordar un pago, no me llega el aviso, no recibir avisos, dejar de recibir mails",
 r:"Netto te recuerda por mail los pagos que tenés cargados en Pagos:\n• Antes: 7, 3 y 1 día antes del vencimiento.\n• El mismo día.\n• Si se pasó: al día siguiente, a los 3 días y después una vez por semana, hasta los 30 días.\nLlega cerca de las 8 de la mañana al Gmail del dueño, desde nettopymes@gmail.com, con todos tus pagos en un solo mail. Si no lo ves, fijate en Spam.\nCuando pagues, tocá «Ya lo pagué» y no te lo recordamos más. Si no querés recibirlos, respondé ese mail.",
 s:["¿Cómo cargo un pago a vencer?","¿Cómo marco un pago como pagado?"]},
{t:"Agendar en Google Calendar",c:"calendar, google calendar, calendario, agenda, agendar, alarma, recordatorio en el celular",
 r:"Desde este chat puedo agendar en tu Google Calendar los vencimientos y cobros que me cuentes, con aviso. La primera vez tocá «Conectar Google Calendar» y dale permiso. Solo creo eventos: no leo tu agenda.",
 s:["Conectar Google Calendar"]},
]),

/* --- Clientes --- */
en("clientes",[
{t:"Cargar un cliente",c:"cargar cliente, nuevo cliente, agregar cliente, registrar cliente, alta de cliente",
 r:"Para cargar un cliente:\n1. En Clientes tocá «＋ Nuevo cliente».\n2. Poné el nombre, su WhatsApp y el tipo (Comercio, Empresa, Institución, Estado o Particular).\n3. Tocá «Guardar».\nSi cargás un trabajo con un cliente nuevo, se agrega solo."},
{t:"WhatsApp de un cliente",c:"whatsapp del cliente, numero del cliente, formato del telefono, 549, celular del cliente",
 r:"Escribí el WhatsApp del cliente como te salga, con la característica: «362 4123456», «0362 15 412-3456» o «+54 9 362…». Netto lo acomoda solo al formato de WhatsApp. Con eso podés escribirle desde Clientes y avisarle cuando su trabajo está listo."},
{t:"Ver clientes",c:"clientes, lista de clientes, mis clientes, cuanto compro, mejores clientes, historial del cliente",
 r:"En Clientes ves a cada cliente con lo que te debe (o «Al día»), cuántos trabajos te encargó, cuánto te compró y un acceso para escribirle por WhatsApp. Tus mejores y peores clientes por período están en el Tablero, en «Clientes»."},
]),

/* --- Mensajes, perfil y equipo --- */
en("mensajes",[
{t:"Mensajes de los socios",c:"mensajes, mensaje, respuesta de los socios, me respondieron, respuesta del contador, consulta, pregunta que no supo, bandeja, marcar como leido, leido, responder a los socios, contestar",
 r:"Cuando el chat no sabe algo, se lo pasa a los socios de Netto. Su respuesta te llega a Mensajes:\n1. Abrí el menú (☰, arriba a la izquierda) y tocá «Mensajes». Si hay mensajes nuevos, el ☰ tiene un punto rojo.\n2. Leé la respuesta y tocá «Marcar como leído» (o «Marcar todos como leídos»).\n3. Si querés agregar algo, tocá «Responder»: les llega a los socios y su respuesta vuelve a aparecer en Mensajes.\nAbajo, en «Esperando respuesta», ves lo que todavía no te contestaron.",
 s:["¿Qué podés hacer?"]},
]),
en("perfil",[
{t:"Mi perfil",c:"perfil, mis datos, datos del comercio, cambiar nombre, nombre del comercio, nombre del dueño, editar perfil",
 r:"Abrí el menú (☰, arriba a la izquierda) y tocá el nombre de tu comercio. Ahí ves y cambiás el nombre del dueño. El nombre del comercio lo cambian los socios de Netto. También tenés la apariencia y, si sos el dueño, los operadores."},
{t:"Cambiar Gmail o teléfono",c:"cambiar gmail, cambiar mail, cambiar correo, cambiar telefono, cambiar numero, solicitar edicion",
 r:"El Gmail y el teléfono identifican a tu comercio, por eso los cambia un socio de Netto:\n1. Abrí el menú (☰, arriba a la izquierda) y tocá el nombre de tu comercio.\n2. Tocá «Solicitar edición del Gmail o del teléfono».\n3. Elegí qué cambiar, escribí el dato nuevo y tocá «Enviar pedido».\nSe abre tu correo con el pedido listo: tocá Enviar."},
{t:"Teléfono sin validar",c:"telefono sin validar, validar telefono, validar numero, whatsapp de netto",
 r:"Tu teléfono queda «sin validar» hasta que escribas por primera vez al WhatsApp de Netto desde ese número. Ahí te pedimos tu Gmail y lo confirmamos."},
{t:"Operadores y empleados",c:"operador, operadores, empleado, empleados, equipo, sumar a alguien, dar acceso, otro usuario, permisos, compartir la app, mi socio",
 r:"Si sos el dueño, podés sumar a tu equipo:\n1. Abrí el menú (☰, arriba a la izquierda), tocá el nombre de tu comercio → «Ver y agregar operadores».\n2. Tocá «＋ Agregar operador».\n3. Poné su nombre y su Gmail, y tildá qué puede ver y usar (los montos y saldos solo si se lo das).\n4. Tocá «Agregar operador».\nEntra con su propio Gmail. Cuando quieras, lo editás o le quitás el acceso.",
 s:["¿Cómo le quito el acceso a un operador?"]},
{t:"Quitar acceso a un operador",c:"quitar acceso, sacar operador, borrar operador, eliminar empleado, dar de baja operador",
 r:"Tocá el nombre de tu comercio → «Ver y agregar operadores», buscá a la persona y tocá «Quitar acceso» (y de nuevo para confirmar). Deja de poder entrar al instante. Si después querés, tocá «Volver a darle acceso»."},
{t:"No veo los números",c:"no veo los numeros, no veo saldos, no tengo permiso, montos ocultos, sin permiso, no me muestra la plata",
 r:"Si entrás como operador, el dueño decide si ves los montos y saldos. Sin ese permiso no ves el Tablero ni los montos de Inicio, y solo aparecen las secciones que el dueño te prendió. Pedile que te tilde «Ver montos y saldos» en Operadores."},
]),

/* --- El chat --- */
en("chat",[
{t:"Anotar cosas desde el chat",c:"anotar desde el chat, cargar por chat, contarte, registrar por chat, decirte",
 r:"Contame lo que pasó con tus palabras y te muestro una tarjeta para que confirmes antes de guardar. Por ejemplo:\n• «Vendí hoy 150.000 a Tanza por transferencia»\n• «Pagué 30 mil de luz»\n• «El 20/12 vence el IVA, 80.000»\n• «Ya pagué el IVA»\n• «Juan me paga 50.000 el viernes»\n• «Ana me pidió 10 cajas de agua por 50 mil para el viernes»\n• «Todos los meses pago 25 mil de internet el día 5»\n• «Nuevo cliente: Tanza»\n• «Vendí 50 mil y gasté 20 mil» (una tarjeta por cada uno)\n• «Vendí 3 a 2500 cada una» (hago la cuenta)\nSi falta el importe, te lo pido. Revisá siempre la tarjeta: podés cambiar cualquier dato antes de guardar. Para guardar tiene que estar todo completo (por ejemplo, a quién le pagaste y con qué medio), así cada movimiento dice qué es."},
{t:"Fiado, préstamos y plata propia en el chat",c:"anotar fiado, le fie, se llevo fiado, prestamo, me prestaron, le preste, puse plata mia, aporte del dueño, saldo inicial, deposite en el banco, pasar plata",
 r:"Contámelo y lo anoto donde va:\n• Fiado: «le fié 8 mil a Rosa» queda como un pedido entregado y sin cobrar, así suma a lo que te deben.\n• Préstamos: «me prestaron 200 mil» o «le presté 10 mil a Juan».\n• Plata tuya: «puse 100 mil míos en la caja».\n• Saldo inicial: «arranqué la caja con 50 mil» (una sola vez, cuando empezás a usar Netto).\nSi pasaste plata del cajón al banco o a Mercado Pago no hace falta anotarlo: no es venta ni gasto."},
{t:"Enseñarle al chat con un Excel",c:"enseñarle, enseñar, entrenar, subir excel, lista de precios, precios, cargar precios, adjuntar, clip, que aprenda",
 r:"Podés enseñarme con un Excel o CSV:\n1. Armá una planilla con títulos en la primera fila. Puede ser una lista (Producto | Precio | Demora) o el modelo Tema | Palabras clave | Respuesta.\n2. En el chat tocá el clip 📎 y elegí el archivo.\n3. Te muestro qué voy a aprender y tocás «Sí, aprendelos».\nDesde ahí te contesto con esos datos."},
{t:"Memoria del chat",c:"memoria, que aprendiste, que sabes de mi, olvidate, acordate, borrar lo que aprendiste, enseñarte una palabra, cuando digo, apodo, me entendiste mal, eso no",
 r:"Aprendo de tu comercio mientras charlamos:\n• Si te entiendo mal, decime «no, eso no» y elegí lo correcto.\n• Enseñame palabras: «cuando digo la calle quiero decir lo que me deben».\n• Apodos de clientes: «a Juan le digo el Gallego».\n• Pedime que me acuerde algo: «acordate que…», o que lo olvide: «olvidate de…».\nPara ver lo que aprendí preguntame «¿qué sabés de mi negocio?»: ahí lo podés borrar de a uno o todo junto. Queda guardado en tu planilla (pestaña Memoria)."},
{t:"Historial de la charla",c:"historial, conversacion anterior, mensajes viejos, charla anterior, se borro el chat, lo que hablamos",
 r:"Al abrir el chat ves lo que hablamos en los últimos 7 días en ese teléfono (hasta 40 mensajes). Después se borra solo. Lo que anotaste sigue guardado en tu planilla."},
{t:"Comparar la caja real",c:"tengo en caja, plata en caja, arqueo, no me coincide la caja, cuanto deberia tener, me falta plata, me sobra plata",
 r:"Decime cuánta plata tenés de verdad, por ejemplo «tengo 250 mil en caja», y lo comparo con lo anotado. Si no coincide, te aviso si puede faltar anotar algún ingreso o algún gasto o retiro, y lo cargamos."},
{t:"Cuando el chat no sabe",c:"no sabes, no me respondes, no entendes, respuesta de un contador, hablar con un contador, hablar con una persona, socios de netto, contacto, consulta",
 r:"Si no te entiendo bien, te ofrezco las opciones más cercanas para que elijas, y me acuerdo de tu elección. Si igual no sé, le paso tu pregunta a los socios de Netto (contadores) y te la responden; esa respuesta queda guardada y la próxima vez te la doy yo. También podés tocar «Consultar a un socio» después de una pregunta. Si querés hablar con ellos directamente, escribí al WhatsApp de Netto o a nettopymes@gmail.com."},
{t:"Charlar con el chat",c:"charlar con el chat, como te hablo, dos preguntas juntas, varias preguntas juntas, usa el chat, uso el chat, usar el chat, funciona el chat, sirve el chat, que es el chat, hablar con el chat",
 r:"Hablame como le hablarías a una persona:\n• Podés hacerme dos preguntas juntas: «¿cuánto me deben y qué vence esta semana?».\n• Si te ofrezco algo, alcanza con «sí» o «no».\n• Te digo la fecha y la hora, y al abrir te cuento lo importante del día.\nSi una respuesta no era lo que buscabas, decime «no, eso no».",s:["¿Qué tengo para hoy?","¿Qué podés hacer?"]},
{t:"Preguntas del día a día en el chat",c:"preguntas del dia a dia, preguntas de todos los dias, que le puedo preguntar al chat, ejemplos de preguntas",
 r:"Preguntame como te salga y te contesto con lo que está cargado:\n• Clientes: «¿Ana me pagó?», «¿el pedido del bar ya está?», «¿le puedo fiar a Marta?», «¿Ana paga bien?». Alcanza con una parte del nombre si es de un solo cliente.\n• Pagos: «¿ya pagué el monotributo?», «¿qué pago primero?», «¿cuánto es la luz?».\n• Plata: «¿puedo sacar 50 mil?», «¿llego a fin de mes?», «¿cuánto hay en Mercado Pago?», «¿por qué estoy en rojo?».\n• Ventas: «¿cuánto hicimos ayer?», «¿estamos mejor que en noviembre?», «¿qué día vendí más?».\n• Gastos: «¿cuáles son mis gastos fijos?», «¿estoy gastando mucho en mercadería?», «si pago la luz, ¿cuánto me queda?».\n• Seguí el hilo: después de una lista, «¿cuánto suma todo eso?», «¿cuál es la más cara?», «¿y en enero?».\n• Olvidos: «¿se me pasó algo?».\nTe muestro la cuenta; la decisión es tuya.",s:["¿Se me pasó algo?","¿Qué pago primero?"]},
{t:"Hacer cuentas en el chat",c:"calculadora, hacer cuentas, calcular porcentajes, cuentas en el chat",
 r:"Te hago cuentas rápidas:\n• «el IVA de 100 mil» o «sacale el IVA a 121.000»\n• «el 15% de 200 mil»\n• «aumentale 10% a 5000» o «descontale 15% a 8000»\n• «cuánto es 1500 x 3 + 200»\nPara IVA del 10,5% decilo en la frase: «el IVA al 10,5 de 50 mil»."},
{t:"Consejos y dudas generales en el chat",c:"consejos del chat, dudas generales, preguntas generales, preguntarte como a un asesor",
 r:"Preguntame como a un asesor:\n• Consejos con tus números: «¿cómo vendo más?», «¿cómo le cobro a un cliente que no paga?», «¿cómo pongo precios?», «¿cómo ahorro?».\n• Cuentas de tu situación: «¿me alcanza para pagar lo que debo?», «si me pagan todo, ¿cuánto tendría?».\n• Conceptos en general: «¿qué es el monotributo?», «¿diferencia entre factura A y B?», «¿qué es el punto de equilibrio?».\nLo que depende de tu caso (qué categoría te toca, si te conviene cambiar de régimen, temas laborales) se lo paso a un socio de Netto."}
]));

const N=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/ñ/g,"n");
const VACIAS=new Set("que como para con por los las del una uno unos unas este esta esto ese esa eso hay tengo tiene tenes puedo podes puede hago hace hacer donde cuando cual cuales mis mas sin sobre ahi aca algo todo todos muy pero porque cuanto cuanta quiero necesito favor hola netto app veo ver mes ano dia hoy".split(" "));
/* Preguntas por los números del comercio ("¿cómo vengo?", "¿cuánto me deben?"): esas las contestan los números, no el manual */
const NUMEROS=/\b(como (vengo|vine|me fue|me va|estoy|ando|cerre)|cuanto|cuanta|cuantos|cuantas|quien me debe|quienes me deben|que vence|que se vence|que vendi|para que sirve|que hace|que (cosas )?(sabes|podes|sabe|puede) hacer|que me podes decir)\b/;
/* ("¿para qué sirve…?" lo contesta la intención "funciones" del chat, que muestra solo las secciones prendidas de ese cliente) */
/* Palabras que dicen "quiero saber cómo se usa": con estas, el manual gana a los números */
const INTENCION=/\b(como|donde|se puede|puedo|hago|hacer|para que|que es|que significa|sirve|no puedo|no me deja|no veo|no aparece|no encuentro|no anda|anda mal|no me escucha|no graba|error|ayuda|explica|paso a paso|funciona|manual|tutorial|ensen)/;
/* Sinónimos: cada palabra de la pregunta suma también la de su grupo */
const SIN=[["cobro","cobrar","cobre","cobranza","sena","adelanto","anticipo"],["gasto","egreso","salida","gaste","compre","compra"],["ingreso","entrada","venta","vendi","entro"],
  ["obligacion","vencimiento","vence","impuesto","cuota"],["trabajo","pedido","encargo","orden","presupuesto"],["borrar","eliminar","quitar","sacar","anular"],
  ["editar","modificar","cambiar","corregir","arreglar"],["cargar","agregar","anotar","registrar","ingresar","sumar","crear","poner"],["telefono","celular","numero","movil"],
  ["excel","descargar","exportar","bajar","xlsx"],["empleado","operador","equipo","colaborador","vendedor"],["instalar","aplicacion","icono"],["entrar","ingresar","login","loguear","acceder"]];
const GRUPO={};SIN.forEach(g=>g.forEach(w=>{GRUPO[w]=g[0]}));
const pals=s=>N(s).split(/[^a-z0-9]+/).filter(w=>w.length>2&&!VACIAS.has(w));
/* Dos palabras "son la misma" si coinciden, si comparten la raíz (cargo/cargar, cobro/cobrar) o si difieren en una letra (tipeo) */
function igual(a,b){if(a===b)return true;const n=Math.min(a.length,b.length);let p=0;while(p<n&&a[p]===b[p])p++;if(n>=4&&p>=4&&p>=n-2)return true;
  if(Math.abs(a.length-b.length)>1||n<5)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++}else{if(++d>1)return false;if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++}}}return d+(a.length-i)+(b.length-j)<=1}
function expandir(L){const out=L.slice();L.forEach(w=>{const g=Object.keys(GRUPO).find(k=>igual(k,w));if(g&&!out.includes(GRUPO[g]))out.push(GRUPO[g])});return out}
const IDX=MANUAL.map(e=>({e,claves:String(e.c).split(",").map(x=>expandir(pals(x))).filter(x=>x.length),titulo:expandir(pals(e.t))}));
/* Puntaje: la clave que mejor coincide, más la mitad de la segunda (si la pregunta toca dos claves del mismo tema, es más ese tema), más las palabras del título */
function puntaje(Q,x){
  const a=x.claves.map(k=>{const n=k.filter(w=>Q.some(q=>igual(q,w))).length;return n===k.length?k.length*3:n?n*2-1:0}).sort((p,q)=>q-p);
  return a[0]+(a[1]||0)/2+x.titulo.filter(w=>Q.some(q=>igual(q,w))).length}
function buscar(t){
  const q=N(t);if(!q.trim())return null;
  if(/\b(manual|temas de ayuda|guia de uso|todos los temas|indice)\b/.test(q))
    return{txt:"Estos son los temas del manual de Netto. Preguntame cualquiera:\n"+MANUAL.map(e=>"• "+e.t).join("\n"),pts:99,directa:true};
  const Q=expandir(pals(t));if(!Q.length)return null;
  let mejor=null,pts=0;IDX.forEach(x=>{const s=puntaje(Q,x);if(s>pts){pts=s;mejor=x.e}});
  if(!mejor||pts<3)return null;
  /* directa: la pregunta es claramente "cómo se usa" y coincide bien → el manual contesta antes que los números.
     Si no es directa, el chat la usa solo si nada más sirvió y el puntaje es alto (fuerte). */
  const intencion=INTENCION.test(q)&&!NUMEROS.test(q);
  return{txt:mejor.r,sug:mejor.s,tema:mejor.t,g:mejor.g,pts,directa:intencion&&pts>=4,fuerte:pts>=5}}
const API={MANUAL,GRUPOS,buscar,version:"2026-12-29"};
if(typeof module!=="undefined"&&module.exports)module.exports=API;
if(raiz)raiz.nettoManual=API;
})(typeof window!=="undefined"?window:null);
