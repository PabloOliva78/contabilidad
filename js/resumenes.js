// Resumen anual por meses de cada modelo (una tabla por modelo: filas = meses, columnas = casillas)
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const r2 = (x) => Math.round(x * 100) / 100;
const suma = (ls, f) => r2(ls.reduce((a, l) => a + f(l), 0));
const por = (ls, cods) => ls.filter((l) => cods.includes(l.cod));

// Definición de las tablas: cada columna es una función del mes (lineas ya procesadas + casillas manuales)
const claveSuma = (r349, k) => r2((r349.ops || []).filter((o) => o.clave === k).reduce((a, o) => a + o.base, 0));
// casillas de totales del 303 de un mes, igual que en el formulario (con las casillas manuales)
function totales303(c, m) {
  const V = (n) => r2((c[n] || 0) + (m[n] || 0));
  const dev = ['152', '167', '03', '155', '06', '09', '11', '13', '15', '158', '170', '18', '21', '24', '26'];
  const ded = ['29', '31', '33', '35', '37', '39', '41', '42', '43', '44'];
  const t27 = r2(dev.reduce((a, k) => a + V(k), 0)), t45 = r2(ded.reduce((a, k) => a + V(k), 0)), t46 = r2(t27 - t45);
  const p65 = m['65'] === undefined ? 100 : m['65'];
  const t64 = r2(t46 + V('58') + V('76')), t66 = r2(t64 * p65 / 100);
  const t87 = r2(V('110') - V('78')), t77 = V('33') > 0 && m['77'] === undefined ? V('33') : V('77');
  const t69 = r2(t66 + t77 - V('78') + V('68') + V('108')), t71 = r2(t69 - V('70') + V('109') - V('112'));
  return { t46, t77, v110: V('110'), v78: V('78'), t87, t71 };
}

export const TABLAS = [
  { modelo: '111', cols: [
    { t: 'Base Imponible', c: 'casilla 02+05', v: ({ m }) => r2((m['02'] || 0) + (m['05'] || 0)) },
    { t: 'Retenciones Nóminas', c: 'casilla 03+06', v: ({ m }) => r2((m['03'] || 0) + (m['06'] || 0)) },
    { t: 'Bases Profesionales', c: 'casilla 08', v: ({ ls }) => suma(por(ls, ['I.PR.GN', 'I.PR.PRA']), (l) => l.base) },
    { t: 'Retenciones Profesionales', c: 'casilla 09', v: ({ ls }) => suma(por(ls, ['I.PR.GN', 'I.PR.PRA']), (l) => Math.abs(l.cuota)) },
  ] },
  { modelo: '115', cols: [
    { t: 'Bases Alquileres', c: 'casilla 02', v: ({ ls }) => suma(por(ls, ['I.ALQ']), (l) => l.base) },
    { t: 'Retenciones Alquileres', c: 'casilla 03', v: ({ ls }) => suma(por(ls, ['I.ALQ']), (l) => Math.abs(l.cuota)) },
  ] },
  { modelo: '123', cols: [
    { t: 'Base dividendos', c: 'casilla 04', v: ({ ls }) => suma(por(ls, ['I.DV', 'I.DV.E']), (l) => l.base) },
    { t: 'Retenciones dividendos', c: 'casilla 07', v: ({ ls }) => suma(por(ls, ['I.DV', 'I.DV.E']), (l) => Math.abs(l.cuota)) },
    { t: 'Base resto de rentas', c: 'casilla 05', v: ({ ls }) => suma(por(ls, ['I.INT']), (l) => l.base) },
    { t: 'Retenciones resto de rentas', c: 'casilla 08', v: ({ ls }) => suma(por(ls, ['I.INT']), (l) => Math.abs(l.cuota)) },
    { t: 'Base total', c: 'casilla 06', v: ({ ls }) => suma(por(ls, ['I.DV', 'I.DV.E', 'I.INT']), (l) => l.base) },
    { t: 'Retenciones total', c: 'casilla 09', v: ({ ls }) => suma(por(ls, ['I.DV', 'I.DV.E', 'I.INT']), (l) => Math.abs(l.cuota)) },
  ] },
  { modelo: '303', cols: [
    { t: 'Resultado IVA', c: 'casilla 46', v: ({ t3 }) => t3.t46 },
    { t: 'IVA Aduanas', c: 'casilla 77', v: ({ t3 }) => t3.t77 },
    { t: 'IVA Compensar', c: 'casilla 110', v: ({ t3 }) => t3.v110 },
    { t: 'Cuotas Compensar Aplicadas', c: 'casilla 78', v: ({ t3 }) => t3.v78 },
    { t: 'Cuotas a compensar para periodos posteriores', c: 'casilla 87', v: ({ t3 }) => t3.t87 },
    { t: 'Resultado liquidaci�n', c: 'casilla 71', v: ({ t3 }) => t3.t71 },
  ] },
  { modelo: '349', cols: [
    { t: 'Importe operaciones', c: 'casilla 02', v: ({ r349 }) => r349.importe },
    { t: 'Entregas (clave E)', c: 'suma clave E', v: ({ r349 }) => claveSuma(r349, 'E') },
    { t: 'Adquisiciones (clave A)', c: 'suma clave A', v: ({ r349 }) => claveSuma(r349, 'A') },
    { t: 'Servicios prestados (clave S)', c: 'suma clave S', v: ({ r349 }) => claveSuma(r349, 'S') },
    { t: 'Servicios adquiridos (clave I)', c: 'suma clave I', v: ({ r349 }) => claveSuma(r349, 'I') },
    { t: 'Importe rectificaciones', c: 'casilla 04', v: () => 0 },
  ] },
  { modelo: 'INTRASTAT', cols: [
    { t: 'Expediciones (distribuciones) � importe', c: 'casilla EXP', v: () => 0 },
    { t: 'Expediciones � masa neta kg', c: 'casilla KGE', n: true, v: () => 0 },
    { t: 'Introducciones (llegadas) � importe', c: 'casilla INT', v: () => 0 },
    { t: 'Llegadas � masa neta kg', c: 'casilla KGI', n: true, v: () => 0 },
  ] },];

