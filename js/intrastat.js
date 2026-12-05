// Intrastat: líneas de Dynamics / Business Central, avisos, fichero .txt de la AEAT y conciliación con el 349 (portado de ContaGestión)
export const INTRA_COLS = ['Fecha', 'Dirección', 'País/región', 'Provincia de origen o destino', 'Código de transacción', 'Transporte', 'Código Intrastat de la mercancía', 'Peso', 'Importe de la factura', 'Importe estadístico', 'NIF', 'Código de artículo', 'Categoría', 'Factura'];
export const INTRA_ISO3 = { AUT: 'AT', BEL: 'BE', BGR: 'BG', CYP: 'CY', CZE: 'CZ', DEU: 'DE', DNK: 'DK', EST: 'EE', ESP: 'ES', FIN: 'FI', FRA: 'FR', GRC: 'GR', HRV: 'HR', HUN: 'HU', IRL: 'IE', ITA: 'IT', LTU: 'LT', LUX: 'LU', LVA: 'LV', MLT: 'MT', NLD: 'NL', POL: 'PL', PRT: 'PT', ROU: 'RO', SWE: 'SE', SVN: 'SI', SVK: 'SK', XI: 'XI' };
export const INTRA_CFG0 = { tol: 1, incoterm: 'DDP', regimen: '1', ncDef: '31052090', txtServ: 'SERVICIOS', nifIntro: 'Sí' };
export const MES_L = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const r2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
const tx = (x) => String(x ?? '').trim().replace(/\s+/g, '').toUpperCase();
const nifN = (x) => String(x ?? '').toUpperCase().replace(/[\s.-]/g, '');
const kf = (v) => String(v ?? '').toUpperCase().replace(/\s+/g, '');

// número en formato español o inglés → número (null si está vacío o no es número)
export function numIt(x) {
  if (x === null || x === undefined || x === '') return null;
  if (typeof x === 'number') return x;
  let s = String(x).trim().replace(/\s/g, ''); if (!s) return null;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s); return Number.isNaN(n) ? null : n;
}
// fecha (serie de Excel, Date, dd/mm/aaaa o aaaa-mm-dd) → Date en UTC (null si no es fecha)
export function fechaIt(v) {
  if (v === null || v === undefined || v === '') return null;
  if (v instanceof Date) return Number.isNaN(+v) ? null : new Date(Date.UTC(v.getFullYear(), v.getMonth(), v.getDate()));
  if (typeof v === 'number') return v > 20000 && v < 80000 ? new Date(Math.round((v - 25569) * 86400000)) : null;
  const s = String(v).trim(); let m;
  if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})/))) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(Date.UTC(y, +m[2] - 1, +m[1])); }
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return null;
}
export const fdmy = (d) => (d ? `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}/${d.getUTCFullYear()}` : '');

