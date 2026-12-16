/**
 * KUMMENTO · Tablero de clientes en Google Sheets (gratis)
 * ---------------------------------------------------------
 * 1. Abre https://script.new (con tu cuenta de Google, en la computadora).
 * 2. Borra todo, pega este archivo y guarda (💾).
 * 3. Elige la función "instalar" arriba y presiona ▶ Ejecutar (acepta los permisos).
 *    El script CREA SOLO la hoja "KUMMENTO CLIENTES" en tu Drive y deja su liga en el registro.
 *    (También funciona pegado en Extensiones → Apps Script de una hoja ya creada.)
 * 4. Implementar → Nueva implementación → Tipo: Aplicación web
 *      Ejecutar como: Yo · Quién tiene acceso: Cualquier persona → Implementar.
 * 5. Copia la URL que termina en /exec y pásala para ponerla en la página.
 *
 * Cada vez que alguien llena el formulario de la página llega una fila a CONTACTOS,
 * el TABLERO se actualiza solo y te llega un correo de aviso.
 */

const HOJA = { datos: 'CONTACTOS', tablero: 'TABLERO', hoy: 'SEGUIMIENTO HOY', listas: 'LISTAS' };
const ETAPAS = ['Nuevo', 'Contactado', 'Muestra enviada', 'Cotizado', 'Ganado', 'Perdido'];
const ACCIONES = ['Mensaje personal (día 1)', 'Enviar foto de obra (día 3)', 'Enviar promoción (día 7)', 'Último aviso (día 14)', 'Llamar', 'Visita / diagnóstico', 'Entregar muestra', 'Enviar cotización', 'Postventa: pedir reseña', 'Postventa: resellado (12 meses)'];
const MOTIVOS = ['Precio', 'No contestó', 'Compró con otro', 'Pospuso el proyecto', 'No era cliente (solo veía)', 'Fuera de zona', 'Otro'];
const COLS = ['Fecha', 'Herramienta', 'Nombre', 'Correo', 'WhatsApp', 'Ciudad', 'Espacio', 'Tono', 'Tamaño', 'Prioridad', 'Resultado', 'Etapa', 'Próxima acción', 'Fecha acción', 'Monto cotizado', 'Notas', 'Motivo de pérdida', 'Escribir', 'Resumen', 'Respuestas', 'Página'];
const C = Object.fromEntries(COLS.map((c, i) => [c, i + 1])); // número de columna por nombre
const COLOR = { tinta: '#141414', salvia: '#d9ece3', salviaFuerte: '#5f8f7b', arena: '#ede5d9', linea: '#e2ddd4', rojo: '#f6dcd9', verde: '#dcefe3', ambar: '#f8ecd2' };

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
function onOpen() {
  SpreadsheetApp.getUi().createMenu('KUMMENTO')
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
  fila[C['Escribir'] - 1] = tel ? '=HYPERLINK("https://wa.me/52' + tel + '","💬 WhatsApp")' : '';
  fila[C['Resumen'] - 1] = t_(d.resumen);
  fila[C['Respuestas'] - 1] = t_(d.respuestas);
  fila[C['Página'] - 1] = t_(d.pagina);
  sh.appendRow(fila);

  // Aviso por correo al dueño de la hoja (gratis, con la cuenta de Google)
  try {
    const yo = Session.getEffectiveUser().getEmail();
    if (yo) MailApp.sendEmail(yo, `🟢 Nuevo contacto KUMMENTO: ${d.nombre} (${prioridad})`,
      `${d.nombre} · WhatsApp ${tel} · ${d.email}\n${d.resultado}\n${d.resumen}\n\nEscribirle: https://wa.me/52${tel}\nTablero: ${ss.getUrl()}`);
  } catch (x) { /* sin permiso de correo: se ignora */ }
}