export function datosMeses(año, { estado, empresa, periodosDe, lineasDe, procesar, calcular303, calcular349 }) {
  const hay = periodosDe(empresa);
  return MESES.map((_, i) => {
    const p = `${año}-${String(i + 1).padStart(2, '0')}`;
    const m = ((estado.extras[`${empresa}|${p}`] || {}).man) || {};
    if (!hay.includes(p)) return { vacio: true, p, m, ls: [], c303: {}, t3: totales303({}, m), r349: { importe: 0, operadores: 0, ops: [] } };
    const ls = procesar(lineasDe(empresa, [p])).lineas;
    const c303 = calcular303(ls).c;
    return { vacio: false, p, m, ls, c303, t3: totales303(c303, m), r349: calcular349(ls, estado.terceros || {}) };
  });
}

export function htmlResumenes(meses, año, fmt, esc) {
  return TABLAS.map((T) => {
    const val = (mes, col) => (mes.vacio && !Object.keys(mes.m).length ? null : col.v(mes));
    const filas = meses.map((mes, i) => `<tr><th class="rl">${MESES[i]}</th>${T.cols.map((c) => { const v = val(mes, c); return `<td>${v ? (c.n ? v : fmt(v)) : '<span class="rz0">–</span>'}</td>`; }).join('')}</tr>`).join('');
    const tot = T.cols.map((c) => { const t = r2(meses.reduce((a, mes) => a + (val(mes, c) || 0), 0)); return `<td>${t ? (c.n ? t : fmt(t)) : '<span class="rz0">–</span>'}</td>`; }).join('');
    return `<div class="resm"><table><tr><th class="rl">Periodo</th><th class="rt" colspan="${T.cols.length}">${T.modelo === 'INTRASTAT' ? 'INTRASTAT' : 'MODELO ' + T.modelo}</th></tr>
      <tr><th class="rl"></th>${T.cols.map((c) => `<th class="rc2">${esc(c.t)}<small>${esc(c.c)}</small></th>`).join('')}</tr>
      ${filas}<tr class="tt"><th class="rl">Total ${año}</th>${tot}</tr></table></div>`;
  }).join('');
}

