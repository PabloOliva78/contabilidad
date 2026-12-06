// Tributos locales (portado de ContaGestión): lectura de los PDF de recibos pendientes, justificantes de pago y «estado de valor» (IBI, IAE, IVTM, vados…)
export const TIPOS_LOCALES = ['IBI', 'IAE', 'IVTM', 'Vado', 'Otro'];
const sinAc = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '');
const parseES = (s) => { const t = String(s ?? '').trim(); return (t.includes(',') ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : parseFloat(t)) || 0; };
export const tipoLocal = (t) => { const u = sinAc(t).toUpperCase(); return /\bIBI\b|BIENES INMUEBLES/.test(u) ? 'IBI' : /ACTIVIDADES ECONOM|\bIAE\b/.test(u) ? 'IAE' : /\bIVTM\b|VEHICULOS DE TRACCION/.test(u) ? 'IVTM' : /VADO/.test(u) ? 'Vado' : 'Otro'; };

// texto: líneas separadas por \n. Devuelve { r: {tipo, objeto, muni, ej, imp, fin, cargo, dom, pag, rid, obs, bonif?}, nif } o { error }
export function leerRecibo(texto) {
  const ls = texto.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l && !l.startsWith('--- página')), t = ls.join('\n');
  const iso = (d) => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(String(d ?? '')); return m ? `${m[3]}-${m[2]}-${m[1]}` : ''; };
  const sig = (re) => { const i = ls.findIndex((l) => re.test(l)); return i >= 0 ? ls[i + 1] || '' : ''; }, nums = (l) => l.match(/-?\d{1,3}(?:\.\d{3})*,\d{2}/g) || [];
  let nif = (/Identificador Fiscal:?\s*([A-Z]\d{7}[A-Z0-9]|\d{8}[A-Z])/.exec(t) || /\b([A-Z]\d{7}[A-Z0-9]|\d{8}[A-Z])\b/.exec(sig(/Identificador Fiscal/)) || [])[1] ?? '';
  const r = { dom: 'No' };
  const pag = /consta como PAGADA la siguiente deuda relativa a\s*(.+)/i.exec(t);
  if (pag) {
    r.tipo = tipoLocal(pag[1]); r.pag = 'Sí';
    const v = /\n\s*(.+?)\s+-\s+((?:19|20)\d{2})-[A-Z]*\s*-?\s*ID:\s*(\S+)/.exec(t);
    if (v) { r.muni = v[1].trim(); r.ej = v[2]; r.rid = v[3]; }
    const o = sig(/^Objeto Tributario/), fc = /(\d{2}\/\d{2}\/\d{4})\s*$/.exec(o);
    r.objeto = o.replace(/\s*\d{2}\/\d{2}\/\d{4}\s*$/, '').trim(); if (fc) r.cargo = iso(fc[1]);
    const n = nums(sig(/^Principal\s+Recargo/)); if (n.length) r.imp = parseES(n[n.length - 1]);
    r.obs = `Justificante de pago${r.rid ? ' · ' + r.rid : ''}`;
  } else if (/RECIBO DE\s/i.test(t)) {
    r.tipo = tipoLocal((/RECIBO DE\s+(.+)/i.exec(t) || [])[1] || ''); r.pag = 'No';
    r.muni = ((/\bAYTO\.? DE\s+([^\n]+)/i.exec(t) || [])[1] || '').trim(); r.ej = (/PERIODO:\s*((?:19|20)\d{2})/.exec(t) || [])[1] || '';
    r.objeto = sig(/^Objeto Tributario$/).trim();
    const rc = /Catast\D{0,6}?(\d{7}[A-Z]{2}\d{4}[A-Z]\d{4}[A-Z]{2}|\d{7}[A-Z]{2}\d{4}[A-Z])/.exec(t); if (rc) r.objeto = `${rc[1]} · ${r.objeto}`;
    r.rid = (/\b(\d{8,}[A-Z0-9]+)\b/.exec(sig(/Identificaci[oó]n del Recibo/)) || [])[1] || '';
    const u = sig(/[UÚ]ltimo d[ií]a de pago/), f = /\d{2}\/\d{2}\/\d{4}/.exec(u); if (f) r.fin = iso(f[0]);
    const n = nums(u); if (n.length) r.imp = parseES(n[n.length - 1]);
    if (r.imp === undefined) { const n2 = nums(sig(/Importe a Ingresar$/)); if (n2.length) r.imp = parseES(n2[n2.length - 1]); }
    const ref = (/Referencia de Pago\s*:?\s*(\d+)/.exec(t) || [])[1], rec = /Recargo pendiente[\s\S]{0,80}?\b(\d+)%\s+([\d.,]+)/.exec(t) || [];
    r.obs = `Recibo pendiente${r.rid ? ' · ' + r.rid : ''}${ref ? ' · ref. pago ' + ref : ''}${rec[1] ? ` · recargo ${rec[1]}% ${rec[2]} fuera de plazo` : ''}`;
  } else if (/Informe de estado de valor/i.test(t)) {
    const fl = ls.find((l) => /\b(?:19|20)\d{2}\s+\d{2}\/\d{2}\/\d{4}\s*$/.test(l) && /\b(AYTO|AYUNTAMIENTO)\b/i.test(l)) ?? '';
    const fm = /((?:19|20)\d{2})\s+(\d{2}\/\d{2}\/\d{4})\s*$/.exec(fl);
    r.tipo = tipoLocal(fl); if (fm) { r.ej = fm[1]; r.fin = iso(fm[2]); }
    r.muni = ((/\b(?:AYTO\.?|AYUNTAMIENTO)\s+DE\s+(.+?)\s+(?:IBI|IAE|IVTM|VADO|IMPUESTO|TASA|BASURA|RESIDUOS)/i.exec(fl) || [])[1] || '').trim();
    const o = (/Objeto Tributario:?\s*(.+)/i.exec(t) || [])[1] || '', rc = (/REF\. CATASTRAL\.*:?\s*([0-9A-Z]{14,20})/i.exec(t) || [])[1];
    r.objeto = (rc ? rc + ' · ' : '') + o.trim();
    r.rid = (/Ref\. Valor[^:]*:\s*R\s*-\s*(\S+)/i.exec(t) || [])[1] || '';
    const pr = /PRINCIPAL:\.*\s*(-?[\d.]+,\d{2})/.exec(t); if (pr) r.imp = parseES(pr[1]);
    const td = /TOTAL DEUDA:\.*\s*(-?[\d.]+,\d{2})/.exec(t); r.pag = td && parseES(td[1]) === 0 ? 'Sí' : 'No';
    const ing = /(\d{2}\/\d{2}\/\d{4})\s+Ingreso/.exec(t); if (ing && r.pag === 'Sí') r.cargo = iso(ing[1]);
    if (/se encuentra domiciliado/i.test(t)) r.dom = 'Sí';
    const bo = /Bonificaci[oó]n\s+por\s+Domiciliaci[oó]n[^\n]*?([\d.]+,\d{2})\s*€/i.exec(t);
    nif = (/D\.N\.I\s*\/\s*C\.I\.F\s*\/\s*N\.I\.F[\s\S]{0,160}?\b([A-Z]\d{7}[A-Z0-9]|\d{8}[A-Z])\b/.exec(t) || [])[1] || nif;
    if (bo) r.bonif = parseES(bo[1]);
    r.obs = `Estado de valor${r.rid ? ' · ' + r.rid : ''}${bo ? ' · incluye bonificación por domiciliación ' + bo[1] : ''}`;
  } else return { error: 'no reconozco el recibo ni el justificante de pago' };
  if (!r.ej) return { error: 'no encuentro el ejercicio' };
  return { r, nif };
}
