// Modelo 200 con la lógica y la disposición de ContaGestión (la hoja Mod200): cabecera, liquidación, correcciones, reserva de capitalización, bases negativas, deducciones y asiento.
// Todo sale del balance de sumas y saldos; lo que se escribe a mano está en is.m200 y lo presentado, del PDF del 200 (is.p200).
import { PLANTILLA_200 } from './plantilla200.js';
import { resultadoContable, retDetalle, retPagos, saldo } from './impsoc.js';

const r2 = (x) => Math.round((Number(x) || 0) * 100 + (x < 0 ? -1e-9 : 1e-9)) / 100 + 0;
const pn = (s) => { const t = String(s ?? '').trim(); if (!t) return null; const v = !t.includes(',') && /^-?\d+\.\d{1,2}$/.test(t) ? parseFloat(t) : parseFloat(t.replace(/\./g, '').replace(',', '.')); return Number.isNaN(v) ? null : v; };
const suma = (cu, pref, campo) => r2(cu.filter((c) => (Array.isArray(pref) ? pref : [pref]).some((p) => c.cuenta.startsWith(p))).reduce((a, c) => a + (c[campo] || 0), 0));

// Líneas del detalle de correcciones de la plantilla: [casilla aumento, casilla disminución, etiqueta]
const DETALLE = (() => {
  const out = []; let en = false;
  for (const f of PLANTILLA_200) {
    if (f.h && /^Detalle de las correcciones/.test(f.h)) en = true;
    if (f.c && f.c.some(([c]) => c === '00417')) break;
    if (en && f.c) out.push({ l: f.l, a: (f.c.find(([, k]) => k === 0) || [])[0], d: (f.c.find(([, k]) => k === 1) || [])[0] });
  }
  return out;
})();

const CORR_CASA = [[/Impuesto sobre Sociedades/i, null], [/multas/i, /multa|sanci[oó]n|recargo/i], [/donativos/i, /donativ|liberalidad/i], [/^Deterioros/i, /deterioro/i], [/^Reversión del 30/i, /30\s*%.*amortiz|Ley 16\/2012/i],
  [/^Amortizaciones/i, /amortiz/i], [/^Provisiones/i, /provisi[oó]n/i], [/gastos financieros/i, /gastos financieros/i], [/vinculadas/i, /vinculad/i], [/plazos/i, /plazos/i], [/dividendos/i, /dividend|art\.?\s*21\b/i],
  [/Otros gastos no deducibles/i, /fondos propios|15\s*\.?\s*[af]\)|no deducible/i]];

