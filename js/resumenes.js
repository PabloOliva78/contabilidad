// Resúmenes por ejercicio de las autoliquidaciones presentadas (casillas leídas de los PDF).
// Filas: meses (gran empresa) o trimestres (pyme); los modelos anuales llevan una sola fila por ejercicio.
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const r2 = (x) => Math.round(x * 100) / 100;
const s = (...x) => (x.every((y) => y === null || y === undefined) ? null : r2(x.reduce((a, y) => a + (y || 0), 0)));
const g = (c, k) => (c && c[k] !== undefined ? c[k] : null);

// Columnas de cada tabla: [título, subtítulo, función(casillas)]
const COLS = {
  '111': [['Base Imponible', 'casilla 02+05', (c) => s(g(c, '02'), g(c, '05'))], ['Retenciones Nóminas', 'casilla 03+06', (c) => s(g(c, '03'), g(c, '06'))], ['Bases Profesionales', 'casilla 08', (c) => g(c, '08')], ['Retenciones Profesionales', 'casilla 09', (c) => g(c, '09')]],
  '115': [['Bases Alquileres', 'casilla 02', (c) => g(c, '02')], ['Retenciones Alquileres', 'casilla 03', (c) => g(c, '03')]],
  '123': [['Base dividendos', 'casilla 04', (c) => g(c, '04')], ['Retenciones dividendos', 'casilla 07', (c) => g(c, '07')], ['Base resto de rentas', 'casilla 05', (c) => g(c, '05')], ['Retenciones resto de rentas', 'casilla 08', (c) => g(c, '08')], ['Base total', 'casilla 06', (c) => g(c, '06')], ['Retenciones total', 'casilla 09', (c) => g(c, '09')]],
  '303': [['Resultado IVA', 'casilla 46', (c) => g(c, '46')], ['IVA Aduanas', 'casilla 77', (c) => g(c, '77')], ['IVA Compensar', 'casilla 110', (c) => g(c, '110')], ['Cuotas Compensar Aplicadas', 'casilla 78', (c) => g(c, '78')], ['Cuotas a compensar para periodos posteriores', 'casilla 87', (c) => g(c, '87')], ['Resultado liquidación', 'casilla 71', (c) => g(c, '71')]],
  '349': [['Importe operaciones', 'casilla 02', (c) => g(c, '02')], ['Entregas (clave E)', 'suma clave E', (c) => g(c, 'KE')], ['Adquisiciones (clave A)', 'suma clave A', (c) => g(c, 'KA')], ['Servicios prestados (clave S)', 'suma clave S', (c) => g(c, 'KS')], ['Servicios adquiridos (clave I)', 'suma clave I', (c) => g(c, 'KI')], ['Importe rectificaciones', 'casilla 04', (c) => g(c, '04')]],
  'INTRASTAT': [['Expediciones (distribuciones) · importe', 'casilla EXP', (c) => g(c, 'EXP')], ['Expediciones · masa neta kg', 'casilla KGE', (c) => g(c, 'KGE')], ['Introducciones (llegadas) · importe', 'casilla INT', (c) => g(c, 'INT')], ['Llegadas · masa neta kg', 'casilla KGI', (c) => g(c, 'KGI')]],
  '592': [['Cantidad kg (2)', 'casilla 2', (c) => g(c, '02')], ['Base imponible kg (3)', 'casilla 3', (c) => g(c, '03')], ['Cuota íntegra (5)', 'casilla 5', (c) => g(c, '05')], ['Deducción (6)', 'casilla 6', (c) => g(c, '06')], ['Cuota íntegra total a ingresar (8)', 'casilla 8', (c) => g(c, '08')]],
  'A22': [['Importe solicitado', 'casilla IMP', (c) => g(c, 'IMP')], ['Kg no reciclado vendido', 'casilla KGV', (c) => g(c, 'KGV')], ['Unidades vendidas', 'casilla UV', (c) => g(c, 'UV')], ['IIEE soportado en adquisiciones', 'casilla SDP', (c) => g(c, 'SDP')]],
  '202': [['A devolver / A ingresar', 'casilla 34', (c) => g(c, '34')]],
  '583': [['Base imponible', 'casilla 03', (c) => g(c, '03')], ['Cuota íntegra', 'casilla 05', (c) => g(c, '05')], ['Pagos fraccionados anteriores', 'casilla 06', (c) => g(c, '06')], ['A ingresar / A devolver', 'casilla 08', (c) => g(c, '08')]],
  '180': [['Bases Alquileres', 'casilla 02', (c) => g(c, '02')], ['Retenciones Alquileres', 'casilla 03', (c) => g(c, '03')]],
  '190': [['Importe total de las percepciones relacionadas', 'casilla 02', (c) => g(c, '02')], ['Importe total de las retenciones e ingresos a cuenta relacionados', 'casilla 03', (c) => g(c, '03')]],
  '193': [['Bases Intereses + dividendos', 'casilla 02', (c) => g(c, '02')], ['Retenciones Intereses', 'casilla 03', (c) => g(c, '03')]],
  '200': [['Cuota Íntegra', 'casilla 00562', (c) => g(c, '00562')], ['A devolver / A ingresar', 'casilla 00621', (c) => g(c, '00621')]],
  '232': [['Total ingresos (I)', 'casilla IN6', (c) => g(c, 'IN6')], ['Total pagos (P)', 'casilla PA6', (c) => g(c, 'PA6')], ['Nº registros', 'casilla NREG', (c) => g(c, 'NREG')]],
};
const ENTEROS = new Set(['Nº registros', 'Unidades vendidas']);
export const ORDEN = ['111', '115', '123', '303', '349', 'INTRASTAT', '180', '190', '193', '200', '232', '202', '583', '592', 'A22'];
const PERIODICOS = ['111', '115', '123', '303', '349', 'INTRASTAT', '592', 'A22'];

