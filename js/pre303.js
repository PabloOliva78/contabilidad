// Pre-303 desde los libros del SII: reglas de la AEAT («Información precumplimentada del 303», ejercicio 2026,
// https://sede.agenciatributaria.gob.es/Sede/iva/pre-303/2026.html) aplicadas a los libros de emitidas y recibidas importados.
// Devuelve, por casilla, base, cuota y las facturas que la forman. Es una réplica: la última palabra la tiene la Sede.
import { numero, fechaIso, vigente } from './sii.js?v=2';

const lim = (x) => Math.round(x * 100) / 100 + 0;
const g = (raw, k) => (raw ? raw[k] : undefined);
const num = (raw, k) => numero(g(raw, k));
const esSi = (v) => /^(s[ií]|true|1)$/i.test(String(v ?? '').trim());
const tipoFra = (raw) => (String(g(raw, 'Tipo de factura') ?? '').toUpperCase().match(/\b(F[1-6]|R[1-5]|LC|AJ)\b/) || [''])[0];
const clave = (raw) => { const m = String(g(raw, 'Clave de Régimen Especial') ?? '').match(/\d+/); return m ? m[0].padStart(2, '0') : ''; };

// meses de un periodo del libro ('01'…'12' o '1T'…'4T')
export function mesesDe(p) {
  const s = String(p ?? '').trim().toUpperCase();
  if (/^\d{1,2}$/.test(s)) return [Number(s)];
  const m = /^([1-4])T$/.exec(s); if (m) return [0, 1, 2].map((i) => (Number(m[1]) - 1) * 3 + 1 + i);
  return [];
}
export const PERIODOS = [['1T', '1.er trimestre'], ['2T', '2.º trimestre'], ['3T', '3.er trimestre'], ['4T', '4.º trimestre'], ...Array.from({ length: 12 }, (_, i) => [String(i + 1).padStart(2, '0'), `Mes ${i + 1}`])];

// líneas de desglose de una factura emitida: [{p:'Factura'|'Servicio'|'Bienes', to, tipo, base, cuota, rec, cuotaRec}]
function lineasE(raw) {
  const out = [];
  for (const p of ['Factura', 'Servicio', 'Bienes']) {
    const to = String(g(raw, `(${p}) Tipo No Exenta`) ?? '').trim().toUpperCase();
    for (let i = 1; i <= 12; i++) {
      const base = num(raw, `(${p}) Base Imponible ${i}`), cuota = num(raw, `(${p}) Cuota Repercutida ${i}`);
      const tipo = g(raw, `(${p}) Tipo Impositivo ${i}`) ?? g(raw, `(${p}) Tipo Impositivo(%) ${i}`);
      if (!base && !cuota && (tipo === undefined || tipo === '')) continue;
      out.push({ p, to, tipo: numero(tipo), base, cuota, rec: num(raw, `(${p}) Tipo de Recargo de Equivalencia ${i}`), cuotaRec: num(raw, `(${p}) Cuota Recargo Equivalencia ${i}`) });
    }
  }
  return out;
}
// líneas de una factura recibida: [{isp, tipo, base, cuota, inv}]
function lineasR(raw) {
  const out = [];
  for (let i = 1; i <= 12; i++) {
    const base = num(raw, `(NO ISP) Base Imponible${i}`), cuota = num(raw, `(NO ISP) Cuota Soportada${i}`);
    if (base || cuota) out.push({ isp: false, tipo: num(raw, `(NO ISP) Tipo Impositivo${i}`), base, cuota, inv: esSi(g(raw, `(NO ISP) Bien Inversión${i}`)), rec: num(raw, `(NO ISP) Cuota Recargo Equivalencia${i}`) });
  }
  for (let i = 1; i <= 12; i++) {
    const base = num(raw, `(ISP) Base Imponible${i}`), cuota = num(raw, `(ISP) Cuota Soportada${i}`);
    if (base || cuota) out.push({ isp: true, tipo: num(raw, `(ISP) Tipo Impositivo(%)${i}`), base, cuota, inv: esSi(g(raw, `(ISP) Bien Inversión${i}`)), rec: 0 });
  }
  return out;
}