// Texto seguro: corta largo y evita que algo empiece con = + - @ (se tomaría como fórmula)
function t_(v) {
  const s = String(v == null ? '' : v).slice(0, 3000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

// =============== INSTALACIÓN ===============
function instalar() {
  const ss = ss_();
  ss.setSpreadsheetLocale('es_MX');
  ss.setSpreadsheetTimeZone('America/Mexico_City');
  hojaListas_(ss);
  hojaDatos_(ss);
  hojaHoy_(ss);
  hojaTablero_(ss);
  const sobra = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
  if (sobra && ss.getSheets().length > 1 && sobra.getLastRow() === 0) ss.deleteSheet(sobra);
  try { ss.setActiveSheet(ss.getSheetByName(HOJA.tablero)); ss.moveActiveSheet(1); } catch (x) { /* abierta por id */ }
  Logger.log('✅ Tablero listo. Ábrelo aquí: ' + ss.getUrl());
  return ss.getUrl();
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

function hojaDatos_(ss) {
  const sh = hoja_(ss, HOJA.datos);
  sh.getRange(1, 1, 1, COLS.length).setValues([COLS])
    .setBackground(COLOR.tinta).setFontColor('#ffffff').setFontWeight('bold').setVerticalAlignment('middle');
  sh.setRowHeight(1, 34);
  sh.setFrozenRows(1);
  sh.setFrozenColumns(3);
  const n = 2000;
  const anchos = { Fecha: 130, Herramienta: 150, Nombre: 170, Correo: 200, WhatsApp: 110, Ciudad: 110, Espacio: 130, Tono: 95, 'Tamaño': 140, Prioridad: 85, Resultado: 260, Etapa: 130, 'Próxima acción': 210, 'Fecha acción': 110, 'Monto cotizado': 120, Notas: 240, 'Motivo de pérdida': 160, Escribir: 110, Resumen: 300, Respuestas: 200, 'Página': 200 };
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
  sh.getRange(2, C['Fecha acción'], n, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireDate().setAllowInvalid(false).build());

  // Colores automáticos
  const L = (col) => colLetra_(col);
  const rngTodo = sh.getRange(2, 1, n, COLS.length);
  const rngEtapa = sh.getRange(2, C['Etapa'], n, 1);
  const rngPrio = sh.getRange(2, C['Prioridad'], n, 1);
  const reglas = [
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(`=AND($${L(C['Fecha acción'])}2<>"",$${L(C['Fecha acción'])}2<TODAY(),$${L(C['Etapa'])}2<>"Ganado",$${L(C['Etapa'])}2<>"Perdido")`).setBackground(COLOR.rojo).setRanges([rngTodo]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Ganado').setBackground('#bfe3cc').setFontColor('#1e5e3a').setBold(true).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Perdido').setBackground('#eeeeee').setFontColor('#888888').setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Cotizado').setBackground(COLOR.ambar).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Muestra enviada').setBackground(COLOR.arena).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('Nuevo').setBackground(COLOR.salvia).setBold(true).setRanges([rngEtapa]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo('ALTA').setFontColor('#b2473e').setBold(true).setRanges([rngPrio]).build(),
  ];
  sh.setConditionalFormatRules(reglas);
  sh.hideColumns(C['Resumen'], 3);
  if (!sh.getFilter()) sh.getRange(1, 1, sh.getMaxRows(), COLS.length).createFilter();
  sh.setTabColor(COLOR.salviaFuerte);
}

function hojaHoy_(ss) {
  const sh = hoja_(ss, HOJA.hoy);
  sh.clear();
  const D = `'${HOJA.datos}'!`;
  const L = (k) => colLetra_(C[k]);
  sh.getRange('A1').setValue('A quién escribir hoy').setFontSize(18).setFontWeight('bold');
  sh.getRange('A2').setValue('Contactos con acción para hoy o vencida (sin Ganados ni Perdidos). Cambia la etapa y la fecha en CONTACTOS.').setFontColor('#777777');
  const enc = ['Nombre', 'WhatsApp', 'Espacio', 'Prioridad', 'Etapa', 'Próxima acción', 'Fecha acción', 'Escribir'];
  sh.getRange(4, 1, 1, enc.length).setValues([enc]).setBackground(COLOR.tinta).setFontColor('#fff').setFontWeight('bold');
  const cols = enc.map((k) => `${D}${L(k)}2:${L(k)}`).join(',');
  sh.getRange('A5').setFormula(
    `=IFERROR(SORT(FILTER({${cols}},${D}${L('Fecha acción')}2:${L('Fecha acción')}<>"",${D}${L('Fecha acción')}2:${L('Fecha acción')}<=TODAY(),${D}${L('Etapa')}2:${L('Etapa')}<>"Ganado",${D}${L('Etapa')}2:${L('Etapa')}<>"Perdido"),7,TRUE),"✓ Nada pendiente para hoy")`);
  sh.getRange('G5:G500').setNumberFormat('ddd dd/mm');
  [170, 110, 140, 85, 130, 220, 100, 110].forEach((w, i) => sh.setColumnWidth(i + 1, w));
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

  // Título
  sh.getRange('B2').setValue('KUMMENTO · Tablero de clientes').setFontSize(22).setFontFamily('Josefin Sans').setFontColor(COLOR.tinta);
  sh.getRange('B3').setFormula('="Actualizado: "&TEXT(NOW(),"dd/mm/yyyy hh:mm")&"  ·  Promoción vigente al 31/12/2026"').setFontColor('#888888');

  // Tarjetas de indicadores (etiqueta arriba, número grande abajo)
  const kpis = [
    ['Contactos totales', `=COUNTA(${R('Nombre')})`, '0'],
    ['Nuevos hoy', `=COUNTIFS(${R('Fecha')},">="&TODAY())`, '0'],
    ['Últimos 7 días', `=COUNTIFS(${R('Fecha')},">="&TODAY()-6)`, '0'],
    ['Prioridad alta abiertos', `=COUNTIFS(${R('Prioridad')},"ALTA",${R('Etapa')},"<>Ganado",${R('Etapa')},"<>Perdido")`, '0'],
    ['Seguimientos vencidos', `=COUNTIFS(${R('Fecha acción')},"<"&TODAY(),${R('Etapa')},"<>Ganado",${R('Etapa')},"<>Perdido",${R('Nombre')},"<>")`, '0'],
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

  sh.getRange(t0, 11).setValue('Tamaño del proyecto').setFontWeight('bold').setFontSize(12);
  sh.getRange(t0 + 1, 11).setFormula(`=IFERROR(QUERY({${R('Tamaño')}},"select Col1, count(Col1) where Col1 <> '' group by Col1 order by count(Col1) desc label Col1 'Tamaño', count(Col1) 'Contactos'",0),"Sin datos")`);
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
  const ult = ['Fecha', 'Nombre', 'Espacio', 'Prioridad', 'Etapa', 'Escribir'];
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
  g(sh.getRange(t0 + 1, 2, ETAPAS.length + 1, 2), Charts.ChartType.BAR, 'Embudo de ventas', 2, 15, { colors: [COLOR.salviaFuerte] });
  g(sh.getRange(t0 + 1, 5, 7, 2), Charts.ChartType.PIE, '¿Qué quieren transformar?', 17, 15, { pieHole: 0.5, colors: ['#5f8f7b', '#a88f6c', '#141414', '#9cc5b2', '#d8c3a5', '#7a7a7a'] });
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
  try { ss_().toast('Se agregó un contacto de prueba en CONTACTOS. Bórralo cuando quieras.', 'KUMMENTO', 6); } catch (x) { /* sin hoja abierta */ }
  Logger.log('✅ Contacto de prueba agregado: ' + ss_().getUrl());
}