// ejercicio y periodo de una presentación guardada (admite las antiguas, con "12/2025" en un solo campo)
export function ejPer(p) {
  if (p.ej) return { ej: String(p.ej), per: String(p.per || '') };
  const m = /^([^/]*)\/?(\d{4})?$/.exec(p.periodo || '');
  return m && m[2] ? { ej: m[2], per: m[1] } : { ej: /^\d{4}$/.test(p.periodo || '') ? p.periodo : '', per: '' };
}
const mes2 = (i) => String(i).padStart(2, '0');

// ejercicios que se pueden elegir (el 200, el 232 y el 583 anual se presentan al año siguiente)
export function ejerciciosDe(presentadas) {
  const a = new Set();
  for (const p of presentadas || []) {
    const { ej, per } = ejPer(p); if (!ej) continue;
    a.add(ej);
    if (['200', '232'].includes(p.modelo) || (p.modelo === '583' && per === '0A')) a.add(String(+ej + 1));
  }
  return [...a].sort();
}

// la presentación más reciente de cada (modelo, ejercicio, periodo[, flujo])
function indice(presentadas) {
  const m = new Map();
  for (const p of presentadas || []) {
    const { ej, per } = ejPer(p), cs = p.casillas || {};
    const k = [p.modelo, ej, per, p.modelo === 'INTRASTAT' ? cs.FLUJO : ''].join('|');
    const a = m.get(k);
    if (!a || (p.fecha || '') >= (a.fecha || '')) m.set(k, p);
  }
  return m;
}
// devuelve { c: casillas, ps: presentaciones de origen } (o null si no hay)
const casillasDe = (idx, modelo, ej, per) => {
  if (modelo !== 'INTRASTAT') { const p = idx.get([modelo, ej, per, ''].join('|')); return p ? { c: p.casillas || {}, ps: [p] } : null; }
  const E = idx.get([modelo, ej, per, 'E'].join('|')), I = idx.get([modelo, ej, per, 'I'].join('|'));
  if (!E && !I) return null;
  return { c: { EXP: E ? E.casillas.IMPF : null, KGE: E ? E.casillas.KG : null, INT: I ? I.casillas.IMPF : null, KGI: I ? I.casillas.KG : null }, ps: [E, I].filter(Boolean) };
};
// suma de varias presentaciones (para pasar de meses a trimestres)
const sumaCas = (lista) => {
  const ok = lista.filter(Boolean); if (!ok.length) return null;
  const o = {}; for (const x of ok) for (const [k, v] of Object.entries(x.c)) if (typeof v === 'number') o[k] = r2((o[k] || 0) + v);
  return { c: o, ps: ok.flatMap((x) => x.ps) };
};

