// Lectura de los PDF de autoliquidaciones presentadas (justificante de la AEAT).
// Devuelve el registro de la presentación (página 1) y las casillas del modelo (resto de páginas).
// Sirve en el navegador y en Node: se le pasa el documento ya abierto con pdf.js.

const NUM = /^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$/;
const esValor = (s) => NUM.test(s);
const ID = /^\d{1,3}$/;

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
    const k = c.s.padStart(2, '0');
    if (!(k in out)) out[k] = n; // la primera (más cercana) manda
  }
  return out;
}

const val = (ls, re) => { for (const l of ls) { const t = texto(l); const m = re.exec(t); if (m) return m[1].trim(); } return ''; };

export function registro(its) {
  const ls = lineas(its), t = ls.map(texto);
  const modelo = (/Modelo\s+([0-9A-Za-z]{3})/.exec(t.join(' ')) || [])[1] || '';
  const f = val(ls, /Presentación realizada el:\s*\|?\s*(\d{2}-\d{2}-\d{4}) a las (\d{2}:\d{2}:\d{2})/);
  const m = /Presentación realizada el:\s*\|?\s*(\d{2})-(\d{2})-(\d{4}) a las (\d{2}:\d{2}:\d{2})/.exec(t.join('\n'));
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
export async function leerPdf(doc) {
  const res = { paginas: doc.numPages, registro: {}, devengo: {}, casillas: {} };
  for (let p = 1; p <= doc.numPages; p++) {
    const its = await items(await doc.getPage(p));
    if (p === 1) { res.registro = registro(its); continue; }
    const cs = casillas(its);
    for (const k of Object.keys(cs)) if (!(k in res.casillas)) res.casillas[k] = cs[k];
    if (!res.devengo.ejercicio) res.devengo = devengo(its);
  }
  return res;
}