// cálculo de las columnas grises de cada línea. ent = líneas de libro R.UE (entregas), adq = S.UE.NR/RD/SR (adquisiciones de bienes)
export function calcIntra(rows, C, ent, adq) {
  const nifRUE = new Set(ent.map((l) => nifN(l.nif))), nifSUE = new Set(adq.map((l) => nifN(l.nif)));
  const facRUE = new Set(ent.map((l) => kf(l.doc)).filter(Boolean)), facSUE = new Set(adq.map((l) => kf(l.doc)).filter(Boolean));
  return rows.map((r) => {
    const f = fechaIt(r[0]), o = { r, fecha: f };
    o.anio = f ? f.getUTCFullYear() : ''; o.mes = f ? f.getUTCMonth() + 1 : '';
    const dir = String(r[1] ?? '').trim().toLowerCase(); o.flujo = /^distribuci|^expedici|^salida/.test(dir) ? 'Expedición' : /^llegada|^introducci|^entrada/.test(dir) ? 'Introducción' : '';
    const p = String(r[2] ?? '').trim().toUpperCase(); o.em = p === '' ? '' : p.length === 2 ? p : (INTRA_ISO3[p] || '');
    o.servicio = !f ? '' : (C.txtServ && String(r[12] || '').toUpperCase().includes(String(C.txtServ).toUpperCase()) ? 'Sí' : 'No');
    o.nc = !f ? '' : (String(r[6] ?? '').trim() || C.ncDef);
    const x = nifN(r[10]), pref = o.em === 'GR' ? 'EL' : o.em, iso = INTRA_ISO3[x.slice(0, 3)] || '';
    o.nifExp = x === '' ? '' : (iso && Number.isNaN(+x.charAt(2))) ? (iso === 'GR' ? 'EL' : iso) + x.slice(3) : (/^\d+$/.test(x) ? pref + x : x);
    o.incluir = (!f || o.servicio === 'Sí') ? 0 : 1;
    o.valor = o.incluir === 1 ? (numIt(r[8]) || 0) : 0;
    // en el fichero una línea con valor negativo se declara en el flujo contrario
    o.flujoF = (numIt(r[8]) || 0) < 0 ? (o.flujo === 'Introducción' ? 'Expedición' : o.flujo === 'Expedición' ? 'Introducción' : o.flujo) : o.flujo;
    const av = [];
    if (f) {
      if (o.servicio === 'Sí') av.push('• Servicio: excluido del fichero');
      else {
        if (o.em === '') av.push('✖ País no reconocido'); if (String(r[3] ?? '').trim() === '') av.push('✖ Sin provincia'); if (!(Math.abs(numIt(r[7]) || 0) > 0)) av.push('✖ Peso 0');
        if (o.flujoF === 'Expedición' && (o.nifExp.length < 4 || o.nifExp.length > 14 || o.nifExp.slice(0, 2) !== (o.em === 'GR' ? 'EL' : o.em))) av.push('✖ NIF IVA no válido');
        if (String(r[6] ?? '').trim() === '') av.push('• NC por defecto');
        if (o.flujoF === 'Introducción' && String(r[4] ?? '').trim() === '12') av.push('• Naturaleza 12 en llegada: revisar');
      }
    }
    o.avisos = av.join(' | ');
    // la línea suma en su partida original: un abono de emitidas declarado como llegada cuenta en expediciones (en negativo) y al revés
    const fk = kf(r[13]);
    o.flujoConc = o.incluir !== 1 ? '' : fk ? ((o.flujo === 'Introducción' && facRUE.has(fk) && !facSUE.has(fk)) ? 'Expedición' : (o.flujo === 'Expedición' && facSUE.has(fk) && !facRUE.has(fk)) ? 'Introducción' : o.flujo)
      : (o.flujo === 'Introducción' && nifRUE.has(o.nifExp) && !nifSUE.has(o.nifExp)) ? 'Expedición' : (o.flujo === 'Expedición' && !nifRUE.has(o.nifExp) && nifSUE.has(o.nifExp)) ? 'Introducción' : o.flujo;
    o.impConc = o.flujoConc === '' ? 0 : (o.flujoConc === o.flujo ? 1 : -1) * o.valor;
    return o;
  });
}
// línea del fichero AEAT (EM;Provincia;Incoterm;Naturaleza;Transporte;Puerto;NC;País origen;Régimen;Masa;Unid.supl.;Valor facturado;Valor estadístico;NIF)
export function lineaIntra(o, C) {
  const inv = o.flujoF !== o.flujo;
  const nf = (x, d) => { let n = numIt(x); if (n !== null && inv) n = Math.abs(n); return n === null ? '' : n.toFixed(d).replace('.', ','); };
  const pr = String(o.r[3] ?? '').trim(), prov = pr === '' ? '' : (/^\d+$/.test(pr) ? pr.padStart(2, '0') : tx(pr));
  const cn = String(o.r[4] ?? '').trim(), nat = /^\d+$/.test(cn) ? cn.padStart(2, '0') : tx(cn);
  const nif = (o.flujoF === 'Introducción' && C.nifIntro !== 'Sí') ? '' : o.nifExp;
  return `${[o.em, prov, tx(C.incoterm), nat, tx(o.r[5]), '', tx(o.nc), o.em, tx(C.regimen), nf(o.r[7], 3), '', nf(o.r[8], 2), nf(o.r[9], 2), nif].join(';')};`;
}
// Excel de Business Central: se pasa a las 14 columnas de Dynamics. «Envío» = expedición; «Albarán» = llegada. La provincia sale del CIF de la empresa (B18… = 18).
export function intraDeBC(filas, cifEmp) {
  let c, ini;
  const hi = filas.findIndex((r) => r && r.some((x) => norm(x) === 'cod arancelario' || norm(x) === 'cód. arancelario') && r.some((x) => norm(x) === 'tipo') && r.some((x) => norm(x) === 'valor estadistico' || norm(x) === 'valor estadístico'));
  if (hi >= 0) {
    const H = filas[hi].map((x) => norm(x)), ix = (n) => H.indexOf(norm(n));
    c = { tipo: ix('Tipo'), fecha: ix('Fecha'), doc: ix('N.º documento'), prod: ix('N.º producto'), nc: ix('Cód. arancelario'), pais: ix('Código país/región'), nif: ix('CIF/NIF'), nat: ix('Naturaleza de la transacción'), mt: ix('Modo transporte'), peso: ix('Peso neto'), imp: ix('Importe'), est: ix('Valor estadístico') }; ini = hi + 1;
  } else {
    const j = filas.findIndex((r) => r && /^(albaran|envio|recepcion)/.test(norm(r[0])) && fechaIt(r[1]) && /^\d{8}$/.test(String(r[5] ?? '').trim()));
    if (j < 0) return null;
    c = { tipo: 0, fecha: 1, doc: 2, prod: 3, nc: 5, pais: 7, nif: 8, nat: 10, mt: 11, peso: 14, imp: 16, est: 17 }; ini = j;
  }
  const cif = String(cifEmp ?? '').toUpperCase().replace(/[^A-Z0-9]/g, ''), prov = /^[A-Z]\d{2}/.test(cif) ? cif.slice(1, 3) : '';
  const g = (r, k) => (c[k] >= 0 ? r[c[k]] : null);
  return filas.slice(ini).filter((r) => r && r.some((v) => v !== null && v !== '') && fechaIt(g(r, 'fecha'))).map((r) => {
    let nif = String(g(r, 'nif') ?? '').trim().toUpperCase().replace(/[\s.-]/g, ''); if (/^[A-Z]{2}/.test(nif) && nif.slice(0, 2) === nif.slice(2, 4)) nif = nif.slice(2);
    return [g(r, 'fecha'), /^env/.test(norm(g(r, 'tipo'))) ? 'Expedición' : 'Llegada', String(g(r, 'pais') ?? '').trim(), prov, g(r, 'nat'), g(r, 'mt'), String(g(r, 'nc') ?? '').trim(), numIt(g(r, 'peso')), numIt(g(r, 'imp')), numIt(g(r, 'est')), nif, g(r, 'prod'), '', g(r, 'doc')];
  });
}
// filas de un Excel (o texto pegado) → filas de 14 columnas con fecha dd/mm/aaaa; sin cabecera ni filas vacías
export function filasIntra(filas, cifEmp) {
  const bc = intraDeBC(filas, cifEmp); if (bc) filas = bc;
  const hd = filas.find((r) => r && String(r[0] ?? '').trim().toLowerCase() === 'fecha');
  const nm = (s) => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
  const pos = INTRA_COLS.map((c, j) => (hd ? hd.findIndex((x) => nm(x) === nm(c)) : j));
  const porNombre = hd && pos.filter((i) => i >= 0).length >= 12 ? pos : INTRA_COLS.map((_, j) => j);
  const out = [];
  filas.forEach((r) => {
    if (!r || !r.some((v) => v !== null && v !== undefined && v !== '')) return; if (String(r[0] ?? '').trim().toLowerCase() === 'fecha') return;
    const rr = bc ? r : porNombre.map((i) => (i >= 0 ? r[i] : undefined)), f = fechaIt(rr[0]); if (!f) return;
    const fila = INTRA_COLS.map((_, j) => { const v = rr[j]; return v instanceof Date ? fdmy(fechaIt(v)) : (v === undefined ? null : v); }); fila[0] = fdmy(f); out.push(fila);
  });
  return out;
}
// líneas de «nuevas» que todavía no están en «rows» (por contenido y número de veces)
export function sinRepetir(rows, nuevas) {
  const firma = (r) => JSON.stringify(INTRA_COLS.map((_, j) => {
    if (j === 0) { const f = fechaIt(r[0]); return f ? fdmy(f) : String(r[0] ?? '').trim(); }
    if (j >= 7 && j <= 9) { const n = numIt(r[j]); return n === null ? '' : n.toFixed(3); }
    const t = String(r[j] ?? '').trim().replace(/\s+/g, ' ').toUpperCase(); return /^\d+$/.test(t) && j >= 3 && j <= 5 ? String(+t) : t;
  }));
  const tengo = new Map(); rows.forEach((r) => { const k = firma(r); tengo.set(k, (tengo.get(k) || 0) + 1); });
  const vistas = new Map();
  return nuevas.filter((r) => { const k = firma(r), n = (vistas.get(k) || 0) + 1; vistas.set(k, n); return n > (tengo.get(k) || 0); });
}
// texto pegado (tabuladores) → filas
export const filasDeTexto = (t) => String(t || '').split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split('\t').map((c) => (c === '' ? null : c.trim())));

