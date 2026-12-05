// Modelos 583 (impuesto sobre el valor de la producción de energía eléctrica) y 592 (envases de plástico no reutilizables), portados de ContaGestión
import { fechaIt, fdmy, numIt } from './intrastat.js';
const r2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
const r3 = (v) => Math.round(v * 1000) / 1000;
const norm = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
export const M583_PER = [['1T', '1er pago fraccionado (enero-marzo)', '1 al 20 de mayo'], ['2T', '2º pago fraccionado (enero-junio)', '1 al 20 de septiembre'], ['3T', '3er pago fraccionado (enero-septiembre) · pago único si < 500.000 €', '1 al 20 de noviembre'], ['4T', '4º pago fraccionado (enero-diciembre)', '1 al 20 de febrero del año siguiente'], ['0A', 'Autoliquidación anual', '1 al 30 de noviembre del año siguiente']];
// ejercicio 2023: suspendido · 2024: 50/75/100/100 % · 2026 (RDL 18/2026): 90/0/70/60 % · tipo 7 % (3,5 % en 2027 y 0 % desde 2028)
const pct = (y, q) => (y === 2023 ? 0 : y === 2024 ? [0.5, 0.75, 1, 1][q] : y === 2026 ? [0.9, 0, 0.7, 0.6][q] : 1);
const tipo583 = (y) => (y >= 2028 ? 0 : y === 2027 ? 3.5 : 7);
const inst0 = () => ({ reg: '', deleg: '', mwh: '', q: ['', '', '', ''], a0: '' });
export const datos583 = (e, ej) => { const m = ((e.m583 ||= {})[ej] ||= {}); if (!m.inst || !m.inst.length) m.inst = [inst0()]; return m; };
export function calc583(e, ej, movs) {
  const E = datos583(e, ej), tipo = tipo583(ej);
  let auto = null;
  if (E.cta && movs) { const r = [0, 0, 0, 0]; let hay = false; movs(E.cta).forEach((l) => { if (String(l.fecha ?? '').slice(0, 4) !== String(ej)) return; hay = true; r[Math.floor((Number(String(l.fecha).slice(5, 7)) - 1) / 3)] += (+l.haber || 0) - (+l.debe || 0); }); auto = hay ? r.map(r2) : null; }
  const prev = (e.m583 || {})[ej - 1], prevTot = prev && prev.inst ? prev.inst.reduce((s, i) => s + (i.q || []).reduce((a, x) => a + (+x || 0), 0), 0) : null;
  const grande = E.grande !== undefined ? !!E.grande : prevTot !== null ? prevTot > 500000 : true, per = E.per || (grande ? '1T' : '3T');
  const pers = grande ? ['1T', '2T', '3T', '4T', '0A'] : ['3T', '0A'], nQ = { '1T': 1, '2T': 2, '3T': 3, '4T': 4, '0A': 4 };
  const inst = E.inst.map((I, k) => {
    const q = [0, 1, 2, 3].map((i) => { const v = I.q && I.q[i]; return v !== '' && v !== undefined && v !== null ? +v : k === 0 && auto ? auto[i] : 0; });
    const acum = I.a0 !== '' && I.a0 !== undefined && I.a0 !== null && !Number.isNaN(+I.a0) ? +I.a0 : null;
    const calc = {}; let pagos = 0;
    pers.forEach((p) => { const base = r2(p === '0A' && acum !== null ? acum * pct(ej, 3) : q.slice(0, nQ[p]).reduce((s, x, i) => s + x * pct(ej, i), 0)), cuota = r2(base * tipo / 100), dif = p === '0A' ? r2(cuota - pagos) : r2(Math.max(0, cuota - pagos)); calc[p] = { base, cuota, pagos: r2(pagos), dif }; if (p !== '0A') pagos += dif; });
    return { I, q, calc, tiene: q.some((v) => v) || acum !== null };
  });
  return { ej, E, auto, tipo, grande, per: pers.includes(per) ? per : pers[0], pers, inst, tot: (p) => r2(inst.reduce((s, x) => s + (x.calc[p] ? x.calc[p].dif : 0), 0)) };
}

// ---------- 592 ----------
export const datos592 = (e) => { const m = (e.m592 ||= {}); m.cab ||= {}; m.comp ||= {}; m.fab ||= []; m.aic ||= []; return m; };
const rango = (ej, per) => (/^[1-4]T$/.test(per) ? [Date.UTC(ej, (+per[0] - 1) * 3, 1), Date.UTC(ej, +per[0] * 3, 1)] : /^\d\d$/.test(per) ? [Date.UTC(ej, +per - 1, 1), Date.UTC(ej, +per, 1)] : [Date.UTC(ej, 0, 1), Date.UTC(ej + 1, 0, 1)]);
export function calc592(d, ej, per) {
  const [t0, t1] = rango(+ej, per), tipo = +(d.cab.tipo === undefined || d.cab.tipo === '' ? 0.45 : String(d.cab.tipo).replace(',', '.')) || 0;
  const t = (r) => { const f = fechaIt(r.fecha); return f ? f.getTime() : NaN; }, en = (r) => t(r) >= t0 && t(r) < t1, c = (r) => String(r.concepto ?? '').trim().charAt(0), rg = (r) => String(r.regimen ?? '').trim().charAt(0).toLowerCase();
  const fab = d.fab.filter(en), aic = d.aic.filter(en), s = (l, k) => r3(l.reduce((a, r) => a + (+r[k] || 0), 0));
  const dedKg = r3(s(fab.filter((r) => c(r) === '3'), 'kgnr') + s(aic.filter((r) => ['2', '3', '4'].includes(c(r))), 'kgnr'));
  const antes = (r) => t(r) < t0, hasta = (r) => t(r) < t1;
  const suma = (filtro, k) => r3(d.fab.filter((r) => filtro(r) && c(r) === '4' && rg(r) === 'a').reduce((a, r) => a + (+r[k] || 0), 0) + d.aic.filter((r) => filtro(r) && c(r) === '1' && rg(r) === 'a').reduce((a, r) => a + (+r[k] || 0), 0));
  const kgAc = suma(hasta, 'kg'), baseAc = suma(hasta, 'kgnr'), cuotaAc = r2(baseAc * tipo), dedAc = r2(r2(suma(antes, 'kgnr') * tipo) + dedKg * tipo), ded = r2(dedKg * tipo), comp = +((d.comp || {})[`${ej}-${per}`]) || 0, res = r2(cuotaAc - dedAc - comp);
  return { ej, per, tipo, ded, dedKg, comp, res, kgAc, baseAc, cuotaAc, dedAc, fab, aic, nFab: d.fab.length, nAic: d.aic.length };
}
// Excel del libro registro AIC (tabla E) y/o contabilidad de fabricantes (tabla D) de la hoja Mod592 → { nF, nA }
export function importar592(hojas, d, archivo) {
  let nF = 0, nA = 0; const col = (H, rx) => H.findIndex((h) => rx.test(h));
  hojas.forEach((sh) => {
    const rows = sh.filas || [];
    for (let i = 0; i < rows.length; i++) {
      const H = (rows[i] || []).map((v) => norm(v));
      if (!(H.some((h) => /^kilogramos/.test(h)) && H.some((h) => /^concepto/.test(h)) && H.some((h) => /^fecha/.test(h)))) continue;
      const esFab = H.some((h) => /^descripcion producto/.test(h));
      const I = { as: col(H, /^n asiento/), con: col(H, /^concepto/), cla: col(H, /^clave producto/), des: col(H, /^descripcion producto/), fe: col(H, /^fecha/), ju: col(H, /^justificante/), kg: col(H, /^kilogramos/), nr: col(H, /^kg no reciclados/), re: col(H, /^regimen fiscal/), no: col(H, /^(destinatario|proveedor)/), nif: col(H, /^nif/) };
      for (let j = i + 1; j < rows.length; j++) {
        const r = rows[j] || [], first = String(r[I.as] ?? r[I.con] ?? '').trim();
        if (/^totales?$/i.test(first)) break;
        const num = (v) => (typeof v === 'number' ? v : numIt(v));
        if (!String(r[I.con] ?? '').trim() || num(r[I.kg]) === null) continue;
        const fila = { asiento: String(r[I.as] ?? ''), concepto: String(r[I.con] ?? ''), clave: String(r[I.cla] ?? ''), desc: I.des >= 0 ? String(r[I.des] ?? '') : '', fecha: fdmy(fechaIt(r[I.fe])), justificante: String(r[I.ju] ?? ''), kg: num(r[I.kg]) || 0, kgnr: num(r[I.nr]) ?? num(r[I.kg]) ?? 0, regimen: String(r[I.re] ?? ''), nombre: String(r[I.no] ?? ''), nif: String(r[I.nif] ?? ''), arch: archivo };
        const lista = esFab ? d.fab : d.aic, k = [fila.asiento, fila.fecha, fila.justificante, fila.kg].join('|');
        if (lista.some((x) => [x.asiento, x.fecha, x.justificante, x.kg].join('|') === k)) continue;
        lista.push(fila); if (esFab) nF++; else nA++;
      }
      i++;
    }
  });
  return { nF, nA };
}
// escribe un valor en la ruta «583|ej|inst|k|campo», «583|ej|campo», «592|cab|campo» o «592|comp|ej-per»
export function poner(e, ruta, v) {
  const p = ruta.split('|'), num = (x) => { const t = String(x).trim(); if (t === '') return ''; const n = parseFloat(t.replace(/\./g, '').replace(',', '.')); return Number.isNaN(n) ? '' : n; };
  if (p[0] === '583') {
    const E = datos583(e, +p[1]);
    if (p[2] === 'inst') { const I = E.inst[+p[3]]; if (!I) return; const c = p[4]; if (/^q\d$/.test(c)) I.q[+c[1]] = num(v); else if (c === 'a0') I.a0 = num(v); else I[c] = v; }
    else if (p[2] === 'grande') E.grande = v === true || v === 'true'; else E[p[2]] = v;
  } else if (p[0] === 'a22') {
    const a = datosA22(e), par = (t, num2) => Object.fromEntries(String(t).split(';').map((x) => x.split('=')).filter((x) => x[0].trim() && x[1] !== undefined).map((x) => [x[0].trim(), num2 ? parseFloat(String(x[1]).replace(',', '.')) || 0 : x[1].trim()]));
    if (p[1] === 'fila') { const f = a.filas[+p[2]]; if (f) f[p[3]] = v; }
    else if (p[1] === 'cfg') a.cfg[p[2]] = p[2] === 'nifs' ? par(v, false) : p[2] === 'kg' ? par(v, true) : p[2] === 'tipo' ? (parseFloat(String(v).replace(',', '.')) || 0.45) : v;
  } else if (p[0] === '592') {
    const d = datos592(e);
    if (p[1] === 'cab') d.cab[p[2]] = v; else if (p[1] === 'comp') { const n = num(v); if (n === '') delete d.comp[p[2]]; else d.comp[p[2]] = n; }
  }
}

