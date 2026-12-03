// Lectura de los PDF de autoliquidaciones presentadas (justificante de la AEAT).
// Devuelve el registro de la presentación (página 1) y las casillas del modelo (resto de páginas).
// Sirve en el navegador y en Node: se le pasa el documento ya abierto con pdf.js.

const NUM = /^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$/;
const esValor = (s) => NUM.test(s);
const ID = /^\d{1,5}$/;

async function items(page) {
  const c = await page.getTextContent();
  return c.items.filter((i) => i.str.trim()).map((i) => ({ s: i.str.trim(), x: i.transform[4], y: i.transform[5], w: i.width, h: Math.abs(i.transform[0]) }));
}
function lineas(its) {
  const rows = new Map();
  for (const i of its) { const k = Math.round(i.y / 3); (rows.get(k) || rows.set(k, []).get(k)).push(i); }
  return [...rows.keys()].sort((a, b) => b - a).map((k) => rows.get(k).sort((a, b) => a.x - b.x));
}
const texto = (l) => l.map((i) => i.s).join(' | ');

// Casillas: cada número "grande" (tamaño de valor) se asocia con la etiqueta de casilla (tamaño pequeño) de su caja
export function casillas(its) {
  // altura de letra de los importes (la más frecuente entre los números con decimales)
  const cuenta = {};
  for (const i of its) if (/,\d{2}$/.test(i.s) && esValor(i.s)) { const k = Math.round(i.h * 10) / 10; cuenta[k] = (cuenta[k] || 0) + 1; }
  const grande = +(Object.entries(cuenta).sort((a, b) => b[1] - a[1])[0] || [0])[0];  const ids = its.filter((i) => ID.test(i.s) && i.h < grande - 0.5);
  const vals = its.filter((i) => esValor(i.s) && Math.abs(i.h - grande) < 0.6);
  const out = {};
  for (const v of vals) {
    // 1) misma fila, la etiqueta más cercana por la izquierda
    let c = ids.filter((d) => Math.abs(d.y - v.y) <= 5 && d.x < v.x + 1).sort((a, b) => b.x - a.x)[0];
    // 2) etiqueta encima de la caja del valor
    if (!c) c = ids.filter((d) => d.y > v.y && d.y - v.y <= 16 && d.x <= v.x + v.w && d.x >= v.x - 80).sort((a, b) => (a.y - v.y) - (b.y - v.y) || b.x - a.x)[0];
    if (!c) continue;
    const n = v.s.includes(',') || v.s.includes('.') ? parseFloat(v.s.replace(/\./g, '').replace(',', '.')) : parseInt(v.s, 10);
    const k = c.s.length <= 2 ? c.s.padStart(2, '0') : c.s;
    if (!(k in out)) out[k] = n; // la primera (más cercana) manda
  }
  return out;
}

const val = (ls, re) => { for (const l of ls) { const t = texto(l); const m = re.exec(t); if (m) return m[1].trim(); } return ''; };

export function registro(its) {
  const ls = lineas(its), t = ls.map(texto);
  const modelo = (/Modelo\s*\|?\s*([0-9A-Za-z]{3})/i.exec(t.join(' ')) || [])[1] || '';
  const f = val(ls, /Presentación realizada el:?\s*\|?\s*(\d{2}-\d{2}-\d{4}) a las (\d{2}:\d{2}:\d{2})/);
  const m = /Presentación realizada el:?\s*\|?\s*(\d{2})-(\d{2})-(\d{4}) a las (\d{2}:\d{2}:\d{2})/.exec(t.join('\n'));
  return {
    modelo,
    fecha: m ? `${m[3]}-${m[2]}-${m[1]}` : '', hora: m ? m[4] : '',
    expediente: val(ls, /Expediente\/Referencia[^|]*\|\s*(\S+)/),
    csv: val(ls, /Código Seguro de Verificación:\s*\|\s*(\S+)/),
    justificante: val(ls, /Número de justificante:\s*\|\s*(\S+)/),
    via: val(ls, /Vía de entrada:\s*\|\s*(.+)$/),
    nifPresentador: val(ls, /NIF Presentador:\s*\|\s*(\S+)/),
    presentador: val(ls, /Apellidos y Nombre \/ Razón social:\s*\|\s*(.+)$/),
    calidad: val(ls, /En calidad de:\s*\|\s*(.+)$/),
    tipo: t.find((x) => /^(DOMICILIACIÓN|SOLICITUD|INGRESO|NEGATIVA|COMPENSACIÓN|SIN ACTIVIDAD)/i.test(x)) || '',
    _f: f,
  };
}