export function calcular200Cg(cu, is, pr, ctx = {}) {
  const man = is.m200 || {}, M = (k, d = 0) => { const v = man[k]; if (v === undefined || v === '') return d; const n = pn(v); return n === null ? v : n; };
  const rc = resultadoContable(cu), R = { man, rc, avisos: [], pr }, cas = pr ? pr.cas : null, P = (c) => (cas && cas[String(+c)] !== undefined ? cas[String(+c)] : undefined);
  const incnEj = rc.cifra; R.incnAnt = M('incnAnt', incnEj); R.erd = M('erd', R.incnAnt >= 10e6 ? 'NO' : 'SÍ'); R.tipo = M('tipo', 0.25);
  // D. correcciones calculadas con el balance
  const rev30 = P('00505');
  const div760 = r2(-suma(cu, ['760'], 'previo')), c545 = cu.filter((c) => c.cuenta.startsWith('545')).map((c) => r2(Math.max(0, Math.min(c.apertura || 0, c.haber || 0)))).reduce((a, b) => a + b, 0);
  const SB = (a, b) => [r2(suma(cu, a, 'previo')), r2(-suma(cu, b, 'previo'))];
  const [dtA, dtD] = SB(['693', '696', '697', '698', '699'], ['793', '796']), [amA, amD] = SB(['681900'], ['781900']), [prA, prD] = SB(['695900'], ['795900']), [viA, viD] = SB(['669900'], ['769900']);
  R.corrBal = [
    ['Gasto por Impuesto sobre Sociedades', 'art. 15.b)', 'Permanente', Math.max(0, rc.impuesto), Math.max(0, -rc.impuesto)],
    ['Gastos no deducibles – multas, sanciones y recargos', 'art. 15.c)', 'Permanente', M('multas', 0), 0], ['Gastos no deducibles – donativos y liberalidades', 'art. 15.e)', 'Permanente', M('donativos', 0), 0],
    ['Deterioros no deducibles', 'art. 13', 'Temporaria', dtA, dtD], ['Reversión del 30 % de la amortización contable (art. 7 Ley 16/2012) · casilla 00505', 'art. 7 Ley 16/2012', 'Temporaria', 0, M('rev30', rev30 || 0)],
    ['Amortizaciones – exceso sobre tablas', 'arts. 12 y 103', 'Temporaria', amA, amD], ['Provisiones no deducibles', 'art. 14', 'Temporaria', prA, prD], ['Operaciones vinculadas – ajuste a valor de mercado', 'art. 18', 'Permanente', viA, viD],
    ['Operaciones a plazos – criterio de caja', 'art. 11.4', 'Temporaria', r2(-suma(cu, ['700900'], 'previo')), r2(suma(cu, ['600900'], 'previo'))],
    ['Otros gastos no deducibles (art. 15.a y 15.f LIS)', 'art. 15', 'Permanente', r2(M('nd306') + M('nd307')), 0], ['Exención de dividendos de empresas del grupo y asociadas (art. 21 LIS)', 'art. 21', 'Permanente', 0, r2((div760 + c545) * 0.95)]];
  [1, 2, 3].forEach((i) => { if (man['ajT' + i] || M('ajA' + i) || M('ajD' + i)) R.corrBal.push([man['ajT' + i] || ('Otro ajuste ' + i), man['ajN' + i] || '', man['ajK' + i] || 'Permanente', M('ajA' + i), M('ajD' + i)]); });
  // correcciones del 200 presentado (casillas de las páginas de liquidación)
  const filasPdf = [];
  if (cas) DETALLE.forEach((f) => { const a = f.a ? (P(f.a) ?? 0) : 0, d = f.d ? (P(f.d) ?? 0) : 0; if (!a && !d) return;
    const soloDis = f.a === undefined || /exenci[oó]n|exent|dividend|30\s*%|Ley 16\/2012/i.test(f.l); filasPdf.push([f.l + ' (' + [f.a, f.d].filter(Boolean).join('/') + ')', '200 presentado', 'Permanente', soloDis && f.a === undefined ? 0 : a, d]); });
  // comparación línea a línea
  const libres = filasPdf.map((x, i) => i), cmp = [];
  R.corrBal.forEach((x) => {
    const regla = CORR_CASA.find(([rx]) => rx.test(x[0])); let pa = null, pd = null; const txt = [];
    if (cas) { pa = 0; pd = 0;
      if (regla && regla[1] === null) { pa = +P('00301') || 0; pd = +P('00302') || 0; txt.push('00301/00302'); }
      else if (regla) for (let j = libres.length - 1; j >= 0; j--) { const p = filasPdf[libres[j]]; if (regla[1].test(p[0])) { pa = r2(pa + p[3]); pd = r2(pd + p[4]); txt.unshift(p[0]); libres.splice(j, 1); } } }
    cmp.push({ t: x[0], n: x[1], k: x[2], ca: +x[3] || 0, cd: +x[4] || 0, pa, pd, casa: txt });
  });
  libres.forEach((i) => { const p = filasPdf[i]; cmp.push({ t: p[0], n: '200 presentado', k: p[2], ca: 0, cd: 0, pa: +p[3] || 0, pd: +p[4] || 0, casa: [], soloPdf: true }); });
  cmp.forEach((f) => { f.dif = f.pa === null ? null : r2((f.ca - f.cd) - (f.pa - f.pd)); });
  R.corrCmp = cmp.filter((f) => Math.abs(f.ca) > 0.005 || Math.abs(f.cd) > 0.005 || (f.pa !== null && (Math.abs(f.pa) > 0.005 || Math.abs(f.pd) > 0.005)));
  // qué correcciones van a la liquidación: con 200 presentado y «SÍ», el gasto por IS más las del PDF; si no, las del balance
  const usaPdf = !!cas && (man.corrPdf || 'SÍ') === 'SÍ';
  R.corr = usaPdf ? [R.corrBal[0]].concat(filasPdf.map((x) => [x[0], x[1], x[2], x[3], x[4]])) : R.corrBal;
  R.corrSrc = usaPdf ? 'gasto por IS de la PyG y el resto de correcciones del 200 presentado' : 'balance de sumas y saldos más lo escrito a mano';
  R.J57 = r2(R.corr.reduce((s, x) => s + (+x[3] || 0), 0)); R.K57 = r2(R.corr.reduce((s, x) => s + (+x[4] || 0), 0));
  // C. liquidación
  const D = (R.D = {}); D[32] = rc.resultado; D[33] = R.J57; D[34] = R.K57; D[35] = r2(D[32] + D[33] - D[34]);
  R.otrasPdf = 0;
  if (usaPdf && P('00500') !== undefined && P('00550') !== undefined) { const o = r2(P('00550') - (P('00500') + (R.corrCmp.some((f) => f.pa !== null) ? R.corrCmp.reduce((t, f) => t + (f.pa || 0), 0) : D[33]) - (R.corrCmp.some((f) => f.pd !== null) ? R.corrCmp.reduce((t, f) => t + (f.pd || 0), 0) : D[34]))); if (Math.abs(o) > 0.005) { R.otrasPdf = o; D[35] = r2(D[35] + o); } }
  // reserva de capitalización: la dotada en el 200 presentado o la escrita a mano
  const cap = P('01032'); R.capSrc = cap !== undefined && (man.capPdf || 'SÍ') === 'SÍ' ? 'casilla 01032 del 200 presentado' : 'escrita a mano (art. 25 LIS)'; D[36] = cap !== undefined && (man.capPdf || 'SÍ') === 'SÍ' ? cap : M('cap', 0);
  // E. bases imponibles negativas
  R.binAplica = man.binAplica || (cas ? (P('00547') !== undefined ? 'SÍ' : 'NO') : 'SÍ'); R.bin = []; const H23 = R.incnAnt > 60e6 ? 0.25 : R.incnAnt >= 20e6 ? 0.5 : 0.7, base = D[35] - D[36], H24 = base <= 0 ? 0 : r2(Math.min(base, Math.max(1e6, H23 * base))); let acum = 0;
  const pdfBin = pr ? Object.fromEntries((pr.bin || []).map((b) => [b.y, b.ini])) : null; R.binSrc = pdfBin ? (pr.bin && pr.bin.length ? 'bases pendientes al inicio del 200 presentado' : 'el 200 presentado no tiene bases negativas pendientes') : 'cuentas 121 del balance (saldo de apertura)';
  const ej = ctx.ej, anios = new Set(); for (let y = ej - 11; y <= ej - 1; y++) anios.add(y); if (pdfBin) Object.keys(pdfBin).forEach((y) => anios.add(+y));
  [...anios].sort((a, b) => a - b).forEach((y) => {
    const G0 = r2(-cu.filter((c) => new RegExp('^121.*' + y).test(c.cuenta + ' ' + c.nombre)).reduce((s, c) => s + (c.apertura || 0), 0)), mk = 'bin' + y, manual = man[mk] !== undefined && man[mk] !== '';
    const G = manual ? pn(man[mk]) : pdfBin && pdfBin[y] !== undefined ? pdfBin[y] : pdfBin ? 0 : G0, H = R.binAplica === 'NO' ? 0 : Math.min(G, Math.max(0, H24 - acum)); acum = r2(acum + H); R.bin.push([y, G, r2(H), r2(G - H), manual ? 'man' : pdfBin && pdfBin[y] !== undefined ? 'pdf' : 'bal']);
  });
  R.H22 = r2(R.bin.reduce((s, x) => s + x[2], 0)); R.H23 = H23; R.H24 = H24; D[37] = R.H22;
  // reserva de nivelación (art. 105 LIS)
  const O = (R.O = {}); O[22] = R.erd === 'SÍ' && R.tipo === 0.25 ? 'SÍ' : 'NO'; O[23] = Math.max(0, r2(D[35] - D[36] - D[37])); O[25] = r2(O[23] * 0.1); O[26] = 1e6; O[27] = O[22] !== 'SÍ' ? 0 : Math.min(O[25], O[26]);
  const min28 = man.minNiv === undefined || man.minNiv === '' ? null : pn(man.minNiv); O[29] = M('adicNiv'); O[30] = r2(O[29] - (min28 === null ? O[27] : Math.min(min28, O[27]))); D[38] = O[30];
  D[39] = r2(D[35] - D[36] - D[37] + D[38]); D[40] = R.tipo; D[41] = r2(Math.max(0, D[39]) * D[40]);
  // F. deducciones y bonificaciones
  const ded = [['Deducción por doble imposición internacional – imp. soportado', 'art. 31', '474100', '630100011'], ['Deducción por doble imposición internacional – dividendos', 'art. 32', '474110', '630100012'], ['Bonificación por rentas obtenidas en Ceuta y Melilla', 'art. 33', '474120', '630100013'],
    ['Bonificación por prestación de servicios públicos locales', 'art. 34', '474130', '630100014'], ['Deducción por actividades de I+D', 'art. 35.1', '4742', '630100002'], ['Deducción por innovación tecnológica', 'art. 35.2', '474300', '630100003'],
    ['Deducción por inversiones en producciones cinematográficas', 'art. 36', '474400', '630100004'], ['Deducción por creación de empleo', 'arts. 37 y 38', '474500', '630100005'], ['Deducción por inversiones en Canarias', 'Ley 20/1991', '474600', '630100006']];
  R.ded = ded.map(([t, n, pe, pg]) => ({ t, n, E: suma(cu, [pe], 'apertura'), F: suma(cu, [pg], 'haber') }));
  let sumH = 0; R.ded.slice(0, 4).forEach((x) => { x.G = D[41]; x.H = r2(Math.min(x.E + x.F, Math.max(0, x.G - sumH))); sumH = r2(sumH + x.H); x.I = 0; });
  D[42] = r2(R.ded.reduce((s, x) => s + (x.H || 0), 0)); D[43] = Math.max(0, r2(D[41] - D[42])); D[44] = r2(Math.max(0, D[39]) * 0.15);
  const id = R.ded[4]; id.G = r2(id.F > 0.1 * D[43] ? 0.5 * D[43] : 0.25 * D[43]); id.H = 0; id.I = r2(Math.min(id.E + id.F, Math.max(0, id.G)));
  let sumI = id.I; R.ded.slice(5).forEach((x) => { x.G = r2(0.25 * D[43]); x.H = 0; x.I = r2(Math.min(x.E + x.F, Math.max(0, x.G - sumI))); sumI = r2(sumI + x.I); }); R.ded.forEach((x) => { x.J = r2(x.E + x.F - (x.H || 0) - (x.I || 0)); });
  const I79 = r2(R.ded.reduce((s, x) => s + (x.I || 0), 0)), donat = r2(R.corr.filter((x) => /donativo/i.test(x[0])).reduce((s, x) => s + (+x[3] || 0), 0));
  R.dedDon = r2(donat * M('pctDon', 40) / 100); R.minLiq = R.incnAnt >= 20e6 ? D[44] : 0;
  const tope = Math.max(0, r2(D[43] - R.minLiq - R.dedDon)); D[45] = r2(Math.min(I79, id.G, tope)); D[46] = Math.max(0, r2(D[43] - D[45] - R.dedDon));
  // retenciones y pagos fraccionados
  const rd = retDetalle(cu), rp = retPagos(cu); D[48] = r2(rd.cm + rd.alq + rd.otros); R.retSrc = 'cargos de la 473 (retenciones)';
  const pf = ctx.pagos || []; D[49] = pf.length ? r2(pf.reduce((s, v) => s + v, 0)) : rp.pagos; R.pfSrc = pf.length ? 'modelos 202 del ejercicio en Presentados' : 'cargos de la subcuenta de pagos fraccionados de la 473';
  D[47] = r2(D[46] - D[48]); D[50] = r2(D[47] - D[49]); D[51] = D[50]; D[52] = D[51]; R.ingresar = Math.max(0, D[52]); R.devolver = D[52] < 0 ? -D[52] : 0;
  R.asiento = [['6300', 'Impuesto corriente (cuota líquida, casilla 00592)', D[46], null], ['473', 'H.P. retenciones y pagos a cuenta (retenciones + pagos fraccionados)', null, r2(D[48] + D[49])], ['4752', 'H.P. acreedora por Impuesto sobre Sociedades (a ingresar)', null, Math.max(0, D[52])], ['4709', 'H.P. deudora por devolución de impuestos (a devolver)', D[52] < 0 ? -D[52] : null, null]];
  return R;
}

