// Modelo 200 con el formato del impreso de la AEAT (páginas de liquidación): mismos apartados, conceptos y casillas que el PDF presentado.
// Lo calculado sale del balance de sumas y saldos; lo que se escribe a mano se guarda en la empresa y el ejercicio (is.p200c).
import { PLANTILLA_200 } from './plantilla200.js';
import { resultadoContable, temporarias, binPendientes, limiteBin, retDetalle, retPagos } from './impsoc.js';

const r2 = (x) => Math.round((Number(x) || 0) * 100 + (x < 0 ? -1e-9 : 1e-9)) / 100 + 0;
const pn = (s) => { const t = String(s ?? '').trim(); if (!t) return null; const v = parseFloat(t.replace(/\./g, '').replace(',', '.')); return Number.isNaN(v) ? null : v; };
const BONIF = ['00567', '00568', '00563', '00815', '00566', '00576', '00569', '00570', '01344', '01280', '00572', '00571', '00573', '00575', '00577', '00581'];
const DEDUC = ['00585', '00584', '00588', '01039', '02314', '02315', '00565', '00590', '00399', '00082', '01040', '01041'];
const RETEN = ['01785', '01787', '01789', '01791', '01793', '01795', '00597', '01798'];

// Calcula todas las casillas: devuelve { V: valores, def: sugeridos del balance, calc: casillas que se calculan (no se escriben) }
export function calcular200Impreso(cu, is, ctx = {}) {
  const O = is.p200c || {}, ov = (c) => (O[c] === undefined || O[c] === '' ? null : pn(O[c]));
  const rc = resultadoContable(cu), tipo = pn(is.tipo) ?? 25, t = temporarias(cu, tipo / 100), rd = retDetalle(cu), rp = retPagos(cu);
  const def = {}, V = {}, calc = {}, val = (c, d = 0) => { const o = ov(c); return o === null ? d : o; }, num = (c) => V[c] ?? 0;
  const dd = (c, d) => { def[c] = d; V[c] = val(c, d); };
  dd('00500', rc.resultado); dd('00301', rc.impuesto > 0 ? rc.impuesto : 0); dd('00302', rc.impuesto < 0 ? -rc.impuesto : 0); dd('00004', 0);
  const c501 = r2(V['00500'] + V['00301'] - V['00302'] + (val('00004', 0))); V['00501'] = c501; calc['00501'] = 1;
  // sumas de las correcciones del detalle (todas las filas entre el título del detalle y el total)
  let en = false, aum = 0, dis = 0; const detalle = [];
  for (const f of PLANTILLA_200) {
    if (f.h && /^Detalle de las correcciones/.test(f.h)) en = true;
    if (f.c && f.c.some(([c]) => c === '00417')) { en = false; continue; }
    if (en && f.c) for (const [c, col] of f.c) detalle.push([c, col]);
  }
  dd('00361', t.aumento); dd('00362', t.disminucion);
  for (const [c, col] of detalle) { if (V[c] === undefined) V[c] = val(c, 0); if (col === 0) aum += V[c]; else dis += V[c]; }
  V['00417'] = r2(aum); V['00418'] = r2(dis); calc['00417'] = calc['00418'] = 1;
  V['00550'] = r2(c501 + aum - dis); calc['00550'] = 1;
  const c1032 = val('01032', 0); V['01032'] = c1032;
  const previa = r2(V['00550'] - c1032), binIni = binPendientes(cu, tipo / 100), lim = limiteBin(previa, rc.cifra);
  dd('00547', Math.min(binIni, lim)); V['00552'] = r2(previa - V['00547']); calc['00552'] = 1;
  V['01330'] = r2(V['00552'] + val('01033', 0) - val('01034', 0)); calc['01330'] = 1;
  dd('00558', tipo); V['00562'] = r2(Math.max(0, V['01330']) * V['00558'] / 100); calc['00562'] = 1;
  V['00582'] = r2(Math.max(0, V['00562'] + val('01038', 0) - BONIF.reduce((a, c) => a + val(c, 0), 0))); calc['00582'] = 1;
  dd('00619', rc.cifra >= 20e6 ? r2(0.15 * Math.max(0, V['01330'])) : 0);
  V['00592'] = r2(Math.max(V['00619'], Math.max(0, V['00582'] - DEDUC.reduce((a, c) => a + val(c, 0), 0)))); calc['00592'] = 1;
  dd('01785', rd.cm); dd('01787', rd.alq); dd('01798', rd.otros);
  V['01766'] = r2(RETEN.reduce((a, c) => a + (V[c] ?? val(c, 0)), 0)); calc['01766'] = 1;
  V['00599'] = r2(V['00592'] - V['01766']); calc['00599'] = 1;
  const pg = ctx.pagos || {}; dd('00601', pg['1P'] ?? (ctx.sinPres ? rp.pagos : 0)); dd('00603', pg['2P'] ?? 0); dd('00605', pg['3P'] ?? 0);
  V['00611'] = r2(V['00599'] - V['00601'] - V['00603'] - V['00605']); calc['00611'] = 1;
  V['01586'] = r2(V['00611'] + val('00615', 0) + val('00633', 0) + val('00617', 0) - val('01234', 0) - val('01892', 0) - val('01319', 0)); calc['01586'] = 1;
  V['00621'] = r2(V['01586'] + val('01578', 0) - val('01584', 0)); calc['00621'] = 1;
  return { V, def, calc, rc, ov, binIni, lim };
}

export function crearF200({ fmt, esc }) {
  return function f200(e, ej, cu, is, pr, ctx = {}) {
    const R = calcular200Impreso(cu, is, ctx), { V, def, calc } = R, O = is.p200c || {}, presentado = pr ? pr.cas : null;
    const num = (c) => String(+c);
    const caja = (c) => {
      const p = presentado ? presentado[num(c)] : undefined, v = V[c], hay = p !== undefined;
      const dif = hay && v !== undefined && Math.abs((v || 0) - p) > 1, cls = hay ? (dif ? ' ko' : ' ok') : '';
      const tit = hay ? ` title="Presentado: ${esc(fmt(p))}"` : '';
      if (calc[c]) return `<span class="cs tot${cls}"${tit}><i>${c}</i><b>${v === 0 || v === undefined ? '' : fmt(v)}</b></span>`;
      const d = def[c];
      return `<span class="cs${cls}"${tit}><i>${c}</i><input data-is="p200c|${c}" value="${esc(O[c] ?? '')}" placeholder="${d === undefined || d === 0 ? '' : esc(c === '00558' ? String(d) : fmt(d))}" inputmode="decimal"></span>`;
    };
    const G = (html) => `<div class="g2" style="grid-template-columns:5fr 1.4fr 1.4fr">${html}</div>`, E = '<div></div>';
    const ck = (k, label) => `<label class="ck"><input type="checkbox" data-is="p200c|${k}" ${O[k] === '1' ? 'checked' : ''}> ${label}</label>`;
    const cuerpo = []; let sec = null;
    const cierra = () => { if (sec) cuerpo.push(`<div class="asec"><span class="stab">${esc(sec.t)}</span><div class="sb">${sec.html.join('')}</div></div>`); };
    for (const f of PLANTILLA_200) {
      if (f.t) { cierra(); sec = { t: f.t, html: [] }; continue; }
      if (f.h) {
        if (/^Aumentos/.test(f.h) && /Disminuciones/.test(f.h) && f.h.length < 40) sec.html.push(G(`${E}<div class="hh">Aumentos</div><div class="hh">Disminuciones</div>`));
        else sec.html.push(`<div class="hh" style="text-align:left;margin:6px 0 2px">${esc(f.h)}</div>`);
        continue;
      }
      const a = f.c.find(([, k]) => k === 0), b = f.c.find(([, k]) => k === 1);
      sec.html.push(G(`<div class="lb">${esc(f.l)}</div>${a ? caja(a[0]) : E}${b ? caja(b[0]) : E}`));
    }
    cierra();
    const hd = `<div class="aeat m200"><div class="ahd"><div class="crest">MINISTERIO<br>DE HACIENDA</div><div class="ag"><b>Agencia Tributaria</b><small>Teléfono: 91 554 87 70<br>https://sede.agenciatributaria.gob.es</small></div>
      <div class="tt"><b>Impuesto sobre Sociedades</b><small>Declaración · Liquidación (páginas 12 a 14 bis)</small></div><div class="mn"><small>Modelo</small>200</div></div>
      <div class="nj">Ejercicio ${ej} · ${esc(e.nombre || '')} · ${esc(e.nif || '')} <i>(se asigna número de justificante al presentar)</i></div>`;
    const tipoCampo = `<div class="arow"><div class="fld"><small>Tipo de gravamen (%) que usa el cálculo</small><input class="tx w120" data-is="tipo" value="${esc(is.tipo ?? '25')}"></div></div>`;
    return `${hd}${tipoCampo}${cuerpo.join('')}</div>`;
  };
}
