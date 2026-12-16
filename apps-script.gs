/**
 * KUMMENTO · Tablero de clientes en Google Sheets (gratis)
 * ---------------------------------------------------------
 * PRIMERA VEZ
 * 1. Abre https://script.new (con tu cuenta de Google, en la computadora).
 * 2. Borra todo, pega este archivo y guarda (💾).
 * 3. Elige la función "instalar" arriba y presiona ▶ Ejecutar (acepta los permisos).
 *    El script CREA SOLO la hoja "KUMMENTO CLIENTES" en tu Drive y deja su liga en el registro.
 * 4. Implementar → Nueva implementación → Tipo: Aplicación web
 *      Ejecutar como: Yo · Quién tiene acceso: Cualquier persona → Implementar.
 * 5. Copia la URL que termina en /exec y ponla en SHEET_URL de la página.
 *
 * SI YA ESTÁ INSTALADO Y SOLO ACTUALIZAS EL CÓDIGO
 * 1. Pega el código nuevo y guarda.
 * 2. Ejecuta "instalar" otra vez (no borra contactos; pide el permiso nuevo de activadores).
 * 3. Implementar → Gestionar implementaciones → ✏️ editar → Versión: Nueva versión → Implementar.
 *    (La URL /exec no cambia.)
 *
 * Qué hace:
 * - Cada contacto de la página llega a CONTACTOS con su liga de WhatsApp y el mensaje ya escrito.
 * - Al cambiar la ETAPA, la próxima acción y su fecha se ponen solas.
 * - Menú KUMMENTO → "Ya le escribí" avanza el seguimiento del renglón seleccionado (día 1 → 3 → 7 → 14).
 * - Los textos de los mensajes se cambian en la hoja MENSAJES (sin tocar código).
 */

// =============== DATOS DE LA MARCA (cambia aquí) ===============
const MARCA = {
  nombre: 'KUMMENTO',
  firma: 'Equipo KUMMENTO',
  pagina: 'https://arqjesussaenz.github.io/kummento-herramientas/',
  logo: 'https://arqjesussaenz.github.io/kummento-herramientas/assets/logo.png?v=2026',
  promo: 'la muestra física se paga sola: lo que pagues por ella se descuenta completo de tu compra si compras dentro de 30 días',
  vigencia: 'Promoción válida hasta el 31 de diciembre de 2026.',
  vigenciaCorta: 'Promoción vigente al 31/12/2026',
};

const HOJA = { datos: 'CONTACTOS', tablero: 'TABLERO', hoy: 'SEGUIMIENTO HOY', mensajes: 'MENSAJES', listas: 'LISTAS' };
const ETAPAS = ['Nuevo', 'Contactado', 'Muestra enviada', 'Cotizado', 'Ganado', 'Perdido'];
const ACCIONES = ['Mensaje personal (día 1)', 'Enviar foto de obra (día 3)', 'Enviar promoción (día 7)', 'Último aviso (día 14)', 'Llamar', 'Visita / diagnóstico', 'Entregar muestra', 'Enviar cotización', 'Postventa: pedir reseña', 'Postventa: resellado (12 meses)'];
const MOTIVOS = ['Precio', 'No contestó', 'Compró con otro', 'Pospuso el proyecto', 'No era cliente (solo veía)', 'Fuera de zona', 'Otro'];
const COLS = ['Fecha', 'Herramienta', 'Nombre', 'Correo', 'WhatsApp', 'Ciudad', 'Espacio', 'Tono', 'Tamaño', 'Prioridad', 'Resultado', 'Etapa', 'Próxima acción', 'Fecha acción', 'Monto cotizado', 'Notas', 'Motivo de pérdida', 'Escribir', 'Resumen', 'Respuestas', 'Página', 'Liga WhatsApp'];
const C = Object.fromEntries(COLS.map((c, i) => [c, i + 1])); // número de columna por nombre
// Colores de la marca (logo 2026): carbón, chukum y crema. El verde es de + arquitectura.
const COLOR = { tinta: '#3d3b38', salvia: '#efe5d6', salviaFuerte: '#7d6040', arena: '#f4efe7', arenaFuerte: '#a9845a', linea: '#e4ddd2', rojo: '#f6dcd9', verde: '#dcefe3', ambar: '#f8ecd2' };