// Devengo: ejercicio y período, NIF y razón social del declarante
export function devengo(its) {
  const ls = lineas(its), t = ls.map(texto).join('\n');
  const toks = ls.flatMap((l) => l.map((i) => i.s));
  const ej = (/\b(20\d{2})\b/.exec(t) || [])[1] || '';
  let per = '';
  const k = toks.findIndex((s) => /^Per[ií]odo\b/i.test(s));
  if (k >= 0) {
    const inline = /Per[ií]odo[ .]*(\d{1,2}|[0-4]T|[123]P|0A)$/i.exec(toks[k]);
    if (inline) per = inline[1];
    else for (const s of toks.slice(k + 1, k + 12)) { if (/^(\d{1,2}|[0-4]T|[123]P|0A)$/.test(s) && s !== ej) { per = s; break; } }
  }
  const nif = (/\b([ABCDEFGHJNPQRSUVW]\d{7}[0-9A-J]|\d{8}[A-Z])\b/.exec(t) || [])[1] || '';
  return { ejercicio: ej, periodo: per, nif };
}
// --- Formatos distintos al de la hoja de justificante estándar (impuestos especiales: 592 y A22) ---
const num = (x) => (x.includes(',') ? parseFloat(x.replace(/\./g, '').replace(',', '.')) : parseFloat(x));
const grupos = (t) => t.match(/-?\d[\d.]*,\d+|-?\d+(?:\.\d+)?/g) || [];

