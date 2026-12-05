// Conciliación SII frente a contabilidad (emitidas y recibidas), portada de ContaGestión: cruce por factura (+ NIF en recibidas), margen ±0,10 €,
// descuadre por código de impuesto, facturas que se anulan entre sí y diferencias de céntimos. Solo lee.
const r2 = (v) => Math.round((Number(v) + (v < 0 ? -1e-9 : 1e-9)) * 100) / 100 + 0;
export const MARGEN_SII = 0.10 + 1e-9;
const PREF = new Set(['AE', 'AT', 'BE', 'BG', 'CH', 'CN', 'CY', 'CZ', 'DE', 'DK', 'EE', 'EL', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MA', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK', 'TR', 'US', 'XI']);
const normFac = (f) => String(f || '').toUpperCase().replace(/\s+/g, '');
const normNif = (n) => { let x = String(n || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); while (x.length > 6 && PREF.has(x.slice(0, 2))) x = x.slice(2); return x.replace(/^0+(?=\d)/, ''); };
export const EXC_EMITIDAS = ['R.ISP.NR', 'R.ISP.RD', 'S.NC.ISP.A', 'R.UE.NR', 'R.UE.RD', 'R.UE.NR.SR', 'R.UE.RD.SR', 'R.RC.NR', 'R.RC.RD', 'R.RC.SR', 'R.UE.VA'];
export const EXC_RECIBIDAS = ['I.PR.GN', 'I.PR.PRA', 'I.PR.SR', 'I.ALQ', 'I.INT', 'I.DV', 'I.DV.E'];
const vigente = (s) => !/anulad/i.test(String(s && s.estado || ''));
export function rangoPeriodo(ej, periodo) {
  const p2 = (n) => String(n).padStart(2, '0'), ult = (m) => new Date(Date.UTC(ej, m, 0)).getUTCDate();
  let m1 = 1, m2 = 12;
  if (/^[1-4]T$/.test(periodo)) { m1 = (+periodo[0] - 1) * 3 + 1; m2 = m1 + 2; } else if (/^\d\d$/.test(periodo)) m1 = m2 = +periodo;
  return { desde: `${ej}-${p2(m1)}-01`, hasta: `${ej}-${p2(m2)}-${p2(ult(m2))}` };
}
// en las empresas trimestrales el SII de recibidas viene por trimestres: un mes se concilia con su trimestre entero
const periodoSii = (sii, ej, periodo) => (/^\d\d$/.test(periodo) && sii.some((s) => s.ej === ej && /^[1-4]T$/.test(s.per)) ? `${Math.ceil(+periodo / 3)}T` : periodo);
// líneas del libro: { doc, nif, nombre, base, cuota, cod, fecha }; registros del SII: { factura, nif, nombre, base, cuota, deducible, fecha, ej, per, estado }
export function conciliarSii(sentido, libro, sii, ej, pedido) {
  const periodo = sentido === 'R' ? periodoSii(sii, ej, pedido) : pedido, r = rangoPeriodo(ej, periodo), emit = sentido === 'E';
  const clave = (fac, nif) => (emit ? normFac(fac) : `${normFac(fac)}|${normNif(nif)}`);
  const ls = sii.filter((s) => vigente(s) && (emit ? s.fecha >= r.desde && s.fecha <= r.hasta : s.ej === ej && (!periodo || s.per === periodo)));
  const claveSii = new Set(ls.map((s) => clave(s.factura, s.nif)));
  // recibidas: una línea S.NAC.NS con la misma base que otra línea con IVA de la misma factura es un reflejo del libro y el SII la declara una vez
  const espejo = new Set();
  if (!emit) {
    const g = new Map(); libro.forEach((l) => { const k = `${normFac(l.doc)}|${normNif(l.nif)}`; (g.get(k) || g.set(k, []).get(k)).push(l); });
    g.forEach((xs) => { const con = xs.filter((l) => l.cod !== 'S.NAC.NS' && !/^(R\.)?I\./.test(String(l.cod || '')) && Math.abs(+l.cuota || 0) > 0.005); xs.filter((l) => l.cod === 'S.NAC.NS').forEach((n) => { if (con.some((c) => Math.abs((+c.base || 0) - (+n.base || 0)) < 0.01)) espejo.add(n); }); });
  }
  const lc = libro.filter((l) => !espejo.has(l) && l.fecha >= r.desde && l.fecha <= r.hasta && (emit ? !EXC_EMITIDAS.includes(l.cod) && !/^(R\.)?I\./.test(l.cod) && (l.cod !== 'R.NAC.NS' || claveSii.has(clave(l.doc, l.nif))) : !EXC_RECIBIDAS.includes(l.cod)));
  const cont = new Map();
  for (const l of lc) {
    const k = clave(l.doc, l.nif), o = cont.get(k) || { fac: l.doc, nif: l.nif, nom: l.nombre, base: 0, cuota: 0, cods: new Set() };
    o.base = r2(o.base + (l.cod === 'R.NAC.NS' && !l.nsl ? 0 : (+l.base || 0))); o.cuota = r2(o.cuota + (+l.cuota || 0)); o.cods.add(String(l.cod || '').trim().toUpperCase() || '(sin código)'); cont.set(k, o);
  }
  const sm = new Map();
  for (const x of ls) { const k = clave(x.factura, x.nif), o = sm.get(k) || { fac: x.factura, nif: x.nif, nom: x.nombre, base: 0, cuota: 0, deduc: 0 }; o.base = r2(o.base + x.base); o.cuota = r2(o.cuota + x.cuota); o.deduc = r2(o.deduc + (x.deducible || 0)); sm.set(k, o); }
  const idx = new Map(); libro.forEach((l) => { const k = clave(l.doc, l.nif); (idx.get(k) || idx.set(k, []).get(k)).push(l); });
  const fdmy = (d) => String(d || '').split('-').reverse().join('/'), excl = (l) => (emit ? EXC_EMITIDAS.includes(l.cod) || /^(R\.)?I\./.test(l.cod) : EXC_RECIBIDAS.includes(l.cod));
  const motivo = (k) => {
    const xs = idx.get(k); if (!xs || !xs.length) return `No está en el libro de ${emit ? 'emitidas' : 'recibidas'} cargado: revisa el nº de factura${emit ? '' : ' y el NIF'} o carga el libro completo`;
    const dentro = xs.filter((l) => l.fecha >= r.desde && l.fecha <= r.hasta), cods = [...new Set(xs.map((l) => l.cod || '(sin código)'))].join(' + ');
    if (!dentro.length) return `Está en el libro (${cods}) con fecha ${fdmy(xs[0].fecha)}, fuera del periodo: pásala al periodo del SII o concilia el periodo en que está contabilizada`;
    if (dentro.every(excl)) return `Está en el libro pero con código ${cods}, que no cuenta en esta conciliación: si debe ir al SII, corrige el código en el libro`;
    return `Está en el libro (${cods}) y no se empareja: revisa el nº de factura${emit ? '' : ' y el NIF'}`;
  };
  // mismo nº de factura escrito de otra forma («2.600.385» = «2600385»): entre las no emparejadas y con el mismo NIF, base y cuota
  const suelto = (f) => String(f || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+(?=.)/, '');
  const igual = (a, b) => suelto(a.fac) === suelto(b.fac) && normNif(a.nif) === normNif(b.nif) && Math.abs(r2(a.base - b.base)) <= MARGEN_SII && Math.abs(r2(a.cuota - b.cuota)) <= MARGEN_SII;
  const sinCont = [...sm.keys()].filter((k) => !cont.has(k));
  for (const [k, v] of [...cont.entries()].filter(([k]) => !sm.has(k))) { const i = sinCont.findIndex((q) => suelto(v.fac) && igual(v, sm.get(q))); if (i < 0) continue; cont.delete(k); cont.set(sinCont.splice(i, 1)[0], v); }
  const A = [...cont.entries()].filter(([k]) => !sm.has(k)).map(([, v]) => v);
  const B = [...sm.entries()].filter(([k]) => !cont.has(k)).map(([k, v]) => ({ ...v, motivo: motivo(k) }));
  const C = [...cont.entries()].filter(([k, v]) => sm.has(k) && (Math.abs(v.base - sm.get(k).base) > MARGEN_SII || Math.abs(v.cuota - sm.get(k).cuota) > MARGEN_SII)).map(([k, v]) => ({ fac: v.fac, nif: v.nif, nom: v.nom, bc: v.base, bs: sm.get(k).base, cc: v.cuota, cs: sm.get(k).cuota }));
  const tot = (m) => ({ n: m.size, base: r2([...m.values()].reduce((s, v) => s + v.base, 0)), cuota: r2([...m.values()].reduce((s, v) => s + v.cuota, 0)) });
  const tc = tot(cont), ts = tot(sm); ts.deduc = r2([...sm.values()].reduce((s, v) => s + v.deduc, 0));
  const facDesc = [], porCod = new Map();
  const add = (cod, c, s) => {
    if (Math.abs(r2(c.base - s.base)) > MARGEN_SII || Math.abs(r2(c.cuota - s.cuota)) > MARGEN_SII) facDesc.push({ cod, fac: c.fac || s.fac, nif: c.nif || s.nif, nom: c.nom || s.nom, bc: c.base, bs: s.base, db: r2(c.base - s.base), cc: c.cuota, cs: s.cuota, dc: r2(c.cuota - s.cuota), motivo: c.motivo || '', _c: c });
    const o = porCod.get(cod) || { cod, n: 0, bc: 0, bs: 0, cc: 0, cs: 0 };
    o.n++; o.bc = r2(o.bc + c.base); o.cc = r2(o.cc + c.cuota); o.bs = r2(o.bs + s.base); o.cs = r2(o.cs + s.cuota); porCod.set(cod, o);
  };
  cont.forEach((v, k) => add([...v.cods].sort().join(' + '), v, sm.get(k) || { base: 0, cuota: 0 }));
  sm.forEach((v, k) => { if (!cont.has(k)) add('Solo en el SII (no contabilizadas)', { base: 0, cuota: 0, fac: v.fac, nif: v.nif, nom: v.nom, motivo: motivo(k) }, v); });
  // facturas solo en contabilidad que se anulan entre sí (misma NIF y código; factura y abono): cuadran
  const G = new Map();
  facDesc.forEach((x) => { if (Math.abs(x.bs) < 0.01 && Math.abs(x.cs) < 0.01 && x._c && x._c.cods) { const g = `${String(x.nif || '').toUpperCase()}|${x.cod}`; (G.get(g) || G.set(g, []).get(g)).push(x); } });
  G.forEach((xs) => { if (xs.length < 2) return; if (Math.abs(r2(xs.reduce((s, x) => s + x.db, 0))) <= MARGEN_SII && Math.abs(r2(xs.reduce((s, x) => s + x.dc, 0))) <= MARGEN_SII) xs.forEach((x) => { x.anula = true; x._c._anul = true; }); });
  const cods = [...porCod.values()].map((o) => ({ ...o, db: r2(o.bc - o.bs), dc: r2(o.cc - o.cs) })).sort((a, b) => (Math.abs(b.db) + Math.abs(b.dc)) - (Math.abs(a.db) + Math.abs(a.dc)) || a.cod.localeCompare(b.cod));
  facDesc.sort((a, b) => a.cod.localeCompare(b.cod) || (Math.abs(b.db) + Math.abs(b.dc)) - (Math.abs(a.db) + Math.abs(a.dc)));
  const cero = (x) => Math.abs(x.base || 0) < 0.01 && Math.abs(x.cuota || 0) < 0.01;
  const cents = [...cont.entries()].filter(([k]) => sm.has(k)).map(([k, v]) => { const s = sm.get(k); return { fac: v.fac, nif: v.nif, nom: v.nom, bc: v.base, bs: s.base, db: r2(v.base - s.base), cc: v.cuota, cs: s.cuota, dc: r2(v.cuota - s.cuota) }; })
    .filter((x) => (Math.abs(x.db) > 0.004 || Math.abs(x.dc) > 0.004) && Math.abs(x.db) <= MARGEN_SII && Math.abs(x.dc) <= MARGEN_SII).sort((a, b) => (Math.abs(b.db) + Math.abs(b.dc)) - (Math.abs(a.db) + Math.abs(a.dc)));
  const cuad = Math.abs(r2(tc.base - ts.base)) <= MARGEN_SII && Math.abs(r2(tc.cuota - ts.cuota)) <= MARGEN_SII && !C.length;
  return { desde: r.desde, hasta: r.hasta, tc, ts, A, B, C, cents, cods, facDesc, anuladas: facDesc.filter((x) => x.anula).length, ceros: A.concat(B).filter(cero).length, comp: cuad ? A.filter((x) => !x._anul).concat(B).filter((x) => !cero(x)).length : 0, cuadra: cuad };
}