// filas de una tabla: [{etiqueta, c(casillas)}]
function filas(modelo, Y, idx, tipo) {
  const get = (per, e = Y) => casillasDe(idx, modelo, e, per);
  if (PERIODICOS.includes(modelo)) {
    const hayMes = [...Array(12)].some((_, i) => get(mes2(i + 1))), hayTri = [1, 2, 3, 4].some((q) => get(q + 'T'));
    const modo = modelo === 'A22' ? 'T' : tipo === 'Gran empresa' ? 'M' : tipo === 'PYME' ? 'T' : (hayMes || !hayTri ? 'M' : 'T');
    if (modo === 'M') return MESES.map((n, i) => {
      const mm = i + 1;
      let c = get(mes2(mm));
      if (!c && mm % 3 === 0) c = get(mm / 3 + 'T'); // trimestral: el dato va al último mes del trimestre
      return { etiqueta: n, c };
    });
    return [1, 2, 3, 4].map((q) => ({ etiqueta: `${q}T trimestre`, c: get(q + 'T') || sumaCas([3 * q - 2, 3 * q - 1, 3 * q].map((m) => get(mes2(m)))) }));
  }
  if (modelo === '202') return [['1P', 'Abril (1P)'], ['2P', 'Octubre (2P)'], ['3P', 'Diciembre (3P)']].map(([p, n]) => ({ etiqueta: n, c: get(p) }));
  if (modelo === '583') return [{ etiqueta: `3T ${Y} · enero-septiembre`, c: get('3T') }, { etiqueta: `Anual 0A ${+Y - 1} · enero-diciembre`, c: get('0A', String(+Y - 1)) }];
  if (modelo === '200') return [{ etiqueta: `${Y} · IS ${+Y - 1}`, c: get('', String(+Y - 1)) }];
  if (modelo === '232') return [{ etiqueta: `${Y} · ej. ${+Y - 1}`, c: get('', String(+Y - 1)) }];
  return [{ etiqueta: Y, c: get('') }];
}

// Aspecto «Calendario»: una fila por modelo y una casilla por mes (o por trimestre) con el estado del año; cada casilla con importe abre su PDF
const IMPORTE_CAL = { 111: '30', 115: '05', 123: '14', 303: '71', 349: '02', 592: '08', A22: 'IMP' };
function htmlCalendario({ presentadas, año, tipo, fmt, esc }) {
  const idx = indice(presentadas), pos = new Map((presentadas || []).map((p, i) => [p, i]));
  const hoy = new Date(), limite = (m) => new Date(+año, m, 25) < hoy; // el mes m (1-12) ya venció el día 25 del mes siguiente
  const celda = (x, modelo, def) => {
    if (!x) return null;
    const k = IMPORTE_CAL[modelo], v = k && typeof x.c[k] === 'number' ? x.c[k] : def(x.c);
    return { v, ps: x.ps.map((p) => pos.get(p)).join(',') };
  };
  const filasHtml = [], anuales = [];
  for (const modelo of ORDEN) {
    const cols = COLS[modelo], fs = filas(modelo, año, idx, tipo), def = (c) => { const v = cols[cols.length - 1][2](c); return v === undefined ? null : v; };
    const hay = fs.some((f) => f.c), etiqueta = modelo === 'INTRASTAT' ? 'Intrastat' : modelo;
    if (PERIODICOS.includes(modelo) && (fs.length === 12 || fs.length === 4)) {
      const trim = fs.length === 4, n = trim ? 3 : 1;
      const tds = fs.map((fi, i) => {
        const x = celda(fi.c, modelo, def), ult = (i + 1) * n; // último mes que cubre la casilla
        if (x) return `<td colspan="${n}" class="cal-ok cv" data-pres="${x.ps}" title="${esc(fi.etiqueta)} · abrir el PDF de la presentación">${x.v === null ? '✓' : fmt(x.v)}</td>`;
        return `<td colspan="${n}" class="${hay && limite(ult) ? 'cal-no' : 'cal-fu'}" title="${esc(fi.etiqueta)}${hay && limite(ult) ? ' · sin presentar' : ''}"></td>`;
      }).join('');
      filasHtml.push(`<tr class="${hay ? '' : 'cal-vacia'}"><th>${esc(etiqueta)}</th>${tds}</tr>`);
    } else if (fs.some((f) => f.c)) {
      for (const fi of fs) { const x = celda(fi.c, modelo, def); if (x) anuales.push(`<span class="cal-chip cv" data-pres="${x.ps}" title="Abrir el PDF de la presentación">${esc(etiqueta)} · ${esc(fi.etiqueta)}${x.v === null ? '' : ' · ' + fmt(x.v)}</span>`); }
    }
  }
  const cab = MESES.map((m) => `<th>${m.slice(0, 3)}</th>`).join('');
  return `<div class="cal-wrap"><table class="cal"><thead><tr><th></th>${cab}</tr></thead><tbody>${filasHtml.join('')}</tbody></table>
    <div class="cal-lg"><span class="cal-ok">Presentado</span><span class="cal-no">Sin presentar</span><span class="cal-fu">Sin datos o aún en plazo</span></div>
    ${anuales.length ? `<div class="cal-an"><b>Anuales y otros</b>${anuales.join('')}</div>` : ''}</div>`;
}