function leer592(pags) {
  const t = pags.flatMap((its) => lineas(its).map(texto));
  const T = t.join('\n');
  const f = /presentada el día:\s*\|\s*(\d{2})-(\d{2})-(\d{4})\s*\|\s*a las:\s*\|\s*(\d{2}:\d{2}:\d{2})/.exec(T) || [];
  const ep = t.find((l) => /^\d+\s*\|\s*P\d\b/.test(l)) || '';
  const n = grupos(ep.replace(/^\d+\s*\|\s*P\d[^|]*\|/, '')).map(num);
  const c = {};
  if (n.length >= 5) { c['02'] = n[0]; c['03'] = n[1]; c['04'] = n[2]; c['05'] = n[3]; if (n.length >= 6) c['06'] = n[4]; c['08'] = n[n.length - 1]; }
  return {
    registro: { modelo: '592', fecha: f[1] ? `${f[3]}-${f[2]}-${f[1]}` : '', hora: f[4] || '', csv: (/Código Seguro de Verificación:\s*\|\s*(\S+)/.exec(T) || [])[1] || '', justificante: (/Número de Referencia:\s*\|\s*(\S+)/.exec(T) || [])[1] || '', expediente: '', via: '', nifPresentador: '', presentador: '', calidad: '', tipo: /Ingreso/i.test(T) ? 'INGRESO' : '' },
    devengo: { ejercicio: (/Ejercicio:\s*\|\s*(\d{4})/.exec(T) || [])[1] || '', periodo: (/Periodo:\s*\|\s*(\d{1,2})\b/.exec(T) || [])[1] || '', nif: (/N\.I\.F\.:\s*\|\s*(\S+)/.exec(T) || [])[1] || '' },
    casillas: c,
  };
}
function leerA22(pags) {
  const t = pags.flatMap((its) => lineas(its).map(texto));
  const T = t.join('\n');
  const f = /EL DÍA:\s*\|\s*(\d{2})\/(\d{2})\/(\d{4})\s*\|\s*A LAS:\s*\|\s*(\d{2}:\d{2}:\d{2})/.exec(T) || [];
  const tot = t.find((l) => /^Totales:/.test(l)) || '';
  const n = tot.split('|').slice(1).map((x) => x.trim()).filter((x) => /\d/.test(x)).map(num);
  const c = {};
  if (n.length >= 6) { c.ADQ = n[0]; c.KGA = n[1]; c.SDP = n[2]; c.UV = n[3]; c.KGV = n[4]; c.IMP = n[5]; }
  const imp = (/Importe total:\s*\|\s*([\d.,]+)/.exec(T) || [])[1];
  if (imp && c.IMP === undefined) c.IMP = num(imp);
  return {
    registro: { modelo: 'A22', fecha: f[1] ? `${f[3]}-${f[2]}-${f[1]}` : '', hora: f[4] || '', csv: (/CODIGO SEGURO DE VERIFICACIÓN:\s*\|\s*(\S+)/i.exec(T) || [])[1] || '', justificante: (/Nº\. de solicitud del periodo:\s*\|\s*(\S+)/.exec(T) || [])[1] ? 'A22-' + (/Ejercicio:\s*\|\s*(\d{4})/.exec(T) || [])[1] + '-' + (/Periodo:\s*\|\s*(\S+)/.exec(T) || [])[1] + '-' + (/Nº\. de solicitud del periodo:\s*\|\s*(\S+)/.exec(T) || [])[1] : '', expediente: '', via: '', nifPresentador: '', presentador: '', calidad: '', tipo: 'SOLICITUD DE DEVOLUCIÓN' },
    devengo: { ejercicio: (/Ejercicio:\s*\|\s*(\d{4})/.exec(T) || [])[1] || '', periodo: (/Periodo:\s*\|\s*(\S+)\s*\|/.exec(T) || [])[1] || '', nif: (/N\.I\.F\.:\s*\|\s*(\S+)/.exec(T) || [])[1] || '' },
    casillas: c,
  };
}
// 583 (impuesto sobre el valor de la producción de energía eléctrica): suma de las instalaciones del detalle
function leer583(pags) {
  const t = pags.flatMap((its) => lineas(its).map(texto)), T = t.join('\n');
  const f = /presentada el día:\s*\|\s*(\d{2})-(\d{2})-(\d{4})\s*\|\s*a las:\s*\|\s*(\d{2}:\d{2}:\d{2})/.exec(T) || [];
  const c = { '02': 0, '03': 0, '05': 0, '06': 0, '08': 0 };
  let hay = false;
  for (const l of t) {
    if (!/^\d+\s*\|\s*[A-Z0-9]+\/[A-Z0-9]+\/\d+\s*\|\s*\d+\s*\|/.test(l)) continue;
    const n = l.split('|').slice(3).map((x) => x.trim()).filter((x) => /\d/.test(x)).map(num);
    if (n.length >= 6) { hay = true; c['02'] += n[0]; c['03'] += n[1]; c['05'] += n[3]; c['06'] += n[4]; c['08'] += n[5]; }
  }
  for (const k of Object.keys(c)) c[k] = Math.round(c[k] * 100) / 100;
  return {
    registro: { modelo: '583', fecha: f[1] ? `${f[3]}-${f[2]}-${f[1]}` : '', hora: f[4] || '', csv: (/Código Seguro de Verificación:\s*\|\s*(\S+)/.exec(T) || [])[1] || '', justificante: (/Número de Referencia:\s*\|\s*(\S+)/.exec(T) || [])[1] || '', expediente: '', via: '', nifPresentador: '', presentador: '', calidad: '', tipo: 'INGRESO' },
    devengo: { ejercicio: (/Ejercicio:\s*\|\s*(\d{4})/.exec(T) || [])[1] || '', periodo: (/Periodo:\s*\|\s*(\S+)\s*\|/.exec(T) || [])[1] || '', nif: (/N\.I\.F\.:\s*\|\s*(\S+)/.exec(T) || [])[1] || '' },
    casillas: hay ? c : {},
  };
}