// Mensajes de WhatsApp por acción. Se copian a la hoja MENSAJES y ahí se pueden editar.
// Comodines: {nombre} {espacio} {tono} {tamaño} {resultado} {promo} {vigencia} {firma} {pagina}
const MENSAJES = [
  ['Mensaje personal (día 1)', 'Hola {nombre}, soy de KUMMENTO 👋. Vi que buscas {resultado}. ¿Me compartes una foto de tu {espacio} y las medidas aproximadas? Con eso te digo cuánto material necesitas y cuánto te queda aplicado.'],
  ['Enviar foto de obra (día 3)', 'Hola {nombre}, te comparto una obra nuestra en un tono {tono} parecido al que elegiste. Es un acabado continuo, sin juntas, resistente al agua y se aplica sobre lo que ya tienes, sin demoler. ¿Te gustaría ver una muestra en persona?'],
  ['Enviar promoción (día 7)', 'Hola {nombre}, te recuerdo tu promoción KUMMENTO: {promo}. {vigencia} ¿Agendamos para llevarte tu muestra?'],
  ['Último aviso (día 14)', 'Hola {nombre}, no quiero ser insistente 🙂. Si tu proyecto de {espacio} sigue en pie aquí estoy para ayudarte. Y si prefieres que ya no te escriba, solo dímelo. {firma}'],
  ['Llamar', 'Hola {nombre}, ¿te puedo llamar unos minutos hoy para platicar de tu proyecto de {espacio}? Dime a qué hora te queda bien.'],
  ['Visita / diagnóstico', 'Hola {nombre}, ¿qué día te queda bien para pasar a revisar la superficie de tu {espacio} y tomar medidas? Así te doy una cotización exacta.'],
  ['Entregar muestra', 'Hola {nombre}, ya está lista tu muestra en tono {tono}. ¿Dónde y a qué hora te la entrego?'],
  ['Enviar cotización', 'Hola {nombre}, te comparto tu cotización KUMMENTO para tu {espacio}. Cualquier duda la vemos por aquí o en una llamada. {vigencia}'],
  ['Postventa: pedir reseña', 'Hola {nombre}, gracias por confiar en KUMMENTO 🙏. ¿Cómo quedó tu {espacio}? Si te gustó, nos ayudas muchísimo con una reseña y una foto.'],
  ['Postventa: resellado (12 meses)', 'Hola {nombre}, ya pasó un año de tu acabado KUMMENTO. Te recomendamos un resellado para que siga como nuevo. ¿Te agendo una visita?'],
];

// Seguimiento automático
// Al cambiar la ETAPA: [próxima acción, días para hacerla]
const AL_CAMBIAR_ETAPA = {
  'Nuevo': ['Mensaje personal (día 1)', 0],
  'Contactado': ['Enviar foto de obra (día 3)', 2],
  'Muestra enviada': ['Llamar', 3],
  'Cotizado': ['Llamar', 3],
  'Ganado': ['Postventa: pedir reseña', 15],
  'Perdido': ['', null],
};
// Al marcar "Ya le escribí": [acción siguiente, días, etapa nueva (opcional)]
const AL_TERMINAR = {
  'Mensaje personal (día 1)': ['Enviar foto de obra (día 3)', 2, 'Contactado'],
  'Enviar foto de obra (día 3)': ['Enviar promoción (día 7)', 4],
  'Enviar promoción (día 7)': ['Último aviso (día 14)', 7],
  'Último aviso (día 14)': ['', null, 'Perdido'],
  'Llamar': ['Visita / diagnóstico', 2],
  'Visita / diagnóstico': ['Enviar cotización', 2],
  'Entregar muestra': ['Llamar', 3, 'Muestra enviada'],
  'Enviar cotización': ['Llamar', 3, 'Cotizado'],
  'Postventa: pedir reseña': ['Postventa: resellado (12 meses)', 365],
  'Postventa: resellado (12 meses)': ['', null],
};

// Nombres legibles de las respuestas de la página
const NOMBRES = {
  bano: 'Baño', cocina: 'Cocina o barra', piso: 'Pisos', escalera: 'Escalera', exterior: 'Fachada o muros', alberca: 'Alberca o tina',
  interior: 'Muro interior', fachada: 'Fachada', humeda: 'Zona húmeda', barra: 'Barra o lavabo',
  claro: 'Claro', gris: 'Gris suave', oscuro: 'Oscuro', calido: 'Cálido',
  chico: 'Pequeño (≤10 m²)', mediano: 'Mediano (10–30 m²)', grande: 'Grande (30–80 m²)', obra: 'Obra (+80 m²)',
};

// =============== LA HOJA ===============
// Si el script está dentro de una hoja, usa esa; si no, crea "KUMMENTO CLIENTES" una vez y la recuerda.
function ss_() {
  const activa = SpreadsheetApp.getActiveSpreadsheet();
  if (activa) return activa;
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (x) { /* se borró: crear otra */ } }
  const nueva = SpreadsheetApp.create('KUMMENTO CLIENTES');
  props.setProperty('SHEET_ID', nueva.getId());
  return nueva;
}

// =============== MENÚ ===============
function onOpen() { menu_(); }
function alAbrir(e) { menu_(); }

function menu_() {
  SpreadsheetApp.getUi().createMenu('KUMMENTO')
    .addItem('✓ Ya le escribí (renglón seleccionado)', 'yaLeEscribi')
    .addItem('Actualizar ligas de WhatsApp', 'actualizarLigas')
    .addSeparator()
    .addItem('Instalar o reparar el tablero', 'instalar')
    .addItem('Enviar un contacto de prueba', 'probar')
    .addToUi();
}

// =============== RECIBIR CONTACTOS DE LA PÁGINA ===============
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const d = JSON.parse(e.postData.contents);
    guardarContacto_(d);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error: ' + err);
  } finally {
    lock.releaseLock();
  }
}