export function crearM200({ fmt, esc }) {
  const money = (v) => (v === null || v === undefined ? '' : fmt(v)), guion = (v) => (Math.abs(v) < 0.005 ? '–' : fmt(v));
  const RAZON = { '500': 'Resultado de la PyG del balance', '301-414': 'Bloque D: gasto por IS y resto de correcciones', '550': '[00500] + aumentos − disminuciones', '1032': 'Reserva de capitalización (art. 25 LIS)', '547': 'Bases negativas (art. 26 LIS, bloque E): límite del 70 %/50 %/25 % con mínimo de 1 M€',
    '01033/01034': 'Reserva de nivelación ERD (art. 105 LIS)', '552': '[00550] − [01032] − [00547] ± reserva de nivelación', '558': 'Tipo de gravamen de la cabecera', '562': '[00552] × [00558]', '00563-00581': 'Bonificaciones y deducciones por doble imposición (bloque F)', '582': '[00562] − bonificaciones y DDI',
    '619': '15 % de la base: mínimo de la cuota líquida si la cifra de negocios llega a 20 M€ (art. 30 bis LIS)', '00588-00590': 'Deducciones I+D+i y donativos, con el límite del art. 39 y sin bajar de la cuota líquida mínima', '592': '[00582] − deducciones', '599': '[00592] − retenciones [01766]',
    '01785-01799': 'Cargos de las cuentas 473 de retenciones', '601': '[00601] + [00603] + [00605]: los 202 del ejercicio', '00611/00612': '[00599] − pagos fraccionados', '01586/01587': '= cuota diferencial', '00621/00622': '= resultado de la autoliquidación' };
  return function vista200Cg(e, ej, cu, is, pr, ctx) {
    const R = calcular200Cg(cu, is, pr, { ...ctx, ej }), D = R.D, man = R.man, cas = pr ? pr.cas : {}, K = (c) => (cas[String(+c)] !== undefined ? cas[String(+c)] : null);
    const inp = (k, v, o = {}) => `<input class="presin" ${o.txt ? '' : 'inputmode="decimal"'} data-is="m200|${esc(k)}" value="${v === undefined || v === null || v === '' ? '' : esc(String(v))}" placeholder="${o.ph ?? '0'}" style="width:${o.w || 14}ch;${o.txt ? 'text-align:left' : 'text-align:right'}">`;
    const sel = (k, v, ops) => `<select data-is="m200|${k}">${ops.map((o) => `<option${String(o) === String(v) ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
    const presTot = { '562': K('562'), '621': K('1586') ?? K('621'), '601': ['601', '603', '605'].some((c) => K(c) !== null) ? r2(['601', '603', '605'].reduce((s, c) => s + (K(c) || 0), 0)) : null, '01785-01799': K('1766'), '01033/01034': K('1033') === null && K('1034') === null ? null : r2((K('1033') || 0) - (K('1034') || 0)) };
    const valP = (c) => { if (c in presTot) return presTot[c]; const m = String(c).match(/^0*(\d{3,5})(?:[/-]|$)/); if (!m) return null; if (/-/.test(c) && !/\//.test(c)) return null; const k = String(+m[1]); return K(k); };
    const CC = R.corrCmp, tCC = (k) => r2(CC.reduce((s, f) => s + (f[k] || 0), 0)), hayPres = !!pr;
    const fila = (cas0, t, v, o = {}) => { const p = o.pres !== undefined ? o.pres : cas0 ? valP(cas0) : null, dif = p !== null && p !== undefined && typeof v === 'number' && !o.pct ? r2(v - p) : null;
      return `<tr class="${o.tot ? 'tot200' : ''}${o.res ? ' res200' : ''}"><td class="c">${cas0 ? `<span class="cas200">${esc(cas0)}</span>` : ''}</td><td>${esc(t)}</td><td class="n">${o.pct ? fmt(v * 100) + ' %' : money(v)}</td><td class="n">${p === null || p === undefined ? '' : o.pct ? fmt(p) + ' %' : money(p)}</td><td class="n ${dif !== null && Math.abs(dif) > 0.01 ? 'dif-ko' : ''}">${dif === null ? '' : money(dif)}</td><td class="razon">${esc(RAZON[cas0] || '')}</td></tr>`; };
    const cab = `<div class="cens-wrap"><table class="dash-tab m200t"><tbody>
      <tr><td>Ejercicio</td><td class="n">${ej}</td></tr>
      <tr><td>¿Entidad de reducida dimensión (art. 101 LIS)?</td><td class="n">${sel('erd', R.erd, ['SÍ', 'NO'])}</td></tr>
      <tr><td>Importe neto de la cifra de negocios del ejercicio anterior (€)</td><td class="n">${inp('incnAnt', man.incnAnt, { ph: fmt(R.rc.cifra) })}</td></tr>
      <tr><td>Tipo de gravamen aplicable</td><td class="n">${sel('tipo', String(R.tipo), ['0.25', '0.23', '0.15', '0.2', '0.1', '0.01'])}</td></tr>
      ${pr ? `<tr><td>Correcciones del bloque D (salvo el gasto por IS)</td><td class="n">${sel('corrPdf', man.corrPdf || 'SÍ', ['SÍ', 'NO'])} <span class="muted">SÍ = del 200 presentado · NO = del balance</span></td></tr>
      <tr><td>¿Aplicar la compensación de bases imponibles negativas (00547)?</td><td class="n">${sel('binAplica', R.binAplica, ['SÍ', 'NO'])} <span class="muted">la compensación es voluntaria: por defecto, la que hizo el 200 presentado</span></td></tr>
      <tr><td>Reserva de capitalización (01032)</td><td class="n">${sel('capPdf', man.capPdf || 'SÍ', ['SÍ', 'NO'])} <span class="muted">SÍ = la del 200 presentado · NO = la escrita a mano</span></td></tr>` : ''}
      <tr><td colspan="2" class="muted">Correcciones: ${esc(R.corrSrc)} · Reserva de capitalización: ${esc(R.capSrc)} · Bases negativas: ${esc(R.binSrc)} · Pagos fraccionados: ${esc(R.pfSrc)} · Retenciones: ${esc(R.retSrc)}</td></tr>
      <tr><td>Importe a ingresar (€)</td><td class="n">${money(R.ingresar)}</td></tr><tr><td>Importe a devolver (€)</td><td class="n">${money(R.devolver)}</td></tr></tbody></table></div>`;
    const corrP = (k) => (hayPres && CC.some((f) => f.pa !== null) ? tCC(k) : null);
    const liq = `<div class="cens-wrap"><table class="dash-tab m200t"><thead><tr><th>Casilla</th><th>Concepto</th><th>Calculado €</th><th>Presentado (PDF) €</th><th>Diferencia</th><th>Cómo se obtiene</th></tr></thead><tbody>
      ${fila('500', 'Resultado de la cuenta de pérdidas y ganancias (después del Impuesto sobre Sociedades)', D[32])}${fila('301-414', 'Aumentos por correcciones al resultado contable (detalle bloque D)', D[33], { pres: corrP('pa') })}
      ${fila('301-414', 'Disminuciones por correcciones al resultado contable (detalle bloque D)', D[34], { pres: corrP('pd') })}${R.otrasPdf ? fila('', 'Otras correcciones del 200 presentado no detalladas', R.otrasPdf, { pres: R.otrasPdf }) : ''}
      ${fila('550', 'Base imponible antes de la reserva de capitalización y compensación de BIN', D[35], { tot: 1 })}${fila('1032', 'Reducción por reserva de capitalización (art. 25 LIS)', D[36])}${fila('547', 'Compensación de bases imponibles negativas (detalle bloque E)', D[37])}
      ${fila('01033/01034', 'Reserva de nivelación ERD (art. 105 LIS): adición (+) / minoración (−)', D[38])}${fila('552', 'BASE IMPONIBLE', D[39], { tot: 1 })}${fila('558', 'Tipo de gravamen', D[40], { pct: 1, pres: K('558') })}${fila('562', 'Cuota íntegra', D[41], { tot: 1 })}
      ${fila('00563-00581', 'Bonificaciones y deducciones por doble imposición (detalle bloque F)', D[42])}${fila('582', 'Cuota íntegra ajustada positiva', D[43])}${fila('619', 'Cuota líquida mínima (15 % de la base imponible, art. 30 bis LIS)', D[44])}
      ${fila('00588-00590', 'Deducciones para incentivar determinadas actividades (detalle bloque F)', D[45], { pres: K('588') })}${fila('592', 'CUOTA LÍQUIDA', D[46], { tot: 1 })}${fila('599', 'Cuota del ejercicio a ingresar o a devolver', D[47])}
      ${fila('01785-01799', 'Retenciones e ingresos a cuenta del ejercicio', D[48])}${fila('601', 'Pagos fraccionados (modelo 202)', D[49])}${fila('00611/00612', 'Cuota diferencial', D[50], { tot: 1, pres: K('611') })}
      ${fila('01586/01587', 'Resultado de la autoliquidación', D[51], { pres: K('1586') })}${fila('00621/00622', 'RESULTADO (líquido a ingresar o a devolver)', D[52], { res: 1, pres: K('621') })}</tbody></table></div>`;
    const sp = '<span class="muted">sin presentar</span>';
    const corr = `<p class="muted">Calculado = balance de sumas y saldos + importes a mano. Presentado = casillas del 200 presentado. A la liquidación van: ${esc(R.corrSrc)}.</p><div class="cens-wrap"><table class="dash-tab m200t"><thead><tr><th rowspan="2">Concepto</th><th rowspan="2">Norma (LIS)</th><th rowspan="2">Naturaleza</th><th colspan="2">Calculado</th><th colspan="2">Presentado</th><th rowspan="2">Diferencia €</th></tr>
      <tr><th>Aumento €</th><th>Disminución €</th><th>Aumento €</th><th>Disminución €</th></tr></thead><tbody>
      ${CC.map((f) => `<tr><td title="${esc(f.casa.length ? 'En el 200 presentado: ' + f.casa.join(' · ') : '')}">${esc(f.t)}${f.soloPdf ? ' <span class="muted">(solo en el presentado)</span>' : ''}</td><td class="c">${esc(f.n)}</td><td class="c">${esc(f.k)}</td><td class="n">${guion(f.ca)}</td><td class="n">${guion(f.cd)}</td><td class="n">${f.pa === null ? sp : guion(f.pa)}</td><td class="n">${f.pd === null ? '' : guion(f.pd)}</td><td class="n ${f.dif !== null && Math.abs(f.dif) > 0.005 ? 'dif-ko' : ''}">${f.dif === null ? '' : guion(f.dif)}</td></tr>`).join('')}
      ${[['multas', 'Multas, sanciones y recargos · a mano', 'art. 15.c)'], ['donativos', 'Donativos y liberalidades · a mano', 'art. 15.e)'], ['nd306', 'Retribución de fondos propios (art. 15.a) · a mano', 'art. 15.a)'], ['nd307', 'Otros gastos no deducibles · a mano', 'art. 15']].map(([k, t, n]) => `<tr><td>${t}</td><td class="c">${n}</td><td class="c">Permanente</td><td class="n">${inp(k, man[k])}</td><td></td><td></td><td></td><td></td></tr>`).join('')}
      ${[1, 2, 3].map((i) => `<tr><td>${inp('ajT' + i, man['ajT' + i], { txt: 1, ph: 'Otro ajuste (concepto)', w: 36 })}</td><td class="c">${inp('ajN' + i, man['ajN' + i], { txt: 1, ph: 'art.', w: 10 })}</td><td class="c">${sel('ajK' + i, man['ajK' + i] || 'Permanente', ['Permanente', 'Temporaria'])}</td><td class="n">${inp('ajA' + i, man['ajA' + i])}</td><td class="n">${inp('ajD' + i, man['ajD' + i])}</td><td></td><td></td><td></td></tr>`).join('')}
      <tr class="tot200"><td colspan="3">TOTALES</td><td class="n">${money(tCC('ca'))}</td><td class="n">${money(tCC('cd'))}</td><td class="n">${hayPres ? money(tCC('pa')) : sp}</td><td class="n">${hayPres ? money(tCC('pd')) : ''}</td><td class="n ${hayPres && Math.abs(tCC('dif')) > 0.005 ? 'dif-ko' : ''}">${hayPres ? money(tCC('dif')) : ''}</td></tr>
      <tr><td colspan="3">Totales que van a la liquidación (casillas 00301-00414)</td><td class="n">${money(R.J57)}</td><td class="n">${money(R.K57)}</td><td colspan="3"></td></tr></tbody></table></div>`;
    const capit = `<div class="cens-wrap"><table class="dash-tab m200t"><tbody><tr><td>Reserva de capitalización (casilla 01032) · ${esc(R.capSrc)}</td><td class="n">${money(D[36])}</td></tr><tr><td>Importe escrito a mano (si no hay 200 presentado o eliges NO)</td><td class="n">${inp('cap', man.cap)}</td></tr></tbody></table></div>`;
    const bin = `<p class="muted">Límite de compensación: ${fmt(R.H23 * 100)} % de la base previa con mínimo de 1.000.000 € → ${money(R.H24)}.</p><div class="cens-wrap"><table class="dash-tab m200t"><thead><tr><th>Año de origen</th><th>Pendiente al inicio €</th><th>Aplicada €</th><th>Pendiente futuro €</th><th>Fuente</th><th>A mano €</th></tr></thead><tbody>
      ${R.bin.filter((b) => b[1] || b[2] || b[3] || man['bin' + b[0]] !== undefined).map((b) => `<tr><td class="c">${b[0]}</td><td class="n">${money(b[1])}</td><td class="n">${money(b[2])}</td><td class="n">${money(b[3])}</td><td class="c">${esc({ pdf: '200 presentado', bal: 'balance', man: 'a mano' }[b[4]] || '')}</td><td class="n">${inp('bin' + b[0], man['bin' + b[0]])}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Sin bases imponibles negativas pendientes.</td></tr>'}
      <tr class="tot200"><td>Total aplicado</td><td></td><td class="n">${money(R.H22)}</td><td colspan="3"></td></tr></tbody></table></div>`;
    const nivel = `<div class="cens-wrap"><table class="dash-tab m200t"><tbody><tr><td>¿Puede aplicar reserva de nivelación (ERD y tipo 25 %)?</td><td class="n">${R.O[22]}</td></tr><tr><td>Máximo de la reserva (10 % de la base, hasta 1.000.000 €)</td><td class="n">${money(R.O[27])}</td></tr>
      <tr><td>Minoración a aplicar (si se deja vacío, el máximo)</td><td class="n">${inp('minNiv', man.minNiv)}</td></tr><tr><td>Adición por incumplimiento</td><td class="n">${inp('adicNiv', man.adicNiv)}</td></tr><tr class="tot200"><td>Resultado de la reserva de nivelación (01033/01034)</td><td class="n">${money(R.O[30])}</td></tr></tbody></table></div>`;
    const ded = `<div class="cens-wrap"><table class="dash-tab m200t"><thead><tr><th>Concepto</th><th>Norma</th><th>Pendiente (474) €</th><th>Generada (6301) €</th><th>Aplicada en cuota íntegra €</th><th>Aplicada como deducción €</th><th>Pendiente futuro €</th></tr></thead><tbody>
      ${R.ded.map((x) => `<tr><td>${esc(x.t)}</td><td class="c">${esc(x.n)}</td><td class="n">${guion(x.E)}</td><td class="n">${guion(x.F)}</td><td class="n">${guion(x.H || 0)}</td><td class="n">${guion(x.I || 0)}</td><td class="n">${guion(x.J)}</td></tr>`).join('')}</tbody></table></div>`;
    const asi = `<div class="cens-wrap"><table class="dash-tab m200t"><thead><tr><th>Cuenta</th><th>Concepto</th><th>Debe €</th><th>Haber €</th></tr></thead><tbody>${R.asiento.filter((a) => (a[2] || a[3])).map((a) => `<tr><td class="c">${a[0]}</td><td>${esc(a[1])}</td><td class="n">${a[2] === null ? '' : money(a[2])}</td><td class="n">${a[3] === null ? '' : money(a[3])}</td></tr>`).join('')}</tbody></table></div>`;
    const blk = (t, c) => `<div class="card cens-aeat"><h3 style="margin-top:0">${t}</h3>${c}</div>`;
    return blk('A. Cabecera y datos del ejercicio', cab) + blk('C. Liquidación del Impuesto sobre Sociedades', liq) + blk('D. Correcciones al resultado contable', corr) + blk('Reserva de capitalización (art. 25 LIS)', capit)
      + blk('E. Bases imponibles negativas (art. 26 LIS)', bin) + blk('Reserva de nivelación (art. 105 LIS)', nivel) + blk('F. Deducciones y bonificaciones', ded) + blk('G. Asiento del impuesto', asi);
  };
}