export function crearConcSii({ fmt, esc }) {
  const f = (v) => fmt(v || 0), ko = (d) => (Math.abs(d) > MARGEN_SII ? 'color:#a4161a;background:#fde7e7;font-weight:700' : 'color:#0a6;font-weight:700');
  const tabla = (cab, filas, tot) => `<div class="cens-wrap" style="max-height:60vh;overflow:auto"><table class="dash-tab"><thead><tr>${cab.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas || `<tr><td colspan="${cab.length}" class="c muted">Ninguna</td></tr>`}${tot || ''}</tbody></table></div>`;
  return function vista(s, D, emp, ej, periodo, { cod, todo }) {
    const e = s === 'E', x = D.tc, y = D.ts, d = (a, b) => r2(a - b), TOPE = todo ? 1e9 : 200, nif = e ? 'NIF' : 'NIF emisor';
    const mas = (n, cs) => (n > TOPE ? `<tr><td colspan="${cs}" class="c"><a class="lnk" data-csiitodo="1">Se ven ${TOPE} de ${n} · mostrar todas</a></td></tr>` : '');
    const fd = D.facDesc.filter((q) => !cod || q.cod === cod);
    const filasCod = D.cods.map((o) => `<tr data-csiicod="${esc(o.cod)}" style="cursor:pointer${cod === o.cod ? ';font-weight:bold' : ''}" title="Ver sus facturas que descuadran"><td>${esc(o.cod)}</td><td class="n">${o.n}</td><td class="n">${f(o.bc)}</td><td class="n">${f(o.bs)}</td><td class="n" style="${Math.abs(o.db) > 0.01 ? ko(o.db) : ''}">${f(o.db)}</td><td class="n">${f(o.cc)}</td><td class="n">${f(o.cs)}</td><td class="n" style="${Math.abs(o.dc) > 0.01 ? ko(o.dc) : ''}">${f(o.dc)}</td></tr>`).join('');
    const totCod = D.cods.length ? `<tr class="tot200"><td>Total</td><td class="n">${D.cods.reduce((t, o) => t + o.n, 0)}</td>${['bc', 'bs', 'db', 'cc', 'cs', 'dc'].map((k) => `<td class="n">${f(r2(D.cods.reduce((t, o) => t + o[k], 0)))}</td>`).join('')}</tr>` : '';
    const lista = (arr, cols) => tabla(cols.map((c) => c[0]), arr.slice(0, TOPE).map((q) => `<tr>${cols.map((c) => (c[2] ? `<td class="n">${f(q[c[1]])}</td>` : `<td>${esc(q[c[1]] || '')}</td>`)).join('')}</tr>`).join('') + mas(arr.length, cols.length),
      arr.length ? `<tr class="tot200"><td>Total</td>${cols.slice(1).map((c) => (c[2] ? `<td class="n">${f(r2(arr.reduce((t, q) => t + (+q[c[1]] || 0), 0)))}</td>` : '<td></td>')).join('')}</tr>` : '');
    const dif = [['Factura', 'fac'], ['Nombre', 'nom'], ['Base contab.', 'bc', 1], ['Base SII', 'bs', 1], ['Dif. base', 'db', 1], ['Cuota contab.', 'cc', 1], ['Cuota SII', 'cs', 1], ['Dif. cuota', 'dc', 1]];
    return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación SII frente a contabilidad · facturas ${e ? 'emitidas' : 'recibidas'} · ${D.desde.split('-').reverse().join('/')} – ${D.hasta.split('-').reverse().join('/')}${emp ? ' · ' + esc(emp) : ''}</h3>
      <p class="muted">${e ? 'Se cruza por número de factura. En la contabilidad no cuentan las autorepercutidas, el recargo de equivalencia ni las retenciones.' : 'Se cruza por número de factura + NIF del emisor. En la contabilidad no cuentan los códigos de retenciones (I.*).'} Margen para dar por cuadrado: ±0,10 €. El periodo es el elegido arriba. Solo lee: no cambia ningún dato.</p>
      <div class="cens-wrap"><table class="dash-tab"><thead><tr><th></th><th>Contabilizado (IVA ${e ? 'repercutido' : 'soportado'})</th><th>Declarado SII</th><th>Diferencia</th></tr></thead><tbody>
        <tr><td>Nº de facturas</td><td class="n">${x.n}</td><td class="n">${y.n}</td><td class="n" style="${x.n !== y.n ? ko(1) : ''}">${x.n - y.n}</td></tr>
        <tr><td>Base imponible</td><td class="n">${f(x.base)}</td><td class="n">${f(y.base)}</td><td class="n" style="${ko(d(x.base, y.base))}">${f(d(x.base, y.base))}</td></tr>
        <tr><td>Cuota ${e ? 'repercutida' : 'soportada'}</td><td class="n">${f(x.cuota)}</td><td class="n">${f(y.cuota)}</td><td class="n" style="${ko(d(x.cuota, y.cuota))}">${f(d(x.cuota, y.cuota))}</td></tr>
        ${e ? '' : `<tr><td>Cuota deducible declarada (solo SII)</td><td></td><td class="n">${f(y.deduc)}</td><td></td></tr>`}
        <tr class="tot200"><td>Situación</td><td colspan="3"><b class="${D.cuadra ? 'd-ok' : 'd-ko'}">${D.cuadra ? `✓ CUADRA${D.ceros ? ` (hay ${D.ceros} factura(s) a cero solo en un lado: no afectan a los importes)` : ''}${D.comp ? ` · ${D.comp} factura(s) sin emparejar cuyos importes se anulan entre sí` : ''}` : '✕ DESCUADRE · revisar el detalle'}</b></td></tr></tbody></table></div></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Descuadre por código de impuesto</h3>${tabla(['Código de impuesto (contabilidad)', 'Nº facturas', 'Base contab.', 'Base SII', 'Dif. base', 'Cuota contab.', 'Cuota SII', 'Dif. cuota'], filasCod, totCod)}
      <p class="muted">Pulsa un código para ver solo sus facturas. Cada factura se asigna al código (o combinación de códigos) con que está contabilizada; el SII no trae código, así que las declaradas que no están en la contabilidad salen aparte.</p></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Facturas que descuadran${cod ? ` · ${esc(cod)} <a class="lnk" data-csiicod="">(ver todas)</a>` : ''} · ${fd.filter((q) => !q.anula).length}${D.anuladas ? ` <span class="d-ok" style="font-weight:400">· ${D.anuladas} que se anulan entre sí (cuadran)</span>` : ''}</h3>
      ${tabla(['Código', 'Factura', nif, 'Nombre', 'Base contab.', 'Base SII', 'Dif. base', 'Cuota contab.', 'Cuota SII', 'Dif. cuota', 'Qué pasa / qué hacer'], fd.slice(0, TOPE).map((q) => `<tr><td>${esc(q.cod)}${q.anula ? ' ✓' : ''}</td><td>${esc(q.fac || '')}</td><td>${esc(q.nif || '')}</td><td>${esc(q.nom || '')}</td><td class="n">${f(q.bc)}</td><td class="n">${f(q.bs)}</td><td class="n" style="${q.anula ? 'color:#0a6' : Math.abs(q.db) > 0.01 ? ko(q.db) : ''}">${f(q.db)}</td><td class="n">${f(q.cc)}</td><td class="n">${f(q.cs)}</td><td class="n" style="${q.anula ? 'color:#0a6' : Math.abs(q.dc) > 0.01 ? ko(q.dc) : ''}">${f(q.dc)}</td><td>${esc(q.motivo || '')}</td></tr>`).join('') + mas(fd.length, 11))}</div>
    ${D.cents.length ? `<div class="card cens-aeat"><h3 style="margin-top:0">Diferencias de céntimos · ${D.cents.length}</h3><p class="muted">Cada factura está dentro del margen de ±0,10 €, pero juntas pueden sumar un descuadre en el total.</p>${lista(D.cents, [['Factura', 'fac'], [nif, 'nif'], ['Nombre', 'nom'], ['Base contab.', 'bc', 1], ['Base SII', 'bs', 1], ['Dif. base', 'db', 1], ['Cuota contab.', 'cc', 1], ['Cuota SII', 'cs', 1], ['Dif. cuota', 'dc', 1]])}</div>` : ''}
    <div class="card cens-aeat"><h3 style="margin-top:0">A. Contabilizadas que no están en el SII · ${D.A.length}</h3>${lista(D.A, [['Factura', 'fac'], [nif, 'nif'], ['Nombre', 'nom'], ['Base contab.', 'base', 1], ['Cuota contab.', 'cuota', 1]])}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">B. Declaradas en el SII que no están contabilizadas · ${D.B.length}</h3>${tabla(['Factura', nif, 'Nombre', 'Base SII', 'Cuota SII', 'Qué pasa / qué hacer'], D.B.slice(0, TOPE).map((q) => `<tr><td>${esc(q.fac || '')}</td><td>${esc(q.nif || '')}</td><td>${esc(q.nom || '')}</td><td class="n">${f(q.base)}</td><td class="n">${f(q.cuota)}</td><td>${esc(q.motivo || '')}</td></tr>`).join('') + mas(D.B.length, 6))}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">C. En ambos con importes distintos · ${D.C.length}</h3>${lista(D.C.map((q) => ({ ...q, db: r2(q.bc - q.bs), dc: r2(q.cc - q.cs) })), dif)}</div>`;
  };
}