export function htmlResumenes({ presentadas, año, tipo, fmt, esc, aspecto = 'clasico' }) {
  if (aspecto === 'calendario') return htmlCalendario({ presentadas, año, tipo, fmt, esc });
  const idx = indice(presentadas);
  const pos = new Map((presentadas || []).map((p, i) => [p, i]));
  const out = [], porModelo = {};
  for (const modelo of ORDEN) {
    const cols = COLS[modelo], fs = filas(modelo, año, idx, tipo);
    const tieneAlgo = fs.some((f) => f.c);
    // (los datos de cada fila son { c, ps }; fi.c es ese objeto)
    const celda = (x, col) => { const v = x ? col[2](x.c) : null; return v === undefined ? null : v; };
    const f = (v, col) => (v === null ? '<span class="rz0">–</span>' : ENTEROS.has(col[0]) ? String(Math.round(v)) : fmt(v));
    // cada importe es un enlace a la(s) presentación(es) de la que sale: data-pres = posiciones en la lista de presentadas
    const maxCol = new Map(cols.map((col) => [col, Math.max(0, ...fs.map((fi) => Math.abs(celda(fi.c, col) || 0)))]));
    const td = (x, col) => { const v = celda(x, col); const p = v === null || !maxCol.get(col) ? 0 : Math.abs(v) / maxCol.get(col); return v === null ? `<td>${f(v, col)}</td>` : `<td class="cv" style="--p:${p.toFixed(3)}" data-pres="${x.ps.map((p) => pos.get(p)).join(',')}" title="Abrir el PDF de la presentación">${f(v, col)}</td>`; };
    // con los doce meses, todos van juntos en un solo bloque (un globo con borde fino en el aspecto Píldoras); el total queda fuera
    const filasMes = fs.map((fi) => `<tr><th class="rl">${esc(fi.etiqueta)}</th>${cols.map((col) => td(fi.c, col)).join('')}</tr>`).join('');
    const cuerpo = fs.length === 12 ? `<tbody class="meses">${filasMes}</tbody>` : filasMes;
    const tot = cols.map((col) => { const vs = fs.map((fi) => celda(fi.c, col)).filter((v) => v !== null); return `<td>${vs.length ? f(r2(vs.reduce((a, v) => a + v, 0)), col) : '<span class="rz0">–</span>'}</td>`; }).join('');
    const unaFila = fs.length === 1, sep = `<tr class="sep"><td colspan="${cols.length + 1}"></td></tr>`; // fila de aire entre cabeceras, meses y total (solo se ve en Píldoras)
    porModelo[modelo] = (`<div class="resm a-${aspecto}${tieneAlgo ? '' : ' vacia'}"><table><tr><th class="rl">${unaFila ? 'Ejercicio' : 'Periodo'}</th><th class="rt" colspan="${cols.length}">${modelo === 'INTRASTAT' ? 'INTRASTAT' : 'MODELO ' + modelo}</th></tr>
      <tr><th class="rl"></th>${cols.map((c) => `<th class="rc2">${esc(c[0])}<small>${esc(c[1])}</small></th>`).join('')}</tr>
      ${sep}${cuerpo}${unaFila ? '' : `${sep}<tr class="tt"><th class="rl">Total ${año}</th>${tot}</tr>`}</table></div>`);
  }
  // disposición: 111, 115 y 123 en la misma fila; 303 y 349 en la siguiente; el resto, a continuación y pasando de fila cuando no caben
  const FILAS = [['111', '115', '123'], ['303', '349'], ['INTRASTAT', '592'], ['180', '190', '193', '200', '232'], ['202', '583', 'A22']], usados = FILAS.flat(), resto = ORDEN.filter((m) => !usados.includes(m));
  return [...FILAS, resto].filter((f) => f.length).map((f) => `<div class="resfila">${f.map((m) => porModelo[m] || '').join('')}</div>`).join('');
}

// Casillas de una autoliquidación presentada para un mes del ejercicio (el dato trimestral va al último mes del trimestre). null si no hay.
export function crearIndice(presentadas) { return indice(presentadas); }
export function casillasMes(idx, modelo, ej, mes) {
  const get = (per) => casillasDe(idx, modelo, String(ej), per);
  let x = get(mes2(mes));
  if (!x && mes % 3 === 0) x = get(mes / 3 + 'T');
  if (!x && modelo === '202') x = get({ 4: '1P', 10: '2P', 12: '3P' }[mes] || '');
  return x ? x.c : null;
}