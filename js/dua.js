// DUA-H1 (importación, IVA diferido): lectura del texto de los PDF de la Aduana (formato Detallada y formato antiguo «Consulta del D.U.A.»). Portado de ContaGestión.
const rr = (x) => Math.round(x * 100) / 100;
export const DUA_CAMPOS = [['num', 'Número del DUA'], ['grab', 'Fecha de grabación'], ['levante', 'Fecha de levante'], ['aduana', 'Aduana de presentación'], ['importador', 'Importador'], ['declarante', 'Declarante'], ['expedidor', 'Expedidor / exportador'],
  ['paisExp', 'País de expedición'], ['paisDest', 'País de destino'], ['transporte', 'Medio de transporte de llegada'], ['contenedores', 'Contenedores'], ['codEntrega', 'Código de entrega'], ['lugar', 'Lugar precisado'], ['divisa', 'Divisa'],
  ['totalFac', 'Total factura'], ['modoTr', 'Modo de transporte en frontera'], ['desc', 'Descripción de las mercancías'], ['taric', 'Código TARIC'], ['bruta', 'Masa bruta (kg)'], ['neta', 'Masa neta (kg)']];
export const DUA_GLOBO = { B00: 'IVA de la importación: se calcula sobre el valor en aduana más derechos y demás gastos.', A00: 'Derechos de aduana (arancel) de la mercancía importada.', A30: 'Derechos antidumping sobre la mercancía.', '1PL': 'Impuesto especial sobre envases de plástico no reutilizables.' };
export const DUA_TRIB = { A00: 'Derechos Aduana', A30: 'Derechos Antidumping', '1PL': 'Impuesto Plástico', B00: 'IVA Importación' };
export const duaNum = (s) => { const v = String(s || '').replace(/,/g, '.'), p = v.split('.'); return p.length > 2 ? +(`${p.slice(0, -1).join('')}.${p[p.length - 1]}`) : +v; };
const duaEur = (s) => +String(s || '0').replace(/[€\s]/g, '').replace(/\./g, '').replace(',', '.');
// códigos mal leídos por el OCR (APL, IPL, A0O, BOO…) → código correcto
const duaCod = (k) => { const c = String(k).toUpperCase().replace(/[OQ]/g, '0'); return /^[AÁIL1|]PL$/.test(c) ? '1PL' : /^B0+$/.test(c) ? 'B00' : /^A0+$/.test(c) ? 'A00' : c; };
export const duaTipo = (t) => String(t || '').replace(/,000(?=\s*(%|\/))/, '');
export const duaFecha = (s) => { const m = /(\d\d)-(\d\d)-(\d{4})/.exec(String(s || '')); return m ? { d: +m[1], m: +m[2], y: +m[3] } : null; };
// Formato antiguo («Consulta del D.U.A. de importación», años atrás): casillas numeradas 02., 08., 14., 15., 17., 31., 33., 35., 38. y tabla de tributos «Declarado / Calculado»
function duaAntiguo(T) {
  const g = (re, i = 1) => { const m = T.match(re); return m ? m[i].replace(/[ \t]+/g, ' ').trim() : ''; }, R = {};
  R.num = g(/^D\.U\.A\.:\s*([0-9A-Z ]+?)\s*$/m).replace(/\s/g, '');
  R.grab = g(/^Grabado el:\s*(\d\d-\d\d-\d{4}(?:\s+\d\d:\d\d:\d\d)?)/m) || g(/Fecha de Predeclaraci[oó]n Incompleta:\s*(\d\d-\d\d-\d{4})/); R.levante = g(/^Fecha de Levante:\s*(\d\d-\d\d-\d{4}(?:\s+\d\d:\d\d:\d\d)?)/mi);
  R.aduana = g(/^A\.\s*Aduana de Destino:\s*(.+)/m);
  const eori = (n) => g(new RegExp(`^${n}\\.EORI:\\s*(\\S+)`, 'm')), nom = (n) => g(new RegExp(`^${n}\\.\\s*Nombre:\\s*(.*)`, 'm'));
  R.importador = [eori('08'), nom('08')].filter(Boolean).join(' - ') || g(/^Importador:\s*(.+?)(?:\s+Sujeto IVA Diferido)?$/m);
  R.declarante = [eori('14'), nom('14')].filter(Boolean).join(' - ') || g(/^Declarante:\s*(.+?)(?:\s+Operador Econ.*)?$/m);
  R.expedidor = g(/^02\.\s*Nombre:\s*(.*)/m); R.paisExp = g(/^15\.\s*Pa[ií]s de expedici[oó]n\s*:\s*(.*)/m);
  R.paisDest = g(/^17\.a\s*Pa[ií]s:\s*(.+)/m); const prov = g(/^17\.b\s*Provincia:\s*(.+)/m); if (prov && prov !== '-') R.paisDest += ` (${prov})`;
  R.transporte = g(/^18\.\s*Ident\.?\s*Medio Transporte Llegada\s*:\s*(.+)/m);
  const cont = [...T.matchAll(/\b[A-Z]{4}\d{7}\b/g)].map((m) => m[0]);
  R.contenedores = cont.length ? [...new Set(cont)].join(', ') : g(/^19\.\s*Contenedores\s*:\s*(.+)/m);
  R.codEntrega = g(/^20\.1\s*C[oó]digo incoterms:\s*(.+)/m); R.lugar = g(/^20\.2\s*Lugar precisado:\s*(.+)/m); R.divisa = g(/^22\.1\s*Divisa:\s*(.+)/m);
  R.totalFac = g(/^Total Factura en €:\s*([\d.,]+)/m) || g(/^22\.2\s*Total Divisas:\s*([\d.,]+)/m);
  R.modoTr = g(/^25\.\s*Modo de Transporte en Frontera:\s*(.+)/m);
  const desc = []; [...T.matchAll(/^31\.\s*Descripci[oó]n de las mercanc[ií]as:\s*\n(?:Descripci[oó]n de las mercanc[ií]as\s*\n)?([^\n]+)/gm)].forEach((m) => desc.push(m[1].trim()));
  R.desc = desc.join(' · '); R.taric = [...T.matchAll(/^33\.1-2\s*C[oó]digo TARIC:\s*(.+)/gm)].map((m) => m[1].trim()).join(' · ');
  const sum = (re) => { const v = [...T.matchAll(re)].map((m) => duaNum(m[1])).filter((x) => !Number.isNaN(x)); return v.length ? String(rr(v.reduce((a, b) => a + b, 0))) : ''; };
  R.bruta = sum(/^35\.\s*Masa Bruta\s*\(Kg\):\s*([\d.,]+)/gmi); R.neta = sum(/^38\.\s*Masa Neta\s*\(kg\):\s*([\d.,]+)/gmi);
  // tributos: «A00 Derechos … Declarado 5.000,00 € 0,000000 % 0,00 € 0,00 €», «1PL … Calculado 73,000 0,450000 KN 32,85 € 32,85 €»
  R.declarados = {}; R.calculados = {};
  const num2 = (s) => { const v = duaEur(s); return Number.isFinite(v) ? v : 0; }, fmtTipo = (n, u) => `${String(rr(duaEur(n)) || 0).replace('.', ',')} ${u || '%'}`.trim();
  for (const l of T.split('\n').map((x) => x.trim())) {
    const m = /^([A-Z0-9]{3})\s+.*?\b(Declarado|Calculado)\s+([\d.,]+)(?:\s*€)?\s+([\d.,]+)\s*(%|KN|KGM|[A-Z]{2,3})?\s+(?:[\d.,]+\s+)?([\d.,]+)\s*€/.exec(l);
    if (!m) continue;
    const k = duaCod(m[1]), esKg = m[5] && m[5] !== '%', o = m[2] === 'Declarado' ? R.declarados : R.calculados, prev = o[k];
    const base = num2(m[3]), imp = num2(m[6]);
    o[k] = { cod: k, base: prev ? rr((prev.base || 0) + base) : base, ud: esKg ? 'kg' : '', tipo: fmtTipo(m[4], m[5]), imp: rr((prev ? prev.imp : 0) + imp) };
  }
  R.ivaDif = g(/^Total de IVA diferido:\s*([\d.,]+)/m) || g(/^Importe IVA Diferido:\s*([\d.,]+)/m);
  return R;
}
export function duaDeTexto(T) {
  if (/CONSULTA DEL D\.U\.A\./i.test(T) || (/^D\.U\.A\.:\s*\d\d\s*ES/m.test(T) && !/Importaci[oó]n\.\s*Detallada/.test(T))) return duaAntiguo(T);
  const L = T.split('\n').map((x) => x.trim()), g = (re, i = 1) => { const m = T.match(re); return m ? m[i].replace(/\s+/g, ' ').trim() : ''; },
    all = (re) => [...T.matchAll(re)].map((m) => m[1].replace(/\s+/g, ' ').trim()).filter((x) => x && x !== '-');
  const R = {}, limpia = (s) => String(s || '').replace(/\s/g, '').replace(/[|l]/g, 'I'), valido = (s) => /^\d\d[A-Z]{2}\d{6}[A-Z0-9]{8}$/.test(s);
  // el número sale de «Importación. Detallada …» o de la línea MRN (en los escaneos el OCR separa las letras y cambia la I por «|» o «1»)
  R.num = limpia(g(/Importaci[oó]n\.\s*Detallada\s+([0-9A-Z |]+?)\s*$/m));
  if (!valido(R.num)) { const m = limpia(g(/^MRN:\s*([0-9A-Z |]+?)\s*$/m)); R.num = valido(m) ? m : ''; }
  R.grab = g(/Fecha de grabaci[oó]n:\s*(\d\d-\d\d-\d{4}(?:\s+\d\d:\d\d:\d\d)?)/); R.levante = g(/Fecha de levante:\s*(\d\d-\d\d-\d{4}(?:\s+\d\d:\d\d:\d\d)?)/);
  R.aduana = g(/Aduana de Presentaci[oó]n\s*:\s*(.+)/); R.importador = g(/1304\.\s*NIF:\s*(.+)/); R.declarante = g(/1305\.\s*NIF:\s*(.+)/);
  R.expedidor = [...new Set(all(/1301\.\s*Nombre:[ \t]*(.*)/g))].join(' · '); R.paisExp = [...new Set(all(/1606\.\s*Pa[ií]s de expedici[oó]n:\s*(.*)/g))].join(' · ');
  R.paisDest = g(/1603\.a\.\s*Pa[ií]s:\s*(.+)/); const prov = g(/1603\.b\.\s*Provincia:\s*(.+)/); if (prov && prov !== '-') R.paisDest += ` (${prov})`;
  R.transporte = g(/1906\.\s*N[uú]mero de Identificaci[oó]n medio transporte llegada\s*:\s*(.+)/);
  const cont = []; [...T.matchAll(/1907\.\s*Contenedores([\s\S]{0,400})/g)].forEach((m) => { (m[1].match(/\b[A-Z]{4}\d{7}\b/g) || []).forEach((c) => cont.push(c)); });
  R.contenedores = cont.length ? [...new Set(cont)].join(', ') : g(/1901\.\s*Contenedores\s*:\s*(.+)/);
  R.codEntrega = g(/C[oó]digo de entrega:\s*(.+)/); R.lugar = g(/Lugar precisado:\s*(.+)/); R.divisa = g(/1405\.\s*Divisa\s*:\s*(.+)/); R.totalFac = g(/1406\.\s*Total Factura\s*:\s*([\d.,]+)/);
  R.modoTr = g(/1903\.\s*Modo de Transporte en Frontera:[ \t]*(\S[^\n]*)/); R.desc = all(/1805\.\s*Descripci[oó]n de las mercanc[ií]as:\s*(.*)/g).join(' · '); R.taric = all(/1809\.\s*C[oó]digo TARIC:\s*(.*)/g).join(' · ');
  const sum = (re) => { const v = all(re).map(duaNum).filter((x) => !Number.isNaN(x)); return v.length ? String(rr(v.reduce((a, b) => a + b, 0))) : ''; };
  R.bruta = sum(/1804\.\s*Masa Bruta \(Kg\):\s*([\d.,]+)/g); R.neta = sum(/1801\.\s*Masa Neta\s*\(kg\):\s*([\d.,]+)/g);
  { // una entrada por partida (código TARIC, descripción, país de origen, masa neta y régimen), para el CBAM
    const pT = all(/1809\.\s*C[oó]digo TARIC:\s*(\d{8,10})/g), pD = all(/1805\.\s*Descripci[oó]n de las mercanc[ií]as:\s*(.*)/g), pO = all(/1608\.\s*Pa[ií]s de Origen:\s*([A-Z]{2})/g), pN = all(/1801\.\s*Masa Neta\s*\(kg\):\s*([\d.,]+)/g), pR = all(/1109\.\s*R[eé]gimen Aduanero:\s*(\d{2,4})/g);
    R.partidas = pT.map((t, i) => ({ n: i + 1, taric: t, desc: pD[i] ?? '', origen: pO[i] ?? '', neta: duaNum(pN[i]) || 0, reg: String(pR[i] ?? '').slice(0, 2) }));
  }
  const trib = (ini, fin) => {
    const a = L.findIndex((l) => l.startsWith(ini)); if (a < 0) return {};
    const o = {};
    for (let i = a + 1; i < L.length && !L[i].startsWith(fin) && !/^Calculado a Pagar|^1314\./.test(L[i]); i++) {
      const m = L[i].match(/^([A-Za-zÁÉÍÓÚ0-9]{3,4})\s+(.+)$/); if (!m || !/€|%|\/\s*KGM/.test(m[2])) continue;
      const s = (`${m[2]} ${L[i + 1] && !/^[A-Z0-9]{3,4}\s/.test(L[i + 1]) ? L[i + 1] : ''}`).replace(/(\d)\s+,(\d)/g, '$1,$2'), esp = s.match(/(\d[\d.]*,\d{4,6})\s*K/), adv = s.match(/([\d.]+,\d\d)\s*€\s+[\d.,]+\s*%/),
        tip = s.match(/([\d.,]+\s*%|[\d.,]+\s*\/\s*KGM)/), imps = [...s.matchAll(/([\d.]+,\d\d)\s*€/g)].map((x) => duaEur(x[1]));
      const base = adv ? duaEur(adv[1]) : esp ? duaNum(esp[1]) : null, bTxt = adv ? '' : esp ? 'kg' : '', impo = adv ? imps[1] : imps[0];
      const k = /envases de pl/i.test(s) ? '1PL' : /antidumping/i.test(s) ? 'A30' : /Derechos\s+(de\s+)?Aduana/i.test(s) ? 'A00' : /I\.?\s*V\.?\s*A\.?/.test(s) ? 'B00' : duaCod(m[1]), prev = o[k];
      o[k] = { cod: k, base: prev && base !== null ? rr((prev.base || 0) + base) : base, ud: bTxt, tipo: tip ? tip[1].replace(/\s+/g, ' ') : '', imp: rr((prev ? prev.imp : 0) + (impo || 0)) };
    }
    return o;
  };
  R.declarados = trib('Tributos Declarados', 'Tributos Calculados'); R.calculados = trib('Tributos Calculados', 'Importe IVA Diferido');
  R.ivaDif = g(/Importe IVA Diferido:\s*([\d.,]+)/);
  return R;
}