function doGet() {
  return ContentService.createTextOutput('KUMMENTO: el receptor de contactos está activo.');
}

function guardarContacto_(d) {
  const ss = ss_();
  const sh = ss.getSheetByName(HOJA.datos) || (instalar(), ss.getSheetByName(HOJA.datos));
  let r = {};
  try { r = JSON.parse(d.respuestas || '{}'); } catch (x) { r = {}; }

  const tel = String(d.telefono || '').replace(/\D/g, '').slice(-10);
  const espacio = NOMBRES[r.espacio] || NOMBRES[r.sup] || '';
  const tono = NOMBRES[r.tono] || '';
  let tam = NOMBRES[r.tam] || '';
  if (!tam && r.m2) tam = ['muros', 'piso', 'barra', 'escalera'].reduce((s, k) => s + (Number(r.m2[k]) || 0), 0) + ' m²';
  if (!tam && r.datos && r.datos.m2) tam = r.datos.m2 + ' m²';
  const prioridad = String(d.prioridad || 'MEDIA').split(' ')[0];
  const manana = new Date(); manana.setDate(manana.getDate() + 1); manana.setHours(10, 0, 0, 0);

  // ¿Ya había escrito antes? (mismo WhatsApp)
  let nota = '';
  if (tel && sh.getLastRow() > 1) {
    const prev = sh.getRange(2, C['WhatsApp'], sh.getLastRow() - 1, 1).getValues().map((x) => String(x[0]).replace(/\D/g, ''));
    const i = prev.lastIndexOf(tel);
    if (i >= 0) {
      const f = sh.getRange(i + 2, C['Fecha']).getValue();
      nota = '🔁 Ya había escrito antes' + (f instanceof Date ? ' (' + Utilities.formatDate(f, ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy') + ', renglón ' + (i + 2) + ')' : '');
    }
  }

  const fila = new Array(COLS.length).fill('');
  fila[C['Fecha'] - 1] = d.fecha ? new Date(d.fecha) : new Date();
  fila[C['Herramienta'] - 1] = t_(d.herramienta);
  fila[C['Nombre'] - 1] = t_(d.nombre);
  fila[C['Correo'] - 1] = t_(d.email);
  fila[C['WhatsApp'] - 1] = tel ? "'" + tel : '';
  fila[C['Ciudad'] - 1] = t_(d.ciudad);
  fila[C['Espacio'] - 1] = espacio;
  fila[C['Tono'] - 1] = tono;
  fila[C['Tamaño'] - 1] = tam;
  fila[C['Prioridad'] - 1] = prioridad;
  fila[C['Resultado'] - 1] = t_(d.resultado);
  fila[C['Etapa'] - 1] = 'Nuevo';
  fila[C['Próxima acción'] - 1] = 'Mensaje personal (día 1)';
  fila[C['Fecha acción'] - 1] = prioridad === 'ALTA' ? new Date() : manana;
  fila[C['Notas'] - 1] = nota;
  fila[C['Resumen'] - 1] = t_(d.resumen);
  fila[C['Respuestas'] - 1] = t_(d.respuestas);
  fila[C['Página'] - 1] = t_(d.pagina);
  sh.appendRow(fila);
  ligaWhats_(sh, sh.getLastRow(), plantillas_(ss));
}

// Texto seguro: corta largo y evita que algo empiece con = + - @ (se tomaría como fórmula)
function t_(v) {
  const s = String(v == null ? '' : v).slice(0, 3000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// =============== MENSAJES DE WHATSAPP ===============
// Lee las plantillas de la hoja MENSAJES (si alguien las editó); si no, usa las del código.
function plantillas_(ss) {
  const p = Object.fromEntries(MENSAJES);
  const sh = ss.getSheetByName(HOJA.mensajes);
  if (sh && sh.getLastRow() > 1) {
    sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(([a, m]) => { if (a && m) p[a] = String(m); });
  }
  return p;
}

// Pone en "Escribir" la liga de WhatsApp con el mensaje de la próxima acción ya escrito.
function ligaWhats_(sh, fila, plant) {
  const v = sh.getRange(fila, 1, 1, COLS.length).getValues()[0];
  const tel = String(v[C['WhatsApp'] - 1]).replace(/\D/g, '');
  const celda = sh.getRange(fila, C['Escribir']);
  if (!tel) { celda.clearContent(); sh.getRange(fila, C['Liga WhatsApp']).clearContent(); return; }
  const accion = v[C['Próxima acción'] - 1];
  const etapa = v[C['Etapa'] - 1];
  const nombre = String(v[C['Nombre'] - 1] || '').trim().split(/\s+/)[0];
  const minus = (s) => String(s || '').replace(/\s*\(.*\)/, '').toLowerCase();
  const datos = {
    nombre: nombre ? nombre.charAt(0).toUpperCase() + nombre.slice(1).toLowerCase() : '',
    espacio: minus(v[C['Espacio'] - 1]) || 'espacio',
    tono: minus(v[C['Tono'] - 1]) || 'que elegiste',
    'tamaño': minus(v[C['Tamaño'] - 1]),
    resultado: String(v[C['Resultado'] - 1] || 'un acabado continuo').replace(/^./, (c) => c.toLowerCase()),
    promo: MARCA.promo, vigencia: MARCA.vigencia, firma: MARCA.firma, pagina: MARCA.pagina,
  };
  let texto = (etapa !== 'Perdido' && plant[accion]) || '';
  texto = texto.replace(/\{(\w+|tamaño)\}/g, (m, k) => (k in datos ? datos[k] : m)).replace(/\s+([,.])/g, '$1').trim();
  const url = 'https://wa.me/52' + tel + (texto ? '?text=' + encodeURIComponent(texto) : '');
  celda.setFormula('=HYPERLINK("' + url + '","💬 ' + (texto ? 'Escribir' : 'WhatsApp') + '")');
  sh.getRange(fila, C['Liga WhatsApp']).setValue(url);
}

function actualizarLigas() {
  const ss = ss_();
  const sh = ss.getSheetByName(HOJA.datos);
  if (!sh || sh.getLastRow() < 2) return;
  const plant = plantillas_(ss);
  for (let f = 2; f <= sh.getLastRow(); f++) ligaWhats_(sh, f, plant);
  try { ss.toast('Ligas de WhatsApp actualizadas.', MARCA.nombre, 4); } catch (x) { /* sin hoja abierta */ }
}

// =============== SEGUIMIENTO AUTOMÁTICO ===============
function enDias_(n) {
  const d = new Date(); d.setDate(d.getDate() + n); d.setHours(10, 0, 0, 0);
  return d;
}

// Activador al editar: si cambia ETAPA pone la próxima acción; si cambia la acción, rehace la liga.
function alEditar(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() !== HOJA.datos) return;
  const r0 = e.range.getRow(), c0 = e.range.getColumn();
  const c1 = c0 + e.range.getNumColumns() - 1;
  const toca = (k) => C[k] >= c0 && C[k] <= c1;
  if (!toca('Etapa') && !toca('Próxima acción') && !toca('WhatsApp') && !toca('Nombre') && !toca('Espacio') && !toca('Tono')) return;
  const plant = plantillas_(sh.getParent());
  for (let f = Math.max(2, r0); f < r0 + e.range.getNumRows(); f++) {
    if (toca('Etapa') && e.range.getNumRows() === 1) {
      const regla = AL_CAMBIAR_ETAPA[sh.getRange(f, C['Etapa']).getValue()];
      if (regla) {
        sh.getRange(f, C['Próxima acción']).setValue(regla[0]);
        sh.getRange(f, C['Fecha acción']).setValue(regla[1] == null ? '' : enDias_(regla[1]));
      }
    }
    ligaWhats_(sh, f, plant);
  }
}

// Menú: marca como hecha la acción del renglón seleccionado y programa la siguiente.
function yaLeEscribi() {
  const ss = ss_();
  const sh = ss.getActiveSheet();
  if (!sh || sh.getName() !== HOJA.datos) { ss.toast('Selecciona el renglón del cliente en la hoja CONTACTOS.', MARCA.nombre, 5); return; }
  const plant = plantillas_(ss);
  const rng = sh.getActiveRange();
  const hechos = [];
  for (let f = Math.max(2, rng.getRow()); f < rng.getRow() + rng.getNumRows(); f++) {
    const accion = sh.getRange(f, C['Próxima acción']).getValue();
    const sig = AL_TERMINAR[accion];
    if (!sig) continue;
    const [nueva, dias, etapa] = sig;
    if (etapa) sh.getRange(f, C['Etapa']).setValue(etapa);
    if (etapa === 'Perdido' && !sh.getRange(f, C['Motivo de pérdida']).getValue()) sh.getRange(f, C['Motivo de pérdida']).setValue('No contestó');
    sh.getRange(f, C['Próxima acción']).setValue(nueva);
    sh.getRange(f, C['Fecha acción']).setValue(dias == null ? '' : enDias_(dias));
    const notas = sh.getRange(f, C['Notas']);
    const hoy = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM');
    notas.setValue([notas.getValue(), hoy + ' ✓ ' + accion].filter(String).join(' · '));
    ligaWhats_(sh, f, plant);
    hechos.push(sh.getRange(f, C['Nombre']).getValue() + (nueva ? ' → ' + nueva : ' → cerrado'));
  }
  ss.toast(hechos.length ? hechos.join('\n') : 'Ese renglón no tiene una acción pendiente.', MARCA.nombre, 6);
}

// =============== INSTALACIÓN ===============
function instalar() {
  const ss = ss_();
  ss.setSpreadsheetLocale('es_MX');
  ss.setSpreadsheetTimeZone('America/Mexico_City');
  hojaListas_(ss);
  hojaMensajes_(ss);
  hojaDatos_(ss);
  hojaHoy_(ss);
  hojaTablero_(ss);
  activadores_(ss);
  const sobra = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (sobra && ss.getSheets().length > 1 && sobra.getLastRow() === 0) ss.deleteSheet(sobra);
  try { ss.setActiveSheet(ss.getSheetByName(HOJA.tablero)); ss.moveActiveSheet(1); } catch (x) { /* abierta por id */ }
  actualizarLigas();
  Logger.log('✅ Tablero listo. Ábrelo aquí: ' + ss.getUrl());
  return ss.getUrl();
}

// El script vive fuera de la hoja: menú y seguimiento necesitan activadores instalables (una sola vez).
function activadores_(ss) {
  const id = ss.getId();
  const hay = ScriptApp.getProjectTriggers().filter((t) => t.getTriggerSourceId() === id).map((t) => t.getHandlerFunction());
  if (!hay.includes('alEditar')) ScriptApp.newTrigger('alEditar').forSpreadsheet(ss).onEdit().create();
  if (!hay.includes('alAbrir')) ScriptApp.newTrigger('alAbrir').forSpreadsheet(ss).onOpen().create();
}

function hoja_(ss, nombre) {
  return ss.getSheetByName(nombre) || ss.insertSheet(nombre);
}

function hojaListas_(ss) {
  const sh = hoja_(ss, HOJA.listas);
  sh.clear();
  sh.getRange(1, 1, 1, 3).setValues([['Etapas', 'Acciones', 'Motivos de pérdida']]).setFontWeight('bold');
  sh.getRange(2, 1, ETAPAS.length, 1).setValues(ETAPAS.map((x) => [x]));
  sh.getRange(2, 2, ACCIONES.length, 1).setValues(ACCIONES.map((x) => [x]));
  sh.getRange(2, 3, MOTIVOS.length, 1).setValues(MOTIVOS.map((x) => [x]));
  sh.autoResizeColumns(1, 3);
  sh.hideSheet();
}

// Hoja editable con los textos de WhatsApp. No se sobrescribe si ya existe (respeta lo que se editó).
function hojaMensajes_(ss) {
  let sh = ss.getSheetByName(HOJA.mensajes);
  const nueva = !sh;
  if (nueva) sh = ss.insertSheet(HOJA.mensajes);
  sh.getRange(1, 1, 1, 2).setValues([['Acción', 'Mensaje de WhatsApp']]).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');
  if (nueva || sh.getLastRow() < 2) {
    sh.getRange(2, 1, MENSAJES.length, 2).setValues(MENSAJES);
  } else {
    // agrega solo las acciones que falten
    const ya = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map((x) => x[0]);
    MENSAJES.filter(([a]) => !ya.includes(a)).forEach((m) => sh.appendRow(m));
  }
  sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 2).setWrap(true).setVerticalAlignment('top').setFontSize(10);
  sh.getRange(2, 1, Math.max(1, sh.getLastRow() - 1), 1).setFontWeight('bold');
  sh.setColumnWidth(1, 220);
  sh.setColumnWidth(2, 640);
  sh.setFrozenRows(1);
  sh.getRange('D1').setValue('Cómo usar').setFontWeight('bold');
  sh.getRange('D2').setValue('Cambia el texto de la columna B y luego usa el menú KUMMENTO → "Actualizar ligas de WhatsApp".\n\nComodines que se llenan solos:\n{nombre}  {espacio}  {tono}  {tamaño}  {resultado}\n{promo}  {vigencia}  {firma}  {pagina}')
    .setWrap(true).setVerticalAlignment('top').setFontColor('#555555').setBackground(COLOR.arena);
  sh.setColumnWidth(4, 320);
  sh.setTabColor(COLOR.arenaFuerte);
}

function hojaDatos_(ss) {
  const sh = hoja_(ss, HOJA.datos);
  sh.getRange(1, 1, 1, COLS.length).setValues([COLS])
    .setBackground(COLOR.tinta).setFontColor('#ffffff').setFontWeight('bold').setVerticalAlignment('middle');
  sh.setRowHeight(1, 34);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  const n = 2000;
  const anchos = { Fecha: 130, Herramienta: 150, Nombre: 170, Correo: 200, WhatsApp: 110, Ciudad: 110, Espacio: 130, Tono: 95, 'Tamaño': 140, Prioridad: 85, Resultado: 260, Etapa: 130, 'Próxima acción': 210, 'Fecha acción': 110, 'Monto cotizado': 120, Notas: 240, 'Motivo de pérdida': 160, Escribir: 110, Resumen: 300, Respuestas: 200, 'Página': 200, 'Liga WhatsApp': 200 };
  Object.entries(anchos).forEach(([k, w]) => sh.setColumnWidth(C[k], w));
  sh.getRange(2, C['Fecha'], n, 1).setNumberFormat('dd/mm/yyyy hh:mm');
  sh.getRange(2, C['Fecha acción'], n, 1).setNumberFormat('ddd dd/mm');
  sh.getRange(2, C['Monto cotizado'], n, 1).setNumberFormat('$#,##0');
  sh.getRange(2, 1, n, COLS.length).setVerticalAlignment('middle').setFontSize(10);

  const lst = ss.getSheetByName(HOJA.listas);
  const val = (col, cant) => SpreadsheetApp.newDataValidation().requireValueInRange(lst.getRange(2, col, cant, 1), true).setAllowInvalid(false).build();
  sh.getRange(2, C['Etapa'], n, 1).setDataValidation(val(1, ETAPAS.length));
  sh.getRange(2, C['Próxima acción'], n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInRange(lst.getRange(2, 2, ACCIONES.length, 1), true).setAllowInvalid(true).build());
  sh.getRange(2, C['Motivo de pérdida'], n, 1).setDataValidation(val(3, MOTIVOS.length));
  sh.getRange(2, C['Fecha acción'], n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(true).build());

  // Colores automáticos
  const L = (col) => colLetra_(col);
  const fa = `$${L(C['Fecha acción'])}2`, et = `$${L(C['Etapa'])}2`, ac = `$${L(C['Próxima acción'])}2`, mo = `$${L(C['Motivo de pérdida'])}2`;
  const rngTodo = sh.getRange(2, 1, n, COLS.length);
  const rngEtapa = sh.getRange(2, C['Etapa'], n, 1);
  const rngPrio = sh.getRange(2, C['Prioridad'], n, 1);
  const rngMotivo = sh.getRange(2, C['Motivo de pérdida'], n, 1);
  const reglas = [
    // vencido (incluye postventa de clientes ganados)
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(`=AND(${fa}<>"",${fa}<TODAY(),${et}<>"Perdido",OR(${et}<>"Ganado",LEFT(${ac},9)="Postventa"))`).setBackground(COLOR.rojo).setRanges([rngTodo]).build(),
    // perdido sin motivo
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(`=AND(${et}="Perdido",${mo}="")`).setBackground(COLOR.ambar).setRanges([rngMotivo]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Ganado').setBackground('#bfe3cc').setFontColor('#1e5e3a').setBold(true).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Perdido').setBackground('#eeeeee').setFontColor('#888888').setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Cotizado').setBackground(COLOR.ambar).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Muestra enviada').setBackground(COLOR.arena).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Nuevo').setBackground(COLOR.salvia).setBold(true).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('ALTA').setFontColor('#b2473e').setBold(true).setRanges([rngPrio]).build(),
  ];
  sh.setConditionalFormatRules(reglas);
  sh.getRange(1, C['Motivo de pérdida']).setNote('Si la etapa es Perdido, elige el motivo: así sabemos qué mejorar.');
  sh.getRange(1, C['Etapa']).setNote('Al cambiar la etapa, la próxima acción y su fecha se ponen solas.');
  sh.getRange(1, C['Escribir']).setNote('Abre WhatsApp con el mensaje de la próxima acción ya escrito (textos en la hoja MENSAJES).');
  sh.hideColumns(C['Resumen'], 4);
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), COLS.length).createFilter();
  sh.setTabColor(COLOR.salviaFuerte);
}