// ---------- A22 · solicitudes de devolución del impuesto de envases de plástico ----------
const A22_CAMPOS = [['per', 'Periodo (trimestre)', 8], ['fpres', 'Fecha de presentación', 11], ['motivo', 'Motivo (exportación, envío UE, no reutilizable…)', 26], ['kg', 'Kg de plástico no reciclado', 10], ['imp', 'Importe solicitado (€)', 11], ['estado', 'Estado', 12], ['fdev', 'Fecha devolución', 11], ['dev', 'Importe devuelto (€)', 11], ['obs', 'Observaciones', 24]];
const A22_CFG0 = { cae: 'ES00019FP001Q', a2: '2', a4: '1', a9: '19', v2: 'D', v5: '3', v10: 'CLIENTE', tipo: 0.45, nifs: { 'PLASTICOS VANGUARDIA': 'A28118230' }, kg: { DVZ498: 0.104, MAB559: 0.059 }, desde: '', hasta: '' };
export const datosA22 = (e) => { const a = (e.a22 ||= {}); a.filas ||= []; a.cfg ||= {}; a.src ||= { compras: [], ventas: [], archivos: [] }; a.src.compras ||= []; a.src.ventas ||= []; a.src.archivos ||= []; return a; };
const cfgA22 = (a) => ({ ...A22_CFG0, ...a.cfg });
const nA = (v) => (typeof v === 'number' ? v : (numIt(v) || 0));
const iso = (v) => { const d = fechaIt(v); return d ? d.toISOString().slice(0, 10) : null; };
// Excel del ERP (hojas «Compras …» y «Ventas …» de cada año) → { nc, nv }
export function importarA22(hojas, a, archivo) {
  const Sx = a.src; let nc = 0, nv = 0;
  const porAnio = hojas.some((s) => /^(compras|ventas)\b/i.test(s.nombre ?? '') && !/consolid/i.test(s.nombre ?? ''));
  hojas.forEach((s) => {
    const nm = String(s.nombre ?? ''), esC = /compra/i.test(nm), esV = /venta/i.test(nm); if (!esC && !esV) return; if (porAnio && /consolid/i.test(nm)) return;
    const rows = s.filas || [], hr = rows.findIndex((r) => r && r.some((v) => /^fecha$/i.test(String(v ?? '').trim())) && r.some((v) => /^factura$/i.test(String(v ?? '').trim()))); if (hr < 0) return;
    const H = rows[hr].map((v) => String(v ?? '').trim().toLowerCase()), ix = (rx) => H.findIndex((h) => rx.test(h));
    const iF = ix(/^fecha$/), iFa = ix(/^factura$/), iP = ix(/^producto$/), iQ = ix(/^cantidad$/);
    if (esC) {
      const iPr = ix(/^proveedor/), iL = ix(/^lote$/), iI = ix(/^importe/);
      rows.slice(hr + 1).forEach((r) => { if (!r || !r[iFa] || !r[iF]) return; const fa = String(r[iFa]).trim(); if (Sx.compras.some((x) => x.fa === fa)) return; const f = iso(r[iF]); if (!f) return;
        Sx.compras.push({ fa, fecha: f, prov: String(r[iPr] ?? '').trim(), prod: String(r[iP] ?? '').trim(), q: nA(r[iQ]), lote: String(r[iL] ?? '').trim(), imp: nA(r[iI]) }); nc++; });
    } else {
      const iCl = ix(/^cliente/), iKg = ix(/^kg/), iPa = ix(/^pa[ií]s/), iI = ix(/^importe/);
      rows.slice(hr + 1).forEach((r, j) => { if (!r || !r[iFa] || !r[iF]) return; const f = iso(r[iF]); if (!f) return;
        const k = `${String(r[iFa]).trim()}|${String(r[iP] ?? '').trim()}|${nA(r[iQ])}|${nm}|${j}`; if (Sx.ventas.some((x) => x.k === k)) return;
        Sx.ventas.push({ k, fa: String(r[iFa]).trim(), fecha: f, cli: String(r[iCl] ?? '').trim(), prod: String(r[iP] ?? '').trim(), q: nA(r[iQ]), kg: nA(r[iKg]), pais: String(r[iPa] ?? '').trim(), imp: nA(r[iI]) }); nv++; });
    }
  });
  Sx.archivos = Sx.archivos.filter((x) => x !== archivo).concat([archivo]);
  return { nc, nv };
}
// reparto de las compras nacionales (lotes) entre las ventas por fecha; al A22 van las ventas fuera de España
export function calcA22(a) {
  const Sx = a.src, C = cfgA22(a), fac = (prod) => { const k = Object.keys(C.kg).find((x) => String(prod).toUpperCase().includes(x.toUpperCase())); return k ? +C.kg[k] : (/50\s*%\s*R/i.test(prod) ? 0.059 : 0.104); };
  const nif = (prov) => { const k = Object.keys(C.nifs).find((x) => String(prov).toUpperCase().includes(x.toUpperCase())); return k ? C.nifs[k] : ''; };
  const lots = Sx.compras.slice().sort((x, y) => x.fecha.localeCompare(y.fecha) || String(x.lote).localeCompare(String(y.lote))).map((c) => ({ ...c, rest: c.q, asig: 0, asigF: 0, n: 0, fac: new Set(), paises: new Set(), ini: null, fin: null }));
  const esFuera = (v) => v.pais && !/^espa[ñn]a$/i.test(v.pais), lin = new Map(); let sinLote = 0;
  Sx.ventas.slice().sort((x, y) => x.fecha.localeCompare(y.fecha) || x.fa.localeCompare(y.fa)).forEach((v) => {
    let q = v.q;
    for (const L of lots) {
      if (q <= 0) break; if (L.rest <= 0) continue; if (L.fecha >= v.fecha) break;
      const t = Math.min(q, L.rest); L.rest -= t; q -= t; L.asig += t; L.fac.add(v.fa); L.paises.add(v.pais); L.ini = L.ini || v.fecha; L.fin = v.fecha;
      if (esFuera(v)) { L.asigF += t; const k = `${L.fa}|${v.fa}`; if (!lin.has(k)) lin.set(k, { L, v, q: 0 }); lin.get(k).q += t; }
    }
    if (q > 0) sinLote += q;
  });
  lots.forEach((L) => { L.n = L.fac.size; });
  const ok = (d) => (!C.desde || d >= C.desde) && (!C.hasta || d <= C.hasta);
  const ventas = [...lin.values()].filter((x) => ok(x.v.fecha)).map((x) => { const kg = +(x.q * fac(x.L.prod)).toFixed(3);
    return { comp: x.L.fa, venta: x.v.fa, fecha: x.v.fecha, cod: String(+(String(x.v.cli).match(/^\s*(\d+)/) || [0, ''])[1] || ''), cli: String(x.v.cli).replace(/^\s*\d+\s*-\s*/, ''), prod: x.L.prod, q: x.q, kg, imp: r2(kg * C.tipo), pais: x.v.pais }; });
  const usadas = new Set(ventas.map((v) => v.comp));
  const compras = lots.filter((L) => usadas.has(L.fa)).map((L) => { const kg = +(L.q * fac(L.prod)).toFixed(3); return { fa: L.fa, fecha: L.fecha, nif: nif(L.prov), prov: L.prov, prod: L.prod, q: L.q, kg, cuota: r2(kg * C.tipo) }; });
  const trim = {}; ventas.forEach((v) => { const t = `${v.fecha.slice(0, 4)}-${Math.ceil(+v.fecha.slice(5, 7) / 3)}T`; const o = (trim[t] ||= { kg: 0, imp: 0, q: 0, n: 0 }); o.kg += v.kg; o.q += v.q; o.imp += v.imp; o.n++; });
  return { C, lots, ventas, compras, trim, sinLote };
}
// ficheros .csv de la solicitud: tipo 'adq' (adquisiciones) o 'venta' → { texto, nombre }
export function csvA22(a, tipo, e) {
  const R = calcA22(a), C = R.C, d = (s) => fdmy(new Date(`${s}T00:00:00Z`)), py = (v) => { const t = String(v); return /[.e]/.test(t) ? t : `${t}.0`; }, n3 = (v) => py(+v.toFixed(3)), n2 = (v) => py(+v.toFixed(2));
  const q = (x) => { const t = String(x ?? ''); return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const filas = tipo === 'adq' ? R.compras.slice().sort((x, y) => x.fa.localeCompare(y.fa)).map((c) => [c.fa, d(c.fecha), C.a2, '', C.a4, c.nif, c.prov, C.cae, C.a9, c.prod, c.q, n3(c.kg), n2(c.cuota)])
    : R.ventas.slice().sort((x, y) => x.venta.localeCompare(y.venta) || x.comp.localeCompare(y.comp)).map((v) => [v.comp, C.v2, v.venta, d(v.fecha), C.v5, v.cod, v.cli, v.prod, v.q, C.v10, n3(v.kg), n2(v.imp)]);
  const rng = (C.desde || '').slice(0, 4) + (C.hasta && C.hasta.slice(0, 4) !== (C.desde || '').slice(0, 4) ? `-${C.hasta.slice(0, 4)}` : '');
  return { texto: `﻿${filas.map((r) => r.map(q).join(',')).join('\r\n')}\r\n`, nombre: `${tipo === 'adq' ? 'ADQUISICION' : 'VENTA'}_A22_${e.siglas || e.cif || e.nif || 'empresa'}${rng ? `_${rng}` : ''}.csv` };
}
// «Pasar a solicitudes por trimestre»: una solicitud por trimestre de venta (sustituye las pendientes del mismo trimestre)
export function pasarA22(a) {
  const R = calcA22(a);
  Object.entries(R.trim).sort().forEach(([t, o]) => { a.filas = a.filas.filter((f) => f.per !== t); a.filas.push({ per: t, fpres: '', motivo: 'Venta de envases a clientes fuera de España', kg: String(r3(o.kg)).replace('.', ','), imp: String(r2(o.imp)).replace('.', ','), estado: 'Pendiente', fdev: '', dev: '', obs: '' }); });
  a.filas.sort((x, y) => String(x.per).localeCompare(String(y.per)));
}

// ---------- HTML ----------
export function crearM583592({ fmt, esc }) {
  const nf = (v) => fmt(v || 0), cero = (v) => (Math.abs(v || 0) < 0.005 ? '<span class="cero">-</span>' : nf(v));
  const fila = (t, v, o = '', cls = '') => `<tr${cls ? ` class="${cls}"`: ''}><td>${t}</td><td class="n">${v}</td><td class="muted-o">${o}</td></tr>`;
  const tabla = (filas) => `<div class="cens-wrap"><table class="dash-tab cens-liq cens-cc cens-is"><thead><tr><th>Concepto</th><th>Importe</th><th>Origen</th></tr></thead><tbody>${filas}</tbody></table></div>`;
  const inp = (ruta, v, ph = '', w = '') => `<input class="m5in" data-m5="${esc(ruta)}" value="${esc(v === '' || v === undefined || v === null ? '' : v)}" placeholder="${esc(ph)}"${w ? ` size="${w}"` : ''}>`;
  const inpN = (ruta, v, ph) => inp(ruta, v === '' || v === undefined || v === null ? '' : fmt(+v), ph, 14);
  function m583(e, emp, ej, movs) {
    const R = calc583(e, ej, movs), p = R.per, PI = M583_PER.find((x) => x[0] === p), pre = (y) => `583|${y}`;
    const tablaRet = (RX, y) => `<div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Nº registro / CIL</th><th>Delegación</th><th>1er trimestre</th><th>2º trimestre</th><th>3er trimestre</th><th>4º trimestre</th><th>0A · acumulado enero–diciembre</th><th>MWh (anual)</th><th></th></tr></thead><tbody>${RX.inst.map((x, k) => `<tr><td>${inp(`${pre(y)}|inst|${k}|reg`, x.I.reg, 'RO/RE o CIL', 16)}</td><td>${inp(`${pre(y)}|inst|${k}|deleg`, x.I.deleg, '', 6)}</td>${[0, 1, 2, 3].map((i) => `<td>${inpN(`${pre(y)}|inst|${k}|q${i}`, x.I.q && x.I.q[i], !(x.I.q && x.I.q[i] !== '' && x.I.q[i] !== undefined) && k === 0 && RX.auto ? fmt(RX.auto[i]) : '0,00')}</td>`).join('')}<td>${inpN(`${pre(y)}|inst|${k}|a0`, x.I.a0, !(x.I.a0 !== '' && x.I.a0 !== undefined) && k === 0 && RX.auto ? fmt(RX.auto.reduce((a, b) => a + b, 0)) : '0,00')}</td><td>${inp(`${pre(y)}|inst|${k}|mwh`, x.I.mwh, '', 10)}</td><td>${RX.inst.length > 1 ? `<a class="lnk noprint" data-m5del="${y}|${k}">✕</a>` : ''}</td></tr>`).join('')}</tbody></table></div><p class="noprint"><button class="btn" data-m5add="${y}">Añadir instalación</button></p>`;
    const liq = (RX, per) => RX.inst.map((x, k) => { const cc = x.calc[per] || { base: 0, cuota: 0, pagos: 0, dif: 0 };
      return `<h4 style="margin:10px 0 4px">${RX.inst.length > 1 ? 'Instalación ' + esc(x.I.reg || String(k + 1)) : 'Instalación'}</h4>${tabla(
        fila('a) Número de registro (RO/RE) o CIL', esc(x.I.reg || '—'), '') + fila('b) Delegación de la AEAT donde radica la instalación', esc(x.I.deleg || '—'), '') + (per === '0A' ? fila('c) Energía eléctrica medida en barras de central (MWh)', esc(x.I.mwh || '—'), '') : '')
        + fila('d) Base imponible', nf(cc.base), 'Retribuciones acumuladas × porcentaje que integra la base (art. 6 Ley 15/2012)') + fila('e) Tipo impositivo (%)', nf(RX.tipo), '') + fila('f) Cuota íntegra', nf(cc.cuota), 'd × e', '')
        + fila('g) Pagos fraccionados realizados del ejercicio', nf(cc.pagos), '') + fila(`h) Cuota diferencial`, nf(cc.dif), per === '0A' ? 'f − g · negativa: a devolver' : 'f − g · si es negativa, cero', 'cens-tot'))}`; }).join('');
    const pctTxt = [0, 1, 2, 3].map((i) => `${Math.round(pct(ej, i) * 100)} %`).join(' · ');
    const nota = `Ejercicio ${ej}: tipo ${nf(R.tipo)} %; porcentaje de las retribuciones de cada trimestre que integra la base: ${pctTxt}.${ej === 2026 ? ' Real Decreto-ley 18/2026, de 29 de junio: minoración del 10 % (1T), 100 % (2T), 30 % (3T) y 40 % (4T) para los pagos fraccionados y la autoliquidación de 2026.' : ej === 2027 ? ' Real Decreto-ley 18/2026: tipo del 3,5 % en 2027.' : ej >= 2028 ? ' Real Decreto-ley 18/2026: tipo del 0 %; no hay que autoliquidar ni hacer pagos fraccionados.' : ''}`;
    const sinDatos = !R.auto && !R.inst.some((x) => (x.I.q || []).some((v) => v !== '' && v !== undefined)) ? '<div class="warn">Escribe las retribuciones de cada trimestre (importe total por la electricidad incorporada al sistema, según la notificación del operador) o indica la cuenta de ventas de electricidad para tomarlas del mayor.</div>' : '';
    const y0 = ej - 1, R0 = calc583(e, y0, movs);
    const cal = `<div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Periodo</th><th>Concepto</th><th>Plazo de presentación</th><th>Base imponible</th><th>Cuota íntegra</th><th>Pagos anteriores</th><th>Cuota diferencial</th></tr></thead><tbody>${R.pers.map((q) => { const t = (k) => r2(R.inst.reduce((s, x) => s + x.calc[q][k], 0)), P2 = M583_PER.find((x) => x[0] === q); return `<tr${q === p ? ' style="font-weight:bold"' : ''}><td class="c"><a class="lnk" data-m5per="${q}">${q}</a></td><td>${esc(P2[1])}</td><td>${esc(P2[2])}</td><td class="n">${cero(t('base'))}</td><td class="n">${cero(t('cuota'))}</td><td class="n">${cero(t('pagos'))}</td><td class="n"><b>${cero(t('dif'))}</b></td></tr>`; }).join('')}</tbody></table></div>`;
    return `<div class="card cens-aeat"><h3 style="margin-top:0">Modelo 583 · impuesto sobre el valor de la producción de energía eléctrica · ${ej}${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3><p class="muted">${esc(nota)}</p>${sinDatos}
      <div class="bar"><label class="it-l">Periodo <select data-m5="583|${ej}|per">${R.pers.map((q) => `<option value="${q}"${q === p ? ' selected' : ''}>${q} · ${esc(M583_PER.find((x) => x[0] === q)[1])}</option>`).join('')}</select></label>
      <label class="it-l"><input type="checkbox" data-m5="583|${ej}|grande"${R.grande ? ' checked' : ''}> Producción del año anterior superior a 500.000 € (cuatro pagos fraccionados; si no, un pago único en noviembre)</label></div>
      <p class="muted">NIF ${esc(e.nif || '—')} · plazo de este periodo: ${esc(PI[2])}</p>
      <label class="it-l">Cuenta de ventas de electricidad (para tomar las retribuciones del mayor por trimestres; opcional) ${inp(`583|${ej}|cta`, R.E.cta, 'p. ej. 7050.01', 12)}</label></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Retribuciones por la electricidad incorporada al sistema · ${ej}</h3>${tablaRet(R, ej)}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Liquidación · ${esc(p)} ${ej}</h3>${liq(R, p)}${tabla(fila(`<b>i) Cuota diferencial total${p === '0A' ? ' (a ingresar o, si es negativa, a devolver)' : ' · a ingresar'}</b>`, `<b>${nf(R.tot(p))}</b>`, '', 'cens-tot'))}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Calendario del ejercicio ${ej}</h3>${cal}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">0A ${y0} · anual ${y0}, se presenta en noviembre de ${ej}</h3>${tablaRet(R0, y0)}${liq(R0, '0A')}${tabla(fila(`<b>i) Cuota diferencial total del 0A ${y0}</b>`, `<b>${nf(R0.tot('0A'))}</b>`, 'Estos datos se guardan en el ejercicio ' + y0, 'cens-tot'))}</div>`;
  }
  function m592(e, ej, per) {
    const d = datos592(e), L = calc592(d, ej, per), cab = d.cab, perTxt = /^\d\d$/.test(per) ? MES[+per - 1] : per || 'Anual';
    const tablaM = (lst, fab, tipo) => `<div class="cens-wrap" style="max-height:360px;overflow:auto"><table class="dash-tab"><thead><tr><th>Nº asiento</th><th>Concepto</th><th>Clave producto</th>${fab ? '<th>Descripción</th>' : ''}<th>Fecha</th><th>Justificante</th><th>Kilogramos</th><th>Kg no reciclados</th><th>Régimen fiscal</th><th>${fab ? 'Destinatario' : 'Proveedor'}</th><th>NIF</th><th></th></tr></thead><tbody>${lst.map((r) => `<tr><td>${esc(r.asiento)}</td><td>${esc(r.concepto)}</td><td>${esc(r.clave)}</td>${fab ? `<td>${esc(r.desc)}</td>` : ''}<td class="c">${esc(r.fecha)}</td><td>${esc(r.justificante)}</td><td class="n">${fmt(r.kg)}</td><td class="n">${fmt(r.kgnr)}</td><td>${esc(r.regimen)}</td><td>${esc(r.nombre)}</td><td>${esc(r.nif)}</td><td><a class="lnk noprint" data-m592del="${tipo}|${esc([r.asiento, r.fecha, r.justificante, r.kg].join('|'))}">✕</a></td></tr>`).join('') || `<tr><td colspan="${fab ? 12 : 11}" class="c">Sin movimientos en el periodo</td></tr>`}${lst.length ? `<tr class="tot200"><td colspan="${fab ? 6 : 5}">Totales</td><td class="n">${fmt(lst.reduce((s, r) => s + (+r.kg || 0), 0))}</td><td class="n">${fmt(lst.reduce((s, r) => s + (+r.kgnr || 0), 0))}</td><td colspan="4"></td></tr>` : ''}</tbody></table></div>`;
    const c = (k, ph = '', w = 24) => inp(`592|cab|${k}`, cab[k], ph, w);
    const nrcK = `nrc_${ej}-${per}`;
    return `<div class="card cens-aeat"><h3 style="margin-top:0">Modelo 592 · impuesto especial sobre los envases de plástico no reutilizables · ${ej} · ${esc(perTxt)}${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3>
      <div class="drop noprint" id="dropM592"><b>Suelta aquí el Excel con el libro registro de existencias AIC y/o la contabilidad de fabricantes</b> (como las tablas D y E de la hoja Mod592) o <button class="btn p" id="m592Elegir">Elegir archivo</button><input id="m592File" type="file" accept=".xlsx,.xlsm" multiple hidden> · cargados: ${L.nAic} movimientos AIC y ${L.nFab} de fabricantes</div>
      <p class="muted">Liquidación como la hoja Mod592 del Excel: base = kg no reciclados de las adquisiciones intracomunitarias sujetas (concepto 1, régimen a) y de las entregas de fabricante sujetas (concepto 4, régimen a) del periodo × tipo impositivo; deducción = kg no reciclados de devoluciones, envíos fuera, inadecuación o destrucción (art. 80) × tipo impositivo. Plazo: hasta el día 20 del mes siguiente (calendario AEAT).</p>
      ${!d.fab.length && !d.aic.length ? '<div class="warn">Todavía no hay movimientos cargados: suelta el Excel de fabricantes o del libro AIC.</div>' : ''}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Declaración - liquidación</h3>
      <div class="bar"><label class="it-l">Oficina gestora ${c('oficina', 'D18200', 8)} ${c('ofnom', 'Granada', 12)}</label><label class="it-l">CIP ${c('cip', 'ES00018AP028G', 16)}</label></div>
      <div class="bar"><label class="it-l">Domicilio fiscal ${c('domfis', '', 28)}</label><label class="it-l">Localidad y provincia ${c('locfis', '', 24)}</label><label class="it-l">Establecimiento ${c('domest', '', 28)}</label></div>
      <div class="bar"><label class="it-l">Persona de contacto ${c('contacto', '', 18)}</label><label class="it-l">Teléfono ${c('tel', '', 10)}</label><label class="it-l">E-mail ${c('email', '', 22)}</label></div>
      <div class="bar"><label class="it-l">Tipo de obligado <select data-m5="592|cab|obligado">${['Adquirente intracomunitario', 'Fabricante', 'Fabricante y adquirente intracomunitario', 'Importador'].map((o) => `<option${(cab.obligado || 'Adquirente intracomunitario') === o ? ' selected' : ''}>${o}</option>`).join('')}</select></label>
        <label class="it-l">Tipo impositivo (€/kg) ${inp('592|cab|tipo', cab.tipo ?? '0,45', '0,45', 6)}</label><label class="it-l">NRC del pago ${c(nrcK, 'NRC', 22)}</label><label class="it-l">IBAN ${c('iban', 'ES00 0000 0000 00 0000000000', 30)}</label></div>
      <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Epígrafe</th><th>Cantidad (2)</th><th>Base imponible (3)</th><th>Tipo impositivo (4)</th><th>Cuota íntegra (5)</th><th>Deducción (6)</th><th>Compensación (7)</th><th>Cuota íntegra total (8)</th></tr></thead><tbody><tr><td>P0 Plásticos</td><td class="n">${fmt(L.kgAc)}</td><td class="n">${fmt(L.baseAc)}</td><td class="n">${fmt(L.tipo)}</td><td class="n">${fmt(L.cuotaAc)}</td><td class="n">${fmt(L.dedAc)}</td><td class="n">${inp(`592|comp|${ej}-${per}`, L.comp ? fmt(L.comp) : '', '0,00', 10)}</td><td class="n"><b>${fmt(L.res)}</b></td></tr></tbody></table></div>
      ${tabla(fila('<b>Cuota íntegra total a ingresar</b>', `<b>${fmt(L.res)}</b>`, L.res > 0.005 ? 'Ingreso con domiciliación del pago' : L.res < -0.005 ? 'A devolver / compensar' : 'Sin actividad o resultado cero', 'cens-tot'))}
      <p class="muted">Como el impreso de la AEAT: cantidad y base acumuladas hasta el fin del periodo; la deducción incluye lo ya liquidado en periodos anteriores (${fmt(r2(L.dedAc - L.ded))} €) y las deducciones del art. 80 del periodo (${fmt(L.ded)} €, ${fmt(L.dedKg)} kg).</p></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">E. Libro registro de existencias · adquirentes intracomunitarios (${L.aic.length} del periodo)</h3>${tablaM(L.aic, false, 'aic')}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">D. Contabilidad de fabricantes (${L.fab.length} del periodo)</h3>${tablaM(L.fab, true, 'fab')}</div>`;
  }
  function a22(e, ej) {
    const a = datosA22(e), Sx = a.src, R = calcA22(a), C = R.C, k3 = (v) => Number(v || 0).toLocaleString('es-ES', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    const L = a.filas.map((r, i) => ({ r, i })).filter((x) => !x.r.per || String(x.r.per).includes(String(ej))), s = (k) => r2(L.reduce((t, x) => t + (numIt(x.r[k]) || 0), 0));
    const fd = (iso0) => fdmy(new Date(`${iso0}T00:00:00Z`)), cf = (k, v, w) => `<input class="m5in" data-m5="a22|cfg|${k}" value="${esc(v ?? '')}" size="${w || 10}">`;
    const tq = Object.entries(R.trim).sort(), tv = R.ventas.reduce((t, v) => t + v.imp, 0), tk = R.ventas.reduce((t, v) => t + v.kg, 0);
    const sol = `<div class="card cens-aeat"><h3 style="margin-top:0">Modelo A22 · devoluciones del impuesto sobre envases de plástico no reutilizables · ${ej}${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3>
      <p class="muted">Solicitud de devolución del impuesto (envases enviados fuera del territorio, exportados, destruidos, etc.). Se presenta por trimestres en los que se haya producido el hecho que da derecho a la devolución. Relacionado con el modelo 592.</p>
      <div class="cens-wrap"><table class="dash-tab"><thead><tr>${A22_CAMPOS.map((c) => `<th>${c[1]}</th>`).join('')}<th></th></tr></thead><tbody>
      ${L.map(({ r, i }) => `<tr>${A22_CAMPOS.map(([k, , w]) => `<td><input class="m5in" data-m5="a22|fila|${i}|${k}" value="${esc(r[k] || '')}" size="${w}"${/^f/.test(k) ? ' placeholder="dd/mm/aaaa"' : ''}></td>`).join('')}<td><a class="lnk noprint" data-a22del="${i}">✕</a></td></tr>`).join('') || `<tr><td colspan="${A22_CAMPOS.length + 1}" class="c">Sin solicitudes en ${ej}</td></tr>`}
      ${L.length ? `<tr class="tot200"><td colspan="3">Total ${ej}</td><td class="n">${fmt(s('kg'))}</td><td class="n">${fmt(s('imp'))}</td><td></td><td></td><td class="n">${fmt(s('dev'))}</td><td>Pendiente: ${fmt(r2(s('imp') - s('dev')))}</td><td></td></tr>` : ''}</tbody></table></div>
      <p class="noprint"><button class="btn" id="a22Add">Añadir solicitud</button></p></div>`;
    const carga = `<div class="card cens-aeat"><h3 style="margin-top:0">A22 desde el Excel del ERP · plástico de compras nacionales vendido a clientes fuera de España</h3>
      <div class="drop noprint" id="dropA22"><b>Suelta aquí el Excel del ERP</b> (hojas «Compras 1L …» y «Ventas 1L …» de cada año) o <button class="btn p" id="a22Elegir">Elegir archivo</button><input id="a22File" type="file" accept=".xlsx,.xlsm" multiple hidden></div>
      <p class="muted">Cargado: ${Sx.compras.length} compras (lotes) y ${Sx.ventas.length} líneas de venta${Sx.archivos.length ? ` de ${esc(Sx.archivos.join(', '))}` : ''}. ${Sx.compras.length ? '<a class="lnk noprint" id="a22Quitar">Quitar lo cargado</a>' : ''}</p>
      ${Sx.compras.length ? `<p class="muted">Criterio: las facturas a clientes, por fecha, consumen los lotes de compra nacional en orden hasta completar cada lote y pasan al siguiente (un lote solo para ventas posteriores a su compra). Al A22 van las líneas de clientes fuera de España (UE y exportación). Kg de plástico = unidades × kg/ud del envase comprado; importe = kg × ${String(C.tipo).replace('.', ',')} €/kg.${R.sinLote ? ` Ventas sin lote asignado: ${R.sinLote.toLocaleString('es-ES')} unidades.` : ''}</p>
      <div class="bar noprint"><label class="it-l">Periodo de la solicitud: desde <input type="date" class="m5in" data-m5="a22|cfg|desde" value="${esc(C.desde)}"></label><label class="it-l">hasta <input type="date" class="m5in" data-m5="a22|cfg|hasta" value="${esc(C.hasta)}"></label>
        <button class="btn p" data-a22csv="adq">Descargar ADQUISICION .csv (${R.compras.length})</button><button class="btn p" data-a22csv="venta">Descargar VENTA .csv (${R.ventas.length})</button><button class="btn" id="a22Pasar">Pasar a solicitudes por trimestre</button></div>
      <h4 style="margin:10px 0 4px">Por trimestre de venta</h4><div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Trimestre</th><th>Líneas</th><th>Unidades</th><th>Kg plástico</th><th>A devolver</th></tr></thead><tbody>${tq.map(([t, o]) => `<tr><td>${t}</td><td class="n">${o.n}</td><td class="n">${k3(o.q)}</td><td class="n">${k3(o.kg)}</td><td class="n">${fmt(o.imp)}</td></tr>`).join('')}<tr class="tot200"><td>Total</td><td class="n">${R.ventas.length}</td><td class="n">${k3(R.ventas.reduce((t, v) => t + v.q, 0))}</td><td class="n">${k3(tk)}</td><td class="n">${fmt(tv)}</td></tr></tbody></table></div>
      <h4 style="margin:10px 0 4px">Resumen por lote</h4><div class="cens-wrap" style="max-height:420px;overflow:auto"><table class="dash-tab"><thead><tr><th>Lote</th><th>Factura compra</th><th>Fecha</th><th>Producto</th><th>Comprado</th><th>Asignado a ventas</th><th>De ello fuera de España</th><th>Resto</th><th>Fact. venta</th><th>Países</th><th>Primera</th><th>Última</th></tr></thead><tbody>${R.lots.map((l) => `<tr><td>${esc(l.lote)}</td><td>${esc(l.fa)}</td><td class="c">${fd(l.fecha)}</td><td>${esc(l.prod)}</td><td class="n">${k3(l.q)}</td><td class="n">${k3(l.asig)}</td><td class="n">${k3(l.asigF)}</td><td class="n">${k3(l.rest)}</td><td class="n">${l.n}</td><td>${esc([...l.paises].join(', '))}</td><td class="c">${l.ini ? fd(l.ini) : ''}</td><td class="c">${l.fin ? fd(l.fin) : ''}</td></tr>`).join('')}</tbody></table></div>
      <details class="noprint" style="margin-top:8px"><summary>Datos fijos de los ficheros (CAE, códigos, NIF proveedores, kg/ud)</summary><div class="bar"><label class="it-l">CAE / nº registro ${cf('cae', C.cae, 16)}</label><label class="it-l">Adquisición campos 3, 5 y 9 ${cf('a2', C.a2, 3)} ${cf('a4', C.a4, 3)} ${cf('a9', C.a9, 3)}</label><label class="it-l">Venta campos 2, 5 y 10 ${cf('v2', C.v2, 3)} ${cf('v5', C.v5, 3)} ${cf('v10', C.v10, 9)}</label><label class="it-l">Tipo €/kg ${cf('tipo', String(C.tipo).replace('.', ','), 5)}</label></div>
        <div class="bar"><label class="it-l">NIF de proveedores (nombre=NIF; …) ${cf('nifs', Object.entries(C.nifs).map(([x, y]) => `${x}=${y}`).join('; '), 50)}</label></div><div class="bar"><label class="it-l">Kg de plástico no reciclado por unidad (código=kg; …) ${cf('kg', Object.entries(C.kg).map(([x, y]) => `${x}=${y}`).join('; '), 50)}</label></div></details>` : ''}</div>`;
    return sol + carga;
  }
  return { m583, m592, a22 };
}