// 232: totales de ingresos (I) y pagos (P) y número de registros de operaciones vinculadas
function totales232(pags) {
  const out = { IN6: 0, PA6: 0, NREG: 0 };
  for (const its of pags.slice(1)) for (const l of lineas(its).map(texto)) {
    const m = /\|\s*([IP])\s*\|\s*\w+\s*\|\s*(-?\d[\d.]*,\d{2})\s*$/.exec(l);
    if (m) { out[m[1] === 'I' ? 'IN6' : 'PA6'] += num(m[2]); out.NREG++; }
  }
  out.IN6 = Math.round(out.IN6 * 100) / 100; out.PA6 = Math.round(out.PA6 * 100) / 100;
  return out;
}
// Intrastat (consulta detallada de la AEAT): suma de masa neta e importes de las partidas, según el flujo
function leerIntrastat(pags) {
  const t = pags.flatMap((its) => lineas(its).map(texto)), T = t.join('\n');
  const f = /PRESENTADA EL DÍA:\s*(\d{2})-(\d{2})-(\d{4}) A LAS:\s*(\d{2}:\d{2}:\d{2})/.exec(T) || [];
  const flujo = (/Flujo:\s*\|\s*([IE])\s*-/.exec(T) || [])[1] || '';
  const per = /Periodo:\s*\|\s*(\d{2})\s+(\d{4})/.exec(T) || [];
  let kg = 0, imp = 0, val = 0, n = 0;
  for (const l of t) {
    let m;
    if ((m = /16\. Masa Neta:\s*\|\s*([\d.,]+)/.exec(l))) { kg += num(m[1]); n++; }
    if ((m = /18\. \*Importe Factura:\s*\|\s*(-?[\d.,]+)/.exec(l))) imp += num(m[1]);
    if ((m = /19\. \*Valor Estadístico:\s*\|\s*(-?[\d.,]+)/.exec(l))) val += num(m[1]);
  }
  const r2 = (x) => Math.round(x * 100) / 100;
  const csv = (/VERIFICACIÓN:\s*(\S+)/.exec(T) || [])[1] || '';
  return {
    registro: { modelo: 'INTRASTAT', fecha: f[1] ? `${f[3]}-${f[2]}-${f[1]}` : '', hora: f[4] || '', csv, justificante: csv, expediente: '', via: '', nifPresentador: '', presentador: '', calidad: '', tipo: flujo === 'I' ? 'INTRODUCCIONES (LLEGADAS)' : 'EXPEDICIONES' },
    devengo: { ejercicio: per[2] || '', periodo: per[1] || '', nif: (/N\.I\.F\.:\s*\|\s*(\S+)/.exec(T) || [])[1] || '' },
    casillas: { FLUJO: flujo, KG: r2(kg), IMPF: r2(imp), VALE: r2(val), PARTIDAS: n },
  };
}

// 349: suma de la base de las operaciones por clave (E, A, S, I, T, H, M, C, D) de la relación de operadores
function clavesDel349(pags) {
  const out = {};
  for (const its of pags.slice(1)) for (const l of lineas(its).map(texto)) {
    const m = /\|\s*([EASICTHMD])\s*\|\s*(-?\d[\d.]*,\d{2})\s*$/.exec(l);
    if (m) out['K' + m[1]] = Math.round(((out['K' + m[1]] || 0) + num(m[2])) * 100) / 100;
  }
  return out;
}
export async function leerPdf(doc) {
  const res = { paginas: doc.numPages, registro: {}, devengo: {}, casillas: {} };
  const pags = [];
  for (let p = 1; p <= doc.numPages; p++) pags.push(await items(await doc.getPage(p)));
  const todo = pags.flat().map((i) => i.s).join(' ');
  if (/Declaración - Liquidación\. Modelo 592/.test(todo)) return { paginas: doc.numPages, ...leer592(pags) };
  if (/Modelo A22/.test(todo)) return { paginas: doc.numPages, ...leerA22(pags) };
  if (/Modelo 583/.test(todo) && /Pagos Fraccionados/.test(todo)) return { paginas: doc.numPages, ...leer583(pags) };
  if (/Consulta de Intrastat/.test(todo)) return { paginas: doc.numPages, ...leerIntrastat(pags) };  for (let p = 1; p <= doc.numPages; p++) {
    const its = pags[p - 1];
    if (p === 1) { res.registro = registro(its); continue; }
    if (!res.registro.justificante) { const mj = /N[úu]mero justificante:?\s*(\d{8,})/i.exec(lineas(its).map(texto).join('\n')); if (mj) res.registro.justificante = mj[1]; }
    const cs = casillas(its);
    for (const k of Object.keys(cs)) if (!(k in res.casillas)) res.casillas[k] = cs[k];
    if (!res.devengo.ejercicio) res.devengo = devengo(its);
  }
  if (res.registro.modelo === '349') Object.assign(res.casillas, clavesDel349(pags));
  if (res.registro.modelo === '232') Object.assign(res.casillas, totales232(pags));
  return res;
}