function hojaHoy_(ss) {
  const sh = hoja_(ss, HOJA.hoy);
  sh.clear();
  const D = `'${HOJA.datos}'!`;
  const L = (k) => colLetra_(C[k]);
  const R = (k) => `${D}${L(k)}2:${L(k)}`;
  sh.getRange('A1').setValue('A quién escribir hoy').setFontSize(18).setFontWeight('bold').setFontFamily('Josefin Sans');
  sh.getRange('A2').setValue('Acción para hoy o vencida. Toca 💬 Escribir (el mensaje ya va escrito) y luego, en CONTACTOS, menú KUMMENTO → "✓ Ya le escribí".').setFontColor('#777777');
  const enc = ['Nombre', 'WhatsApp', 'Espacio', 'Prioridad', 'Etapa', 'Próxima acción', 'Fecha acción', 'Liga WhatsApp'];
  sh.getRange(4, 1, 1, enc.length).setValues([enc]).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');
  const cols = enc.map((k) => R(k)).join(',');
  // FILTER no copia ligas: se trae la URL (columna H, oculta) y la columna I arma el botón
  sh.getRange('A5').setFormula(
    `=IFERROR(SORT(FILTER({${cols}},${R('Fecha acción')}<>"",${R('Fecha acción')}<=TODAY(),${R('Etapa')}<>"Perdido",(${R('Etapa')}<>"Ganado")+(LEFT(${R('Próxima acción')},9)="Postventa")),7,TRUE),"✓ Nada pendiente para hoy")`);
  sh.getRange('G5:G500').setNumberFormat('ddd dd/mm');
  [170, 110, 140, 85, 130, 220, 100, 110].forEach((w, i) => sh.setColumnWidth(i + 1, w));
  sh.hideColumns(8);
  sh.getRange('I4').setValue('Escribir').setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');
  sh.getRange('I5').setFormula('=ARRAYFORMULA(IF(H5:H500="","",HYPERLINK(H5:H500,"💬 Escribir")))');
  sh.setColumnWidth(9, 110);
  sh.setFrozenRows(4);
  sh.setTabColor('#b2473e');
}

