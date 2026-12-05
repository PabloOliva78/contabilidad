// Certificados de retenciones e ingresos a cuenta en PDF, como los que emite la AEAT (copiados de ContaGestión).
// certificadoProfesional: certificado del modelo 111/190 sobre la plantilla oficial; certificadoCapital: rendimientos del capital mobiliario (123/193).
// Reciben el perceptor, el ejercicio, la entidad pagadora y las líneas del libro: [{ nif, nombre, codigo, base, ret, factura, fechaTxt }].
const MES_L = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const r2 = (x) => Math.round((Number(x) || 0) * 100 + (x < 0 ? -1e-9 : 1e-9)) / 100 + 0;
const lim = (v) => String(v ?? '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '');

const cargarPdfLib = () => (window.PDFLib ? Promise.resolve() : new Promise((ok, ko) => {
  const sc = document.createElement('script'); sc.src = 'js/vendor/pdf-lib.min.js';
  sc.onload = () => ok(); sc.onerror = () => ko(new Error('No se ha podido cargar el generador de PDF')); document.head.appendChild(sc);
}));
function descargarPdf(bytes, nombre) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })), a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  window.open(url, '_blank'); setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const nombreSeguro = (s) => lim(s).replace(/[\\/:*?"<>|]/g, '');

export async function certificadoProfesional({ nifP, ej, L, pagador, fmt }) {
  if (!L.length) return;
  const nomP = String(L[0].nombre || '').toUpperCase(), { nif: nifE, razon, muni, hoy } = pagador, money = fmt;
  const agr = (l) => /I\.PR\.SR/.test(l.codigo || ''), sm = (LL, cc) => r2(LL.reduce((s, l) => s + Math.abs(+l[cc] || 0) * (cc === 'base' ? Math.sign(+l.base || 0) || 1 : 1), 0));
  const P = L.filter((l) => !agr(l)), A = L.filter(agr);
  await cargarPdfLib();
  const B64 = (await import('./cert111.js')).default;
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib, doc = await PDFDocument.load(Uint8Array.from(atob(B64), (ch) => ch.charCodeAt(0))), f = await doc.embedFont(StandardFonts.Helvetica), [p1, p2] = doc.getPages();
  const t = (p, x, y, v, dcha) => { v = lim(v); if (!v) return; const w = f.widthOfTextAtSize(v, 9); p.drawText(v, { x: dcha ? x - w : x, y, size: 9, font: f, color: rgb(0, 0, 0) }); };
  const imp = (v) => (Math.abs(v) < 0.005 ? '' : money(v));
  // página 1: rendimientos del trabajo (sin importes)
  t(p1, 532.31, 690.02, ej); t(p1, 533.98, 99.15, ej); t(p1, 35, 762.51, nifP); t(p1, 143.62, 762.84, nomP); t(p1, 34, 719.25, nifE); t(p1, 143.96, 719.92, razon);
  // página 2: actividades económicas, fecha y firma
  t(p2, 532.33, 695.9, ej); t(p2, 532.67, 392.38, ej); t(p2, 531.66, 180.09, ej); t(p2, 34.31, 762.96, nifP); t(p2, 143.64, 762.95, nomP); t(p2, 32.3, 719.04, nifE); t(p2, 142.42, 719.04, razon);
  if (P.length) { t(p2, 380.64, 646.6, imp(sm(P, 'base')), true); t(p2, 474.15, 646.27, imp(sm(P, 'ret')), true); }
  if (A.length) { t(p2, 380.64, 600.6, imp(sm(A, 'base')), true); t(p2, 474.15, 600.27, imp(sm(A, 'ret')), true); }
  t(p2, 43.19, 53.68, muni); t(p2, 350, 53.68, String(hoy.getDate())); t(p2, 393, 53.68, MES_L[hoy.getMonth()].toLowerCase()); t(p2, 526, 53.68, String(hoy.getFullYear())); t(p2, 79.98, 20.8, razon);
  doc.setTitle(`Certificado de retenciones ${ej} - ${lim(nomP)}`);
  descargarPdf(await doc.save(), `Certificado retenciones ${ej} - ${nombreSeguro(nomP)}.pdf`);
}

const ejercicioDividendo = (l) => { const t = [l.factura, l.desc, l.concepto].filter(Boolean).join(' '); const m = t.match(/(?:DIVIDEND\w*|BENEFICIO\w*|RESULTADO\w*|EJERCICIO|EJ\.?|A CUENTA)\D{0,25}(20\d{2})/i) || t.match(/\b(20\d{2})\b/); return m ? m[1] : null; };
const periodoInteres = (l) => { const t = [l.factura, l.desc, l.concepto].filter(Boolean).join(' '), m = t.match(/(20\d{2})(\d{2})(\d{2})\D{1,3}(20\d{2})(\d{2})(\d{2})/); return m ? `${m[3]}/${m[2]}/${m[1]} a ${m[6]}/${m[5]}/${m[4]}` : null; };

export async function certificadoCapital({ nifP, ej, L, pagador, fmt }) {
  if (!L.length) return;
  L = [...L].sort((a, b) => String(a.fechaTxt).localeCompare(String(b.fechaTxt)));
  const nomP = String(L[0].nombre || '').toUpperCase(), { nif: nifE, razon, muni, hoy } = pagador, money = fmt;
  const sociedad = /^[A-HJNPQRSUVW]/.test(nifP), impuesto = sociedad ? 'Impuesto sobre Sociedades' : 'Impuesto sobre la Renta de las Personas Físicas';
  // grupos: dividendos por ejercicio del beneficio; intereses por periodo
  const G = new Map();
  L.forEach((l) => {
    const cd = l.codigo || '', dv = /^I\.DV/.test(cd), k = dv ? `D|${ejercicioDividendo(l) || ''}` : `I|${periodoInteres(l) || ''}`;
    const g = G.get(k) || { dv, ejB: dv ? ejercicioDividendo(l) : null, per: dv ? null : periodoInteres(l), exento: true, b: 0, r: 0, L: [] };
    g.b = r2(g.b + (+l.base || 0)); g.r = r2(g.r + Math.abs(+l.ret || 0)); if (cd !== 'I.DV.E' && Math.abs(+l.ret || 0) > 0.005) g.exento = false; g.L.push(l); G.set(k, g);
  });
  const grupos = [...G.values()].sort((a, b) => (a.dv === b.dv ? 0 : a.dv ? -1 : 1));
  await cargarPdfLib();
  const { PDFDocument, StandardFonts, rgb } = window.PDFLib, doc = await PDFDocument.create(), fR = await doc.embedFont(StandardFonts.Helvetica), fB = await doc.embedFont(StandardFonts.HelveticaBold);
  const pg = doc.addPage([595.28, 841.89]), K = rgb(0, 0, 0), GR = rgb(0.35, 0.35, 0.35);
  const T = (x, y, v, o = {}) => { v = lim(v); const f = o.b ? fB : fR, s = o.s || 9, w = f.widthOfTextAtSize(v, s); pg.drawText(v, { x: o.dcha ? x - w : o.centro ? x - w / 2 : x, y, size: s, font: f, color: o.c || K }); };
  const Rc = (x, y, w, h, g) => pg.drawRectangle({ x, y, width: w, height: h, borderColor: K, borderWidth: g || 0.8 });
  const caja = (x, y, w, v, o = {}) => { Rc(x, y, w, 13); if (v !== undefined && v !== '') T(o.dcha ? x + w - 3 : x + 3, y + 3.4, v, { dcha: o.dcha }); };
  const seccion = (y, h, tit) => { Rc(30, y - h, 535, h); const w = fB.widthOfTextAtSize(tit, 9) + 26; pg.drawRectangle({ x: 40, y: y - 6, width: w, height: 13, color: rgb(1, 1, 1), borderColor: K, borderWidth: 0.8 }); T(46, y - 2.6, `•  ${tit}`, { b: 1 }); };
  let y = 800; Rc(30, y - 6, 535, 26, 1.6); T(297.6, y + 2, `Certificado de retenciones e ingresos a cuenta del ${impuesto}`, { b: 1, s: sociedad ? 11.5 : 10.8, centro: 1 }); y -= 30;
  seccion(y, 42, 'Datos del perceptor'); T(36, y - 17, 'NIF', { s: 5.5, c: GR }); T(143, y - 17, 'Apellidos y nombre, denominación o razón social', { s: 5.5, c: GR }); caja(34, y - 32, 100, nifP); caja(141, y - 32, 418, nomP); y -= 52;
  seccion(y, 42, 'Datos de la entidad pagadora'); T(36, y - 17, 'NIF', { s: 5.5, c: GR }); T(143, y - 17, 'Denominación o razón social', { s: 5.5, c: GR }); caja(34, y - 32, 100, nifE); caja(141, y - 32, 418, razon); y -= 56;
  Rc(30, y - 20, 330, 24, 1.6); T(36, y - 12, 'Rendimientos del capital mobiliario', { b: 1, s: 10 }); Rc(370, y - 20, 195, 24, 1.6); T(375, y - 12, 'Datos correspondientes al ejercicio', { b: 1, s: 8.4 }); caja(526, y - 17, 35, ej); y -= 36;
  // claves del modelo 193 (tipo de percepción 1 dineraria · clave código 1: el código emisor es un NIF)
  const fisica = !sociedad, CL = { A: 'A - Rendimientos o rentas obtenidas por la participación en los fondos propios de cualquier entidad.',
    B: 'B - Rendimientos o rentas obtenidos por la cesión a terceros de capitales propios cuando no corresponden a la clave D.',
    D: 'D - Rendimientos o rentas obtenidos por la cesión a terceros de capitales propios procedentes de entidades vinculadas cuando el perceptor sea contribuyente del IRPF.' };
  const NAT = { A02: '02 - Dividendos y participaciones en beneficios en cualquier tipo de entidad cuando no proceda la naturaleza 07 ni 08.', A08: '08 - Dividendos y participaciones en beneficios no sometidos a retención o ingreso a cuenta.',
    B03: '03 - Intereses de préstamos no bancarios.', D03: '03 - Intereses de préstamos no bancarios.' };
  grupos.forEach((g) => { g.clave = g.dv ? 'A' : (fisica ? 'D' : 'B'); g.nat = g.dv ? (g.exento ? '08' : '02') : '03';
    g.claves = [`Clave de percepción: ${CL[g.clave]}`, `Naturaleza: ${NAT[g.clave + g.nat]}`, 'Tipo de percepción: 1 - Dinerarias.', 'Clave código: 1 - El código emisor corresponde a un NIF.']; });
  const partir = (v, ancho, sz) => { const out = []; let lin = ''; String(v).split(' ').forEach((w) => { const t = lin ? `${lin} ${w}` : w; if (fR.widthOfTextAtSize(lim(t), sz) > ancho && lin) { out.push(lin); lin = w; } else lin = t; }); if (lin) out.push(lin); return out; };
  grupos.forEach((g) => { g.lineasClaves = g.claves.flatMap((cl) => partir(cl, 515, 7.2)); });
  const altoG = (g) => 34 + (g.L.length * 12) + (g.exento ? 12 : 0) + 8 + g.lineasClaves.length * 9.5;
  const hDet = 30 + grupos.reduce((s, g) => s + altoG(g) + 18, 0); seccion(y, hDet, 'Detalle de las percepciones y de las retenciones e ingresos a cuenta'); y -= 22;
  for (const g of grupos) {
    T(36, y, g.dv ? 'Rendimientos obtenidos por la participación en fondos propios de entidades (dividendos y participaciones en beneficios)' : 'Rendimientos obtenidos por la cesión a terceros de capitales propios (intereses)', { b: 1, s: 8.6 }); y -= 12;
    T(36, y, g.dv ? `Ejercicio al que corresponden los beneficios distribuidos: ${g.ejB || 'no indicado'}` : `Periodo de devengo: ${g.per || 'no indicado'} · ejercicio de percepción ${ej}`, { s: 8.5 });
    T(392, y + 1, 'Importe íntegro satisfecho', { s: 5.5, c: GR }); T(486, y + 1, 'Retenciones practicadas', { s: 5.5, c: GR }); y -= 16;
    T(42, y + 3.4, `Contraprestaciones dinerarias ${'.'.repeat(70)}`, { s: 8, c: GR }); caja(365, y, 110, money(g.b), { dcha: 1 }); caja(482, y, 80, money(g.r), { dcha: 1 }); y -= 6;
    for (const l of g.L) { y -= 12; T(48, y, `${l.fechaTxt || ''}   ${lim(l.factura || '')}`, { s: 7.5, c: GR }); T(470, y, money(+l.base || 0), { s: 7.5, c: GR, dcha: 1 }); T(559, y, money(Math.abs(+l.ret || 0)), { s: 7.5, c: GR, dcha: 1 }); }
    if (g.exento) { y -= 12; T(48, y, 'Exento de retención: dividendos percibidos por una entidad con derecho a la exención del art. 21 de la Ley del Impuesto sobre Sociedades', { s: 7.5 }); }
    y -= 6; const h = g.lineasClaves.length * 9.5 + 6; pg.drawRectangle({ x: 40, y: y - h, width: 521, height: h, color: rgb(0.95, 0.95, 0.95), borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
    g.lineasClaves.forEach((tx, i) => T(45, y - 9 - i * 9.5, tx, { s: 7.2 })); y -= h;
    y -= 20;
  }
  y = Math.min(y, 170); seccion(y, 60, 'Fecha y firma'); y -= 18;
  T(36, y, `Para que conste y sirva de justificante al interesado, en cumplimiento de lo dispuesto en la normativa del ${impuesto}, se expide la presente`, { s: sociedad ? 7 : 6.6 }); y -= 18;
  T(36, y + 3.4, 'En', { s: 8 }); caja(48, y, 250, muni); T(306, y + 3.4, 'a', { s: 8 }); caja(316, y, 30, String(hoy.getDate())); T(352, y + 3.4, 'de', { s: 8 }); caja(366, y, 120, MES_L[hoy.getMonth()].toLowerCase()); T(492, y + 3.4, 'de', { s: 8 }); caja(506, y, 54, String(hoy.getFullYear())); y -= 12;
  Rc(36, y - 40, 250, 38); T(40, y - 9, 'Firma y sello de la entidad pagadora', { s: 5.5, c: GR }); T(40, y - 34, 'Fdo.: D. / D.ª', { s: 6, c: GR }); T(80, y - 34, razon, { s: 9 });
  T(559, y - 34, 'La presente certificación deberá ser firmada por el retenedor, su apoderado o su representante', { s: 5.5, c: GR, dcha: 1 });
  doc.setTitle(`Certificado de retenciones ${ej} - ${lim(nomP)}`);
  descargarPdf(await doc.save(), `Certificado retenciones capital mobiliario ${ej} - ${nombreSeguro(nomP)}.pdf`);
}