// conciliación por factura de un mes: Intrastat (por flujo de conciliación) frente al 349 del libro
export function conciliarMes(O, mes, anio, ent, adq, tol) {
  const out = {};
  [['Expedición', ent], ['Introducción', adq]].forEach(([fl, libro]) => {
    const m = new Map(), put = (k, f) => { const o = m.get(k) || { fac: k, it: 0, lib: 0, nIt: 0, nLib: 0 }; f(o); m.set(k, o); };
    O.filter((o) => o.anio === anio && o.mes === mes && o.flujoConc === fl).forEach((o) => put(String(o.r[13] || '(sin factura)').trim(), (x) => { x.it = r2(x.it + o.impConc); x.nIt++; }));
    libro.forEach((l) => put(String(l.doc || '(sin factura)').trim(), (x) => { x.lib = r2(x.lib + (l.base || 0)); x.nLib++; }));
    const F = [...m.values()].sort((a, b) => a.fac.localeCompare(b.fac, 'es', { numeric: true })).map((x) => {
      const d = r2(x.it - x.lib);
      x.dif = d; x.est = x.nIt && x.nLib ? (Math.abs(d) <= tol ? ['ok', 'Cuadra'] : ['ko', 'Importe distinto']) : x.nLib ? ['ko', 'Solo en el 349: ¿servicio declarado como bien?'] : ['ko', 'Solo en Intrastat: no está en el 349 como bien'];
      return x;
    });
    out[fl] = { F, it: r2(F.reduce((s, x) => s + x.it, 0)), lib: r2(F.reduce((s, x) => s + x.lib, 0)) };
  });
  return out;
}
export const oblIntrastat = (e, emp) => ['HER', 'ESP', 'HIS', 'FER'].includes(String(emp ?? '').toUpperCase()) || /herogra\s+fertiliz|herogra\s+especiales|hispalense|fertinova/i.test(e?.nombre ?? '');