export const CASILLAS = [
  // [clave, bloque, casilla base, casilla cuota, texto]
  ['dev0', 'dev', '150', '152', 'Base e IVA al 0 %'],
  ['dev4', 'dev', '1', '3', 'Base e IVA al 4 %'],
  ['dev10', 'dev', '4', '6', 'Base e IVA al 10 %'],
  ['dev21', 'dev', '7', '9', 'Base e IVA al 21 %'],
  ['aib', 'dev', '10', '11', 'Adquisiciones intracomunitarias de bienes y servicios'],
  ['isp', 'dev', '12', '13', 'Otras operaciones con inversión del sujeto pasivo'],
  ['mod', 'dev', '14', '15', 'Modificación de bases y cuotas'],
  ['r175', 'dev', '156', '158', 'Recargo de equivalencia al 1,75 %'],
  ['r05', 'dev', '168', '170', 'Recargo de equivalencia al 0,5 %'],
  ['r14', 'dev', '19', '21', 'Recargo de equivalencia al 1,4 %'],
  ['r52', 'dev', '22', '24', 'Recargo de equivalencia al 5,2 %'],
  ['rmod', 'dev', '25', '26', 'Modificación de bases y cuotas del recargo'],
  ['d_int', 'ded', '28', '29', 'Cuotas soportadas en operaciones interiores corrientes'],
  ['d_intbi', 'ded', '30', '31', 'Cuotas soportadas en operaciones interiores con bienes de inversión'],
  ['d_imp', 'ded', '32', '33', 'Cuotas soportadas en importaciones de bienes corrientes'],
  ['d_impbi', 'ded', '34', '35', 'Cuotas soportadas en importaciones de bienes de inversión'],
  ['d_aib', 'ded', '36', '37', 'Cuotas soportadas en adquisiciones intracomunitarias corrientes'],
  ['d_aibbi', 'ded', '38', '39', 'Cuotas soportadas en adquisiciones intracomunitarias de bienes de inversión'],
  ['d_rect', 'ded', '40', '41', 'Rectificación de deducciones'],
  ['d_reagp', 'ded', '', '42', 'Compensaciones del régimen especial de agricultura, ganadería y pesca'],
];

// un registro por factura (si varios archivos repiten una factura, vale la del último)
const unicos = (rs) => [...new Map(rs.map((r) => [[r.ej, r.per, r.factura, r.nif].join('|'), r])).values()];