function hojaTablero_(ss) {
  const sh = hoja_(ss, HOJA.tablero);
  sh.clear();
  sh.getCharts().forEach((c) => sh.removeChart(c));
  sh.setHiddenGridlines(true);
  const D = `'${HOJA.datos}'!`;
  const L = (k) => colLetra_(C[k]);
  const R = (k) => `${D}${L(k)}2:${L(k)}`;
  sh.setColumnWidth(1, 24);
  for (let c = 2; c <= 14; c++) sh.setColumnWidth(c, 104);

  // Encabezado con logo y marca
  sh.setRowHeight(2, 52);
  sh.getRange('B2:C2').merge().setFormula(`=IMAGE("${MARCA.logo}",1)`);
  sh.getRange('D2').setValue('Tablero de clientes').setFontSize(22).setFontFamily('Josefin Sans').setFontColor(COLOR.tinta).setVerticalAlignment('middle');
  sh.getRange('B3').setFormula(`="Actualizado: "&TEXT(NOW(),"dd/mm/yyyy hh:mm")&"  ·  ${MARCA.vigenciaCorta}"`).setFontColor('#888888');
  sh.getRange('J3').setFormula(`=HYPERLINK("${MARCA.pagina}","↗ Ver la página de clientes")`).setFontColor(COLOR.salviaFuerte);
  sh.getRange('B4:M4').setBorder(null, null, true, null, null, null, COLOR.salviaFuerte, SpreadsheetApp.BorderStyle.SOLID_MEDIUM);

  // Tarjetas de indicadores (etiqueta arriba, número grande abajo)
  const abiertos = `${R('Etapa')},"<>Ganado",${R('Etapa')},"<>Perdido"`;
  const kpis = [
    ['Contactos totales', `=COUNTA(${R('Nombre')})`, '0'],
    ['Nuevos hoy', `=COUNTIFS(${R('Fecha')},">="&TODAY())`, '0'],
    ['Últimos 7 días', `=COUNTIFS(${R('Fecha')},">="&TODAY()-6)`, '0'],
    ['Prioridad alta abiertos', `=COUNTIFS(${R('Prioridad')},"ALTA",${abiertos})`, '0'],
    ['Seguimientos vencidos', `=COUNTIFS(${R('Fecha acción')},"<"&TODAY(),${abiertos},${R('Nombre')},"<>")+COUNTIFS(${R('Fecha acción')},"<"&TODAY(),${R('Etapa')},"Ganado",${R('Próxima acción')},"Postventa*")`, '0'],
    ['Monto cotizado', `=SUMIFS(${R('Monto cotizado')},${R('Etapa')},"<>Perdido")`, '$#,##0'],
    ['Monto ganado', `=SUMIFS(${R('Monto cotizado')},${R('Etapa')},"Ganado")`, '$#,##0'],
    ['Tasa de cierre', `=IFERROR(COUNTIF(${R('Etapa')},"Ganado")/COUNTA(${R('Nombre')}),0)`, '0%'],
  ];
  kpis.forEach(([t, f, fmt], i) => {
    const col = 2 + (i % 4) * 3, fila = 5 + Math.floor(i / 4) * 4;
    // Cada tarjeta ocupa 3 columnas; el borde blanco grueso hace la separación entre tarjetas
    const caja = sh.getRange(fila, col, 3, 3);
    caja.setBackground(i % 4 === 3 ? COLOR.arena : COLOR.salvia);
    const etiqueta = sh.getRange(fila, col, 1, 3).merge();
    etiqueta.getCell(1, 1).setValue(t.toUpperCase());
    etiqueta.setFontSize(9).setFontColor(COLOR.salviaFuerte).setFontWeight('bold').setVerticalAlignment('bottom').setHorizontalAlignment('left');
    const numero = sh.getRange(fila + 1, col, 2, 3).merge();
    numero.getCell(1, 1).setFormula(f);
    numero.setNumberFormat(fmt).setFontSize(26).setFontWeight('bold').setFontColor(COLOR.tinta).setVerticalAlignment('middle').setHorizontalAlignment('left');
    caja.setBorder(true, true, true, true, false, false, '#ffffff', SpreadsheetApp.BorderStyle.SOLID_THICK);
  });
  [5, 9].forEach((r) => { sh.setRowHeight(r, 26); sh.setRowHeights(r + 1, 2, 28); });

  // Tablas base para gráficas
  const t0 = 14;
  sh.getRange(t0, 2).setValue('Embudo de ventas').setFontWeight('bold').setFontSize(12);
  sh.getRange(t0 + 1, 2, 1, 2).setValues([['Etapa', 'Contactos']]).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');
  ETAPAS.forEach((et, i) => {
    sh.getRange(t0 + 2 + i, 2).setValue(et);
    sh.getRange(t0 + 2 + i, 3).setFormula(`=COUNTIF(${R('Etapa')},"${et}")`);
  });

  sh.getRange(t0, 5).setValue('¿Qué quieren transformar?').setFontWeight('bold').setFontSize(12);
  sh.getRange(t0 + 1, 5).setFormula(`=IFERROR(QUERY({${R('Espacio')}},"select Col1, count(Col1) where Col1 <> '' group by Col1 order by count(Col1) desc label Col1 'Espacio', count(Col1) 'Contactos'",0),"Sin datos")`);
  sh.getRange(t0 + 1, 5, 1, 2).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');

  sh.getRange(t0, 8).setValue('Tono preferido').setFontWeight('bold').setFontSize(12);
  sh.getRange(t0 + 1, 8).setFormula(`=IFERROR(QUERY({${R('Tono')}},"select Col1, count(Col1) where Col1 <> '' group by Col1 order by count(Col1) desc label Col1 'Tono', count(Col1) 'Contactos'",0),"Sin datos")`);
  sh.getRange(t0 + 1, 8, 1, 2).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');

  sh.getRange(t0, 11).setValue('¿Por qué se pierden?').setFontWeight('bold').setFontSize(12);
  sh.getRange(t0 + 1, 11).setFormula(`=IFERROR(QUERY({${R('Motivo de pérdida')}},"select Col1, count(Col1) where Col1 <> '' group by Col1 order by count(Col1) desc label Col1 'Motivo', count(Col1) 'Contactos'",0),"Sin pérdidas 🎉")`);
  sh.getRange(t0 + 1, 11, 1, 2).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');

  // Contactos por día (últimos 30 días)
  const d0 = 24;
  sh.getRange(d0, 2).setValue('Contactos por día · últimos 30 días').setFontWeight('bold').setFontSize(12);
  sh.getRange(d0 + 1, 2, 1, 2).setValues([['Día', 'Contactos']]).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');
  sh.getRange(d0 + 2, 2).setFormula('=SEQUENCE(30,1,TODAY()-29,1)');
  sh.getRange(d0 + 2, 2, 30, 1).setNumberFormat('dd/mm');
  sh.getRange(d0 + 2, 3).setFormula(`=MAP(B${d0 + 2}:B${d0 + 31},LAMBDA(d,COUNTIFS(${R('Fecha')},">="&d,${R('Fecha')},"<"&d+1)))`);

  // Últimos contactos
  sh.getRange(d0, 5).setValue('Últimos 10 contactos').setFontWeight('bold').setFontSize(12);
  const ult = ['Fecha', 'Nombre', 'Espacio', 'Prioridad', 'Etapa', 'Próxima acción'];
  sh.getRange(d0 + 1, 5, 1, ult.length).setValues([ult]).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');
  sh.getRange(d0 + 2, 5).setFormula(`=IFERROR(SORTN({${ult.map((k) => R(k)).join(',')}},10,0,1,FALSE),"")`);
  sh.getRange(d0 + 2, 5, 10, 1).setNumberFormat('dd/mm hh:mm');

  // Gráficas
  const g = (rango, tipo, titulo, fila, col, opciones) => {
    let b = sh.newChart().setChartType(tipo).addRange(rango).setPosition(fila, col, 0, 0)
      .setOption('title', titulo).setOption('legend', { position: tipo === Charts.ChartType.PIE ? 'right' : 'none' })
      .setOption('width', 470).setOption('height', 280).setOption('backgroundColor', '#ffffff')
      .setOption('titleTextStyle', { color: COLOR.tinta, fontSize: 13, bold: true });
    Object.entries(opciones || {}).forEach(([k, v]) => { b = b.setOption(k, v); });
    sh.insertChart(b.build());
  };
  g(sh.getRange(t0 + 1, 2, ETAPAS.length + 1, 2), Charts.ChartType.BAR, 'Embudo de ventas', 2, 15, { colors: [COLOR.arenaFuerte] });
  g(sh.getRange(t0 + 1, 5, 7, 2), Charts.ChartType.PIE, '¿Qué quieren transformar?', 17, 15, { pieHole: 0.5, colors: ['#a9845a', '#3d3b38', '#d6bc98', '#7d6040', '#8a8782', '#c4c1bb'] });
  g(sh.getRange(d0 + 1, 2, 31, 2), Charts.ChartType.COLUMN, 'Contactos por día', 32, 15, { colors: [COLOR.tinta] });

  sh.setTabColor(COLOR.tinta);
}

function colLetra_(n) {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

// =============== PRUEBA ===============
function probar() {
  guardarContacto_({
    fecha: new Date().toISOString(), herramienta: 'Encuentra tu acabado', nombre: 'Contacto de prueba', email: 'prueba@ejemplo.com',
    telefono: '4420000000', ciudad: 'Querétaro', prioridad: 'ALTA', resultado: 'Microcemento oscuro para tu cocina o barra',
    resumen: 'Espacio: Cocina o barra | Tono: Oscuro | Tamaño: Mediano', respuestas: JSON.stringify({ espacio: 'cocina', tono: 'oscuro', tam: 'mediano' }),
    pagina: 'prueba',
  });
  try { ss_().toast('Se agregó un contacto de prueba en CONTACTOS. Bórralo cuando quieras.', MARCA.nombre, 6); } catch (x) { /* sin hoja abierta */ }
  Logger.log('✅ Contacto de prueba agregado: ' + ss_().getUrl());
}