export function calcularPre303(registrosE, registrosR, ej, per) {
  registrosE = unicos(registrosE); registrosR = unicos(registrosR);
  const meses = mesesDe(per);
  const acc = {}; const add = (k, r, base, cuota, nota) => { const a = acc[k] || (acc[k] = { base: 0, cuota: 0, det: [] }); a.base += base; a.cuota += cuota; a.det.push({ r, base: lim(base), cuota: lim(cuota), nota: nota || '' }); };
  const enPeriodo = (ejR, perR) => Number(ejR) === Number(ej) && mesesDe(perR).some((m) => meses.includes(m));
  const enFecha = (iso, ejR, perR) => { const m = /^(\d{4})-(\d{2})/.exec(iso || ''); return m ? Number(m[1]) === Number(ej) && meses.includes(Number(m[2])) : enPeriodo(ejR, perR); };

  // ---------- emitidas (IVA devengado) ----------
  for (const r of registrosE.filter(vigente)) {
    const raw = r.raw || {}, tf = tipoFra(raw), cv = clave(raw) || '01', esR = /^R[1-5]$/.test(tf);
    const lineas = lineasE(raw).filter((l) => l.to !== 'S2'); // S2 = inversión del sujeto pasivo: no lleva IVA repercutido
    const fo = fechaIso(g(raw, 'Fecha Operacion')) || fechaIso(g(raw, 'Fecha Expedición')) || r.fecha;
    if (esR) {
      if (!enPeriodo(r.ej, r.per)) continue;
      const br = num(raw, 'Base Rectificada'), cr = num(raw, 'Cuota Rectificada'), sust = /sustituci/i.test(String(g(raw, 'Tipo de Factura Rectificativa') ?? '')) || /^S$/i.test(String(g(raw, 'Tipo de Factura Rectificativa') ?? ''));
      let primera = true;
      for (const l of lineas) {
        if (l.rec) { add('rmod', r, l.base - (sust && primera ? br : 0), l.cuotaRec - (sust && primera ? cr : 0), tf); primera = false; continue; }
        if (!l.cuota && !l.base) continue;
        add('mod', r, l.base - (sust && primera ? br : 0), l.cuota - (sust && primera ? cr : 0), tf); primera = false;
      }
      continue;
    }
    if (!/^F[124]$/.test(tf) || !enFecha(fo, r.ej, r.per)) continue;
    for (const l of lineas) {
      if (l.rec && l.cuota > 0) { // línea con recargo de equivalencia
        const k = Math.abs(l.rec - 5.2) < 0.01 ? 'r52' : Math.abs(l.rec - 1.4) < 0.01 ? 'r14' : Math.abs(l.rec - 0.5) < 0.01 ? 'r05' : Math.abs(l.rec - 1.75) < 0.01 ? 'r175' : '';
        if (k && l.base > 0) add(k, r, l.base, l.cuotaRec, 'recargo');
        // la base de la línea también va a su tipo general
      }
      if (l.base < 0 && l.cuota <= 0) { add('mod', r, l.base, l.cuota, 'negativa'); continue; }
      if (l.cuota > 0 || Math.abs(l.tipo) < 0.001) {
        if (Math.abs(l.tipo) < 0.001) { if (l.base > 0 && l.to === 'S1' && cv === '01') add('dev0', r, l.base, 0); continue; }
        const k = Math.abs(l.tipo - 4) < 0.01 ? 'dev4' : Math.abs(l.tipo - 10) < 0.01 ? 'dev10' : Math.abs(l.tipo - 21) < 0.01 ? 'dev21' : '';
        if (k) add(k, r, l.base, l.cuota);
      }
    }
  }

  // ---------- recibidas (IVA deducible y operaciones con inversión) ----------
  for (const r of registrosR.filter(vigente)) {
    const raw = r.raw || {}, tf = tipoFra(raw), cv = clave(raw), esR = /^R[1-5]$/.test(tf);
    const posterior = esSi(g(raw, 'Factura a deducir en periodo posterior'));
    const ejP = posterior ? Number(g(raw, 'Ejercicio de deducción')) || r.ej : r.ej, perP = posterior ? String(g(raw, 'Periodo de deducción') ?? r.per) : r.per;
    if (!enPeriodo(ejP, perP)) continue;
    const lineas = lineasR(raw);
    const sop = lineas.reduce((a, l) => a + l.cuota, 0), dedRaw = g(raw, 'Cuota Deducible');
    const f = dedRaw === undefined || dedRaw === '' ? 1 : (sop ? Math.min(1, Math.max(0, num(raw, 'Cuota Deducible') / sop)) : 0); // parte deducible de la cuota soportada
    const br = num(raw, 'Base Rectificada'), cr = num(raw, 'Cuota Rectificada'), sust = /sustituci|^S$/i.test(String(g(raw, 'Tipo de Factura Rectificativa') ?? ''));
    if (esR) {
      let primera = true;
      for (const l of lineas) {
        if (!l.cuota && !l.base) continue;
        const dB = l.base - (sust && primera ? br : 0), dC = l.cuota - (sust && primera ? cr : 0);
        add('d_rect', r, dB, dC * f, tf); primera = false;
        if (cv === '09' && !l.isp) add('mod', r, dB, dC, 'AIB ' + tf);
        else if (l.isp) add('mod', r, dB, dC, 'ISP ' + tf);
      }
      continue;
    }
    for (const l of lineas) {
      const cd = l.cuota * f;
      if (l.cuota < 0) { add('d_rect', r, l.base, cd, 'negativa'); if (cv === '09' && !l.isp) add('mod', r, l.base, l.cuota, 'AIB negativa'); else if (l.isp) add('mod', r, l.base, l.cuota, 'ISP negativa'); continue; }
      if (l.cuota <= 0) continue;
      if (tf === 'F5' || tf === 'LC') { add(l.inv ? 'd_impbi' : 'd_imp', r, l.base, cd); continue; }
      if (!/^F[1346]$/.test(tf)) continue;
      if (cv === '02') { add('d_reagp', r, 0, cd, 'REAGP'); continue; }
      if (cv === '09' && !l.isp) { if (tf === 'F1') { add('aib', r, l.base, l.cuota); add(l.inv ? 'd_aibbi' : 'd_aib', r, l.base, cd); } continue; }
      if (l.isp) add('isp', r, l.base, l.cuota);
      add(l.inv ? 'd_intbi' : 'd_int', r, l.base, cd);
    }
  }

  const res = {};
  for (const [k, , , , ] of CASILLAS) { const a = acc[k]; res[k] = a ? { base: lim(a.base), cuota: lim(a.cuota), det: a.det } : { base: 0, cuota: 0, det: [] }; }
  const sum = (ks, c) => lim(ks.reduce((a, k) => a + res[k][c], 0));
  const totDev = sum(['dev0', 'dev4', 'dev10', 'dev21', 'aib', 'isp', 'mod', 'r175', 'r05', 'r14', 'r52', 'rmod'], 'cuota');
  const totDed = sum(['d_int', 'd_intbi', 'd_imp', 'd_impbi', 'd_aib', 'd_aibbi', 'd_rect', 'd_reagp'], 'cuota');
  return { filas: res, totDev, totDed, dif: lim(totDev - totDed) };
}
