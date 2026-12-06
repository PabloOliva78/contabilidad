// Réplicas de los modelos de la AEAT (303, 349, 111, 115, 123) con todas sus casillas, como los PDF presentados.
import { MAP303, CLAVE349, calcular303, calcular349, calcular111, calcular115, calcular123 } from './modelos.js';
import { DESCRIPCION, paisDeNif } from './reglas.js';

export function crearFormas(X) {
  const { S, estado, extra, fmt, esc } = X;
  const man = () => extra().man || {};
  const txt = (k) => (extra().txt || {})[k] || '';
  const chkv = (k) => !!(extra().chk || {})[k];
  const emp = () => estado.empresas[S.empresa] || {};
  const r2 = (x) => Math.round(x * 100) / 100;
  const per = () => {
    let m;
    if ((m = /^(\d{4})-(\d{2})$/.exec(S.sel))) return { ej: m[1], p: m[2] };
    if ((m = /^(\d{4})-T(\d)$/.exec(S.sel))) return { ej: m[1], p: m[2] + 'T' };
    return { ej: S.sel, p: '0A' };
  };

  // ---- piezas ----
  const cs = (n, v, o = {}) => {
    if (o.man) return `<span class="cs"><i>${n}</i><input data-st="man" data-k="${n}" value="${man()[n] ? fmt(man()[n]) : ''}" inputmode="decimal"></span>`;
    const vacio = v === undefined || v === null || (v === 0 && !o.cero);
    const t = vacio ? '' : o.n ? v : fmt(v);
    return `<span class="cs ${o.k ? 'k' : ''} ${o.tot ? 'tot' : ''} ${S.cas === n ? 'sel' : ''}" ${o.k ? `data-cas="${n}"` : ''}><i>${n}</i><b>${t}</b></span>`;
  };
  const tipo = (n, v) => `<span class="cs"><i>${n}</i><b>${v === undefined || v === null ? '' : fmt(v)}</b></span>`;
  const inp = (st, k, val, w = '') => `<input class="tx ${w}" data-st="${st}" data-k="${k}" value="${esc(val)}">`;
  const fld = (label, html, cls = '') => `<div class="fld ${cls}"><small>${label}</small>${html}</div>`;
  const ck = (k, label) => `<label class="ck"><input type="checkbox" data-st="chk" data-k="${k}" ${chkv(k) ? 'checked' : ''}> ${label}</label>`;
  const sec = (titulo, cuerpo, cls = '') => `<div class="asec ${cls}"><span class="stab">${titulo}</span><div class="sb">${cuerpo}</div></div>`;
  const hd = (cls, titulo, sub, num) => `<div class="aeat ${cls}"><div class="ahd"><div class="crest">MINISTERIO<br>DE HACIENDA</div>
    <div class="ag"><b>Agencia Tributaria</b><small>Teléfono: 91 554 87 70<br>https://sede.agenciatributaria.gob.es</small></div>
    <div class="tt"><b>${titulo}</b><small>${sub}</small></div><div class="mn"><small>Modelo</small>${num}</div></div>
    <div class="nj">Número justificante: <i>(se asigna al presentar)</i></div>`;
  const fin = '</div>';
  const nifNombre = (conRep = false) => `<div class="arow">${fld('NIF', inp('emp', 'nif', emp().nif || '', 'w120'))}${fld('Apellidos y nombre o Razón social', inp('emp', 'nombre', emp().nombre || '', 'wf'), 'f1')}</div>`;
  const devengo = () => { const p = per(); return `<div class="arow">${fld('Ejercicio', `<b class="vv">${p.ej}</b>`)}${fld('Período', `<b class="vv">${p.p}</b>`)}</div>`; };
  const G = (cols, html) => `<div class="g2" style="grid-template-columns:${cols}">${html}</div>`;
  const L = (t, b = false) => `<div class="lb">${b ? `<b>${t}</b>` : t}</div>`;
  const E = '<div></div>';
  const H = (t) => `<div class="hh">${t}</div>`;

  // ---------------- 303 ----------------
  function f303(d) {
    const { c, pendientes } = calcular303(d.lineas);
    const m = man();
    const V = (n) => r2((c[n] || 0) + (m[n] || 0));
    const K = (n) => cs(n, V(n), { k: true });
    const M = (n) => cs(n, null, { man: true });
    const T = (n, v) => tipo(n, v);
    // total devengado 27 y deducible 45 incluyen manuales
    const dev = ['152', '167', '03', '155', '06', '09', '11', '13', '15', '158', '170', '18', '21', '24', '26'];
    const ded = ['29', '31', '33', '35', '37', '39', '41', '42', '43', '44'];
    const t27 = r2(dev.reduce((a, k) => a + V(k), 0)), t45 = r2(ded.reduce((a, k) => a + V(k), 0)), t46 = r2(t27 - t45);
    const p65 = m['65'] === undefined ? 100 : m['65'];
    const t64 = r2(t46 + V('58') + V('76')), t66 = r2(t64 * p65 / 100);
    const t87 = r2(V('110') - V('78'));
    const t77 = V('33') > 0 && m['77'] === undefined ? V('33') : V('77');
    const t69 = r2(t66 + t77 - V('78') + V('68') + V('108')), t71 = r2(t69 - V('70') + V('109') - V('112'));
    const col = '3fr 1.2fr 70px 1.2fr';
    const filaM = (lbl, b, t, q, tv) => L(lbl) + (b ? (m[b] !== undefined || !MAP_AUTO.has(b) ? (MAP_AUTO.has(b) ? K(b) : M(b)) : K(b)) : E) + (t ? T(t, tv) : E) + (q ? (MAP_AUTO.has(q) ? K(q) : M(q)) : E);
    const sel = S.cas ? (() => { const g = [...MAP303.devengado, ...MAP303.deducible, ...MAP303.info].find((x) => x.id === S.cas || (x.c && x.c.includes(S.cas))); return g ? d.lineas.filter((l) => g.cods.includes(l.cod)) : null; })() : null;
    const p = per();
    return `${hd('m303', 'Impuesto sobre el Valor Añadido', 'Autoliquidación', '303')}
    ${sec('Identificación (1)', nifNombre() + `<div class="arow">${ck('303_foral', '<b>Tributación exclusivamente foral</b>')}${devengo()}</div>
      <div class="chks">${[['303_dev', 'Sujeto pasivo inscrito en el Registro de devolución mensual (art. 30 RIVA)'], ['303_simp', 'Sujeto pasivo que tributa exclusivamente en régimen simplificado'], ['303_conj', 'Autoliquidación conjunta'],
        ['303_caja', 'Sujeto pasivo acogido al régimen especial del criterio de Caja (art. 163 undecies LIVA)'], ['303_destcaja', 'Sujeto pasivo destinatario de operaciones acogidas al régimen especial del criterio de caja'],
        ['303_prorrata', 'Opción por la aplicación de la prorrata especial (art. 103.Dos.1º LIVA)'], ['303_revprorrata', 'Revocación de la opción por la aplicación de la prorrata especial'],
        ['303_concurso', 'Sujeto pasivo declarado en concurso de acreedores en el presente período de liquidación'], ['303_sii', 'Sujeto pasivo acogido voluntariamente al SII'],
        ['303_390', 'Sujeto pasivo exonerado de la Declaración-resumen anual del IVA, modelo 390'], ['303_vol', 'Sujeto pasivo con volumen anual de operaciones distinto de cero (art. 121 LIVA)'],
        ['303_gas', 'Sujeto pasivo con derecho a deducir pago a cuenta de entregas de gasolinas, gasóleos y biocarburantes']].map(([k, t]) => ck(k, t)).join('')}</div>`)}
    ${sec('Liquidación (3) · Régimen general · IVA devengado', G(col, `${E}${H('Base imponible')}${H('Tipo %')}${H('Cuota')}
      ${L('')}${M('150')}${T('151', null)}${M('152')}
      ${L('')}${M('165')}${T('166', null)}${M('167')}
      ${L('Régimen general')}${K('01')}${T('02', 4)}${K('03')}
      ${L('')}${M('153')}${T('154', null)}${M('155')}
      ${L('')}${K('04')}${T('05', 10)}${K('06')}
      ${L('')}${K('07')}${T('08', 21)}${K('09')}
      ${L('Adquisiciones intracomunitarias de bienes y servicios')}${K('10')}${E}${K('11')}
      ${L('Otras operaciones con inversión del sujeto pasivo (excepto adq. intracom.)')}${K('12')}${E}${K('13')}
      ${L('Modificación bases y cuotas')}${M('14')}${E}${M('15')}
      ${L('')}${M('156')}${T('157', 1.75)}${M('158')}
      ${L('')}${K('168')}${T('169', 0.5)}${K('170')}
      ${L('Recargo equivalencia')}${M('16')}${T('17', null)}${M('18')}
      ${L('')}${K('19')}${T('20', 1.4)}${K('21')}
      ${L('')}${K('22')}${T('23', 5.2)}${K('24')}
      ${L('Modificaciones bases y cuotas del recargo de equivalencia')}${M('25')}${E}${M('26')}
      ${L('Total cuota devengada (152 + 167 + 03 + 155 + 06 + 09 + 11 + 13 + 15 + 158 + 170 + 18 + 21 + 24 + 26)', true)}${E}${E}${cs('27', t27, { tot: true, cero: true })}`))}
    ${sec('IVA deducible', G(col, `${E}${H('Base')}${E}${H('Cuota')}
      ${L('Por cuotas soportadas en operaciones interiores corrientes')}${K('28')}${E}${K('29')}
      ${L('Por cuotas soportadas en operaciones interiores con bienes de inversión')}${K('30')}${E}${K('31')}
      ${L('Por cuotas soportadas en las importaciones de bienes corrientes')}${K('32')}${E}${K('33')}
      ${L('Por cuotas soportadas en las importaciones de bienes de inversión')}${M('34')}${E}${M('35')}
      ${L('En adquisiciones intracomunitarias de bienes y servicios corrientes')}${K('36')}${E}${K('37')}
      ${L('En adquisiciones intracomunitarias de bienes de inversión')}${M('38')}${E}${M('39')}
      ${L('Rectificación de deducciones')}${M('40')}${E}${M('41')}
      ${L('Compensaciones Régimen Especial A.G. y P.')}${E}${E}${M('42')}
      ${L('Regularización bienes de inversión')}${E}${E}${M('43')}
      ${L('Regularización por aplicación del porcentaje definitivo de prorrata')}${E}${E}${M('44')}
      ${L('Total a deducir (29 + 31 + 33 + 35 + 37 + 39 + 41 + 42 + 43 + 44)', true)}${E}${E}${cs('45', t45, { tot: true, cero: true })}
      ${L('Resultado régimen general (27 − 45)', true)}${E}${E}${cs('46', t46, { tot: true, cero: true })}`))}
    ${sec('Información adicional', G('4fr 1.2fr 1.2fr', `
      ${L('Entregas intracomunitarias de bienes y servicios')}${K('59')}${E}
      ${L('Exportaciones y operaciones asimiladas')}${K('60')}${E}
      ${L('Operaciones no sujetas por reglas de localización (excepto las incluidas en la casilla 123)')}${M('120')}${E}
      ${L('Operaciones sujetas con inversión del sujeto pasivo')}${K('122')}${E}
      ${L('Operaciones no sujetas por reglas de localización acogidas a los regímenes especiales de ventanilla única')}${M('123')}${E}
      ${L('Operaciones sujetas y acogidas a los regímenes especiales de ventanilla única')}${M('124')}${E}
      ${L('Entregas a las que habiéndoles sido aplicado el régimen especial del criterio de caja hubieran resultado devengadas conforme a la regla general (art. 75 LIVA) · base y cuota')}${M('62')}${M('63')}
      ${L('Adquisiciones a las que sea de aplicación o afecte el régimen especial del criterio de caja · base y cuota soportada')}${M('74')}${M('75')}`))}
    ${sec('Resultado', G('4fr 1.4fr', `
      ${L('Regularización cuotas art. 80.Cinco.5ª LIVA')}${M('76')}
      ${L('Suma de resultados (46 + 58 + 76)')}${cs('64', t64, { tot: true, cero: true })}
      ${L('Atribuible a la Administración del Estado (%)')}<span class="cs"><i>65</i><input data-st="man" data-k="65" value="${fmt(p65)}"></span>
      ${L('Atribuible a la Administración del Estado')}${cs('66', t66, { tot: true, cero: true })}
      ${L('IVA a la importación liquidado por la Aduana pendiente de ingreso')}${cs('77', t77, { cero: true })}
      ${L('Cuotas a compensar pendientes de períodos anteriores')}${M('110')}
      ${L('Cuotas a compensar de períodos anteriores aplicadas en este período')}${M('78')}
      ${L('Cuotas a compensar de períodos previos pendientes para períodos posteriores (110 − 78)')}${cs('87', t87, { cero: true })}
      ${L('Regularización anual (solo Estado y Haciendas Forales)')}${M('68')}
      ${L('Otros ajustes en rectificativas por discrepancia de criterio administrativo')}${M('108')}
      ${L('Pago a cuenta de entregas de gasolinas, gasóleos y biocarburantes (suma casilla 36 de los modelos 319)')}${M('112')}
      ${L('Resultado de la autoliquidación (66 + 77 − 78 + 68 + 108)', true)}${cs('69', t69, { tot: true, cero: true })}
      ${L('Resultado a ingresar de la anterior autoliquidación o liquidación administrativa (*)')}${M('70')}
      ${L('Devoluciones acordadas por la Agencia Tributaria de anteriores autoliquidaciones')}${M('109')}
      ${L('Resultado (69 − 70 + 109 − 112)', true)}${cs('71', t71, { tot: true, cero: true })}`))}
    ${sec('Sin actividad (4)', ck('303_sinact', 'Sin actividad'))}
    ${sec('Rectificativa (5)', `${ck('303_rect', 'Autoliquidación rectificativa')} ${fld('Nº de justificante de la autoliquidación anterior', inp('txt', '303_njust', txt('303_njust'), 'w200'))}
      <div class="chks">${ck('303_rect1', 'Rectificaciones (excepto incluidas en el motivo siguiente)')}${ck('303_rect2', 'Discrepancia criterio administrativo')}</div>`)}
    ${sec('Compensación (6) · Ingreso (7) · Devolución (8)', G('3fr 1.4fr', `
      ${L('Si resulta [71] negativa, importe a compensar')}<span class="cs"><i>72 C</i><b>${t71 < 0 ? fmt(-t71) : ''}</b></span>
      ${L('Ingreso efectuado a favor del Tesoro Público · Importe')}<span class="cs"><i>I</i><b>${t71 > 0 ? fmt(t71) : ''}</b></span>
      ${L('IBAN del ingreso')}${inp('txt', '303_ibani', txt('303_ibani'), 'wf')}
      ${L('Solicito que el importe a devolver me sea abonado por transferencia')}<span class="cs"><i>73 D</i><input data-st="man" data-k="73" value="${m['73'] ? fmt(m['73']) : ''}"></span>
      ${L('Rectificación: importe a devolver como consecuencia de la rectificación')}${M('111')}
      ${L('IBAN de la devolución')}${inp('txt', '303_iband', txt('303_ibad'), 'wf')}`))}
    ${fin}
    ${pendientes.length ? `<div class="card noprint"><b>Fuera del modelo · sin casilla confirmada</b> (no suman en el 303 hasta asignarles casilla)<table class="t" style="margin-top:6px"><tr><th>Código</th><th>Descripción</th><th class="r">Líneas</th><th class="r">Base</th><th class="r">Cuota</th></tr>
      ${pendientes.map((q) => `<tr><td>${esc(q.cod)}</td><td>${esc(DESCRIPCION[q.cod] || '')}</td><td class="r">${q.n}</td><td class="r">${fmt(q.base)}</td><td class="r">${fmt(q.cuota)}</td></tr>`).join('')}</table></div>` : ''}
    ${sel ? `<div class="card noprint"><b>Casilla ${S.cas}</b> · ${sel.length} líneas · base ${fmt(sel.reduce((a, l) => a + l.base, 0))} · cuota ${fmt(sel.reduce((a, l) => a + l.cuota, 0))}
      <div class="scroll" style="max-height:34vh;margin-top:6px"><table class="t"><tr><th>Asiento</th><th>Documento</th><th>NIF</th><th>Nombre</th><th>Código</th><th class="r">Base</th><th class="r">Cuota</th></tr>
      ${sel.map((l) => `<tr><td>${esc(l.asiento)}</td><td>${esc(l.doc)}</td><td>${esc(l.nif)}</td><td>${esc(l.nombre)}</td><td>${esc(l.cod)}</td><td class="r">${fmt(l.base)}</td><td class="r">${fmt(l.cuota)}</td></tr>`).join('')}</table></div></div>`
      : '<div class="muted noprint">Pulsa una casilla verde para ver las facturas que la forman. Las casillas con borde editable se rellenan a mano.</div>'}`;
  }
  const MAP_AUTO = new Set(['01', '03', '04', '06', '07', '09', '10', '11', '12', '13', '19', '21', '22', '24', '168', '170', '28', '29', '30', '31', '32', '33', '36', '37', '59', '60', '122']);

  // ---------------- 349 ----------------
  function f349(d) {
    const r = calcular349(d.lineas, estado.terceros), p = per();
    const hojas = [];
    for (let i = 0; i < Math.max(1, Math.ceil(r.ops.length / 8)); i++) hojas.push(r.ops.slice(i * 8, i * 8 + 8));
    // Desglose a nivel de factura (para comprobar contra el libro): cada línea con clave 349, agrupada por operador, con subtotal y cuadre con la hoja resumen
    const facturas = (() => {
      const g = new Map();
      for (const l of d.lineas) {
        const k = CLAVE349(l.cod); if (!k) continue;
        const nif = String(l.nif || '').toUpperCase(), pais = (estado.terceros[nif] && estado.terceros[nif].pais) || paisDeNif(nif), id = (pais || '??') + '|' + nif + '|' + k;
        (g.get(id) || g.set(id, []).get(id)).push(l);
      }
      return g;
    })();
    const delOp = (o) => facturas.get((o.pais || '??') + '|' + o.nif + '|' + o.clave) || [];
    const fe = (s) => esc(String(s || '').split('-').reverse().join('/'));
    const desglose = r.ops.map((o) => {
      const ls = delOp(o), sub = r2(ls.reduce((a, l) => a + (+l.base || 0), 0));
      return `<tr class="cens-sec"><td colspan="9"><b>${esc(o.pais || '??')} ${esc(o.corto)}</b> · ${esc(o.nombre)} · clave ${esc(o.clave)}</td></tr>`
        + ls.map((l) => `<tr><td>${esc(o.pais || '??')}</td><td>${esc(l.nif)}</td><td>${esc(l.asiento || '')}</td><td>${esc(l.doc || '')}</td><td class="c">${fe(l.fechaFac)}</td><td class="c">${fe(l.fecha)}</td><td class="c">${esc(l.cod)}</td><td class="c">${o.clave}</td><td class="n">${fmt(l.base)}</td></tr>`).join('')
        + `<tr class="cens-tot"><td colspan="8">Total operador (${ls.length} factura${ls.length === 1 ? '' : 's'}) · hoja resumen: ${fmt(o.base)} ${Math.abs(sub - o.base) <= 0.005 ? '✓ cuadra' : '✕ diferencia ' + fmt(r2(sub - o.base))}</td><td class="n"><b>${fmt(sub)}</b></td></tr>`;
    }).join('');
    const totFact = r2(r.ops.reduce((a, o) => a + delOp(o).reduce((s, l) => s + (+l.base || 0), 0), 0));
    const tablaFact = `<div class="card cens-aeat noprint"><h3 style="margin-top:0">Desglose por factura · comprobación del 349</h3><p class="muted">Todas las líneas de los libros que forman cada operador de la declaración (${r.ops.length} operadores). El total debe coincidir con la casilla 02.</p>
      <div class="cens-wrap" style="max-height:60vh;overflow:auto"><table class="dash-tab"><thead><tr><th>País</th><th>NIF</th><th>Asiento</th><th>Documento</th><th>F. factura</th><th>F. contable</th><th>Código</th><th>Clave</th><th>Base imponible</th></tr></thead><tbody>${desglose || '<tr><td colspan="9" class="muted">Sin operaciones intracomunitarias en este periodo.</td></tr>'}
      <tr class="cens-tot"><td colspan="8"><b>TOTAL</b> · casilla 02: ${fmt(r.importe)} ${Math.abs(totFact - r.importe) <= 0.005 ? '✓ cuadra' : '✕ diferencia ' + fmt(r2(totFact - r.importe))}</td><td class="n"><b>${fmt(totFact)}</b></td></tr></tbody></table></div></div>`;
    const operador = (o, n) => `<div class="asec op"><span class="stab">Operador ${n}</span><div class="sb">
      <div class="arow">${fld('Código país', o ? (o.pais ? `<b class="vv">${o.pais}</b>` : `<input class="tx w40" style="border-color:#f2c400" data-nifpais="${esc(o.nif)}" placeholder="país">`) : '<b class="vv"></b>')}
      ${fld('NIF comunitario', `<b class="vv">${o ? esc(o.corto) : ''}</b>`)}${fld('Apellidos y nombre, denominación o razón social', `<b class="vv wide">${o ? esc(o.nombre) : ''}</b>`, 'f1')}
      ${fld('Clave', `<b class="vv">${o ? o.clave : ''}</b>`)}${fld('Base imponible', `<b class="vv r">${o ? fmt(o.base) : ''}</b>`)}</div>
      <div class="arow sust"><small>A cumplimentar exclusivamente en caso de clave de operación C. Datos del operador final sustituto:</small></div></div></div>`;
    return `<div class="m349wrap"><div class="m349izq">${hd('m349', 'Declaración recapitulativa de operaciones intracomunitarias', 'Art. 78 al 81 del Reglamento del IVA · Hoja resumen', '349')}
    ${sec('Declarante', nifNombre() + fld('NIF del representante legal', inp('txt', '349_rep', txt('349_rep'), 'w120')))}
    ${sec('Ejercicio', `<div class="arow">${fld('Ejercicio (con 4 cifras)', `<b class="vv">${p.ej}</b>`)}${fld('Período', `<b class="vv">${p.p}</b>`)}${ck('349_2m', 'Declaración mensual con operaciones de los dos primeros meses del trimestre')}</div>`)}
    ${sec('Persona y teléfono de contacto', `<div class="arow">${fld('Apellidos y nombre de la persona con quien relacionarse', inp('emp', 'contacto', emp().contacto || '', 'wf'), 'f1')}${fld('Teléfono de contacto', inp('emp', 'telefono', emp().telefono || '', 'w120'))}</div>`)}
    ${sec('Resumen de los datos incluidos en la declaración', G('4fr 1.4fr', `
      ${L('Número total de operadores intracomunitarios', true)}${cs('01', r.operadores, { n: true, cero: true })}
      ${L('Importe de las operaciones intracomunitarias', true)}${cs('02', r.importe, { cero: true })}
      ${L('Número total de operadores intracomunitarios con rectificaciones', true)}${cs('03', null)}
      ${L('Importe de las rectificaciones', true)}${cs('04', null)}`))}
    ${sec('Declaración complementaria o sustitutiva', `<div class="arow">${ck('349_comp', 'Declaración complementaria')}${ck('349_sust', 'Declaración sustitutiva')}${fld('Número identificativo de la declaración anterior', inp('txt', '349_ant', txt('349_ant'), 'w200'))}</div>`)}
    ${fin}
    ${hojas.map((h, i) => `<div class="aeat m349"><div class="ahd"><div class="ag"><b>Resumen operaciones con la Unión Europea</b><small>Relación de operaciones intracomunitarias · Hoja interior ${i + 1} de ${hojas.length}</small></div><div class="mn"><small>Modelo</small>349</div></div>
      <div class="arow" style="padding:6px 14px">${fld('NIF del declarante', `<b class="vv">${esc(emp().nif || '')}</b>`)}${fld('Ejercicio', `<b class="vv">${p.ej}</b>`)}${fld('Período', `<b class="vv">${p.p}</b>`)}</div>
      ${Array.from({ length: 8 }, (_, j) => operador(h[j], j + 1)).join('')}${fin}`).join('')}
    
    </div><div class="m349der">${tablaFact}</div></div>
    <div class="muted noprint">Claves: E entregas · A adquisiciones de bienes · S prestaciones de servicios · I adquisiciones de servicios. ${r.avisos.length ? `<b style="color:#a60">Hay ${r.avisos.length} operadores sin país deducible del NIF: escribe el código de país (2 letras) en el recuadro amarillo.</b>` : ''}</div>`;
  }

  const tablaPerc = (r, t) => `<div class="card noprint"><b>${t}</b><div class="scroll" style="max-height:30vh;margin-top:6px"><table class="t"><tr><th>NIF</th><th>Nombre</th><th class="r">Base</th><th class="r">Retención</th></tr>
    ${r.perceptores.map((q) => `<tr><td>${esc(q.nif)}</td><td>${esc(q.nombre)}</td><td class="r">${fmt(q.base)}</td><td class="r">${fmt(q.ret)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Sin datos</td></tr>'}</table></div></div>`;
  const pie = (num, cuota, ingresoCas) => `${sec('Negativa', ck(`${num}_neg`, 'Autoliquidación negativa'))}
    ${sec('Complementaria', `${ck(`${num}_comp`, 'Autoliquidación complementaria')} ${fld('Nº de justificante de la autoliquidación anterior', inp('txt', `${num}_njust`, txt(`${num}_njust`), 'w200'))}`)}
    ${sec('Ingreso', `<div class="arow">${fld('Importe del ingreso', `<span class="cs"><i>I</i><b>${cuota > 0 ? fmt(cuota) : ''}</b></span>`)}${fld('Forma de pago', inp('txt', `${num}_pago`, txt(`${num}_pago`) || 'Domiciliación', 'w120'))}${fld('Código IBAN', inp('txt', `${num}_iban`, txt(`${num}_iban`), 'wf'), 'f1')}</div>`)}`;

  // ---------------- 111 ----------------
  function f111(d) {
    const r = calcular111(d.lineas), m = man();
    const t3 = m['03'] || 0, tot = r2(t3 + r.ret + (m['06'] || 0) + (m['12'] || 0) + (m['15'] || 0) + (m['18'] || 0) + (m['21'] || 0) + (m['24'] || 0) + (m['27'] || 0));
    const M = (n) => cs(n, null, { man: true });
    const fila = (lbl, a, b, c3) => L(lbl) + a + b + c3;
    const gcol = '2.4fr 1fr 1.4fr 1.4fr';
    const cab = (x, y, z) => `${E}${H(x)}${H(y)}${H(z)}`;
    return `${hd('m111', 'Retenciones e ingresos a cuenta del IRPF', 'Rendimientos del trabajo y de actividades económicas, premios y determinadas ganancias patrimoniales e imputaciones de renta · Autoliquidación', '111')}
    ${sec('Declarante (1)', nifNombre())}${sec('Devengo (2)', devengo())}
    ${sec('Liquidación (3)', G(gcol, `
      ${L('<b>I. Rendimientos del trabajo</b> · del Excel de costes salariales', false)}${H('N.º de perceptores')}${H('Importe de las percepciones')}${H('Importe de las retenciones')}
      ${fila('Rendimientos dinerarios', M('01'), M('02'), M('03'))}
      ${L('')}${H('N.º de perceptores')}${H('Valor percepciones en especie')}${H('Importe de los ingresos a cuenta')}
      ${fila('Rendimientos en especie', M('04'), M('05'), M('06'))}
      ${L('<b>II. Rendimientos de actividades económicas</b>')}${H('N.º de perceptores')}${H('Importe de las percepciones')}${H('Importe de las retenciones')}
      ${fila('Rendimientos dinerarios · I.PR.GN, I.PR.PRA', cs('07', r.n, { n: true, cero: true }), cs('08', r.base, { cero: true }), cs('09', r.ret, { cero: true }))}
      ${L('')}${H('N.º de perceptores')}${H('Valor percepciones en especie')}${H('Importe de los ingresos a cuenta')}
      ${fila('Rendimientos en especie', M('10'), M('11'), M('12'))}
      ${L('<b>III. Premios por la participación en juegos, concursos, rifas o combinaciones aleatorias</b>')}${H('N.º de perceptores')}${H('Importe de las percepciones')}${H('Importe de las retenciones')}
      ${fila('Premios en metálico', M('13'), M('14'), M('15'))}
      ${fila('Premios en especie', M('16'), M('17'), M('18'))}
      ${L('<b>IV. Ganancias patrimoniales derivadas de los aprovechamientos forestales de los vecinos en montes públicos</b>')}${E}${E}${E}
      ${fila('Percepciones dinerarias', M('19'), M('20'), M('21'))}
      ${fila('Percepciones en especie', M('22'), M('23'), M('24'))}
      ${L('<b>V. Contraprestaciones por la cesión de derechos de imagen: ingresos a cuenta previstos en el artículo 92.8 de la Ley del Impuesto</b>')}${E}${E}${E}
      ${fila('Contraprestaciones dinerarias o en especie', M('25'), M('26'), M('27'))}
      ${L('<b>Total liquidación</b> · suma de retenciones e ingresos a cuenta (03 + 06 + 09 + 12 + 15 + 18 + 21 + 24 + 27)')}${E}${E}${cs('28', tot, { tot: true, cero: true })}
      ${L('A deducir (solo complementaria) · resultados a ingresar de anteriores autoliquidaciones')}${E}${E}${M('29')}
      ${L('<b>Resultado a ingresar (28 − 29)</b>')}${E}${E}${cs('30', r2(tot - (m['29'] || 0)), { tot: true, cero: true })}`))}
    ${pie('111', r2(tot - (m['29'] || 0)))}
    ${sec('Firma (7)', '<div class="muted">En ________________, a ____ de ______________ de ________ &nbsp; Firma:</div>')}${fin}
    ${tablaPerc(r, 'Perceptores de actividades económicas (I.PR.GN, I.PR.PRA)')}`;
  }

  // ---------------- 115 ----------------
  function f115(d) {
    const r = calcular115(d.lineas), m = man();
    const res = r2(r.ret - (m['4'] || 0));
    return `${hd('m115', 'Retenciones e ingresos a cuenta sobre rendimientos del arrendamiento o subarrendamiento de inmuebles urbanos', 'IRPF · Impuesto sobre Sociedades · IRNR (establecimientos permanentes) · Declaración-documento de ingreso', '115')}
    ${sec('Identificación (1)', nifNombre())}${sec('Devengo (2)', devengo())}
    ${sec('Liquidación (3) · Retenciones e ingresos a cuenta', G('4fr 1.4fr', `
      ${L('Nº de perceptores')}${cs('1', r.n, { n: true, cero: true })}
      ${L('Base de las retenciones e ingresos a cuenta')}${cs('2', r.base, { cero: true })}
      ${L('Retenciones e ingresos a cuenta · I.ALQ')}${cs('3', r.ret, { cero: true })}
      ${L('A deducir (exclusivamente en caso de declaración complementaria): resultado a ingresar de la anterior o anteriores declaraciones')}${cs('4', null, { man: true })}
      ${L('<b>Resultado a ingresar (3 − 4)</b>')}${cs('5', res, { tot: true, cero: true })}`))}
    ${sec('Complementaria (4)', `${ck('115_comp', 'Declaración complementaria')} ${fld('Nº de justificante de la declaración anterior', inp('txt', '115_njust', txt('115_njust'), 'w200'))}`)}
    ${sec('Ingreso (5)', `<div class="arow">${fld('Importe', `<span class="cs"><i>I</i><b>${res > 0 ? fmt(res) : ''}</b></span>`)}${fld('Forma de pago', inp('txt', '115_pago', txt('115_pago') || 'Domiciliación', 'w120'))}${fld('Código IBAN', inp('txt', '115_iban', txt('115_iban'), 'wf'), 'f1')}</div>`)}${fin}
    ${tablaPerc(r, 'Perceptores (arrendadores) · I.ALQ')}`;
  }

  // ---------------- 123 ----------------
  function f123(d) {
    const r = calcular123(d.lineas), m = man();
    const tot = r2(r.ret + (m['11'] || 0)), res = r2(tot - (m['13'] || 0));
    return `${hd('m123', 'Retenciones e ingresos a cuenta sobre determinados rendimientos del capital mobiliario y rentas', 'IRPF · Impuesto sobre Sociedades e IRNR (establecimientos permanentes) · Autoliquidación periódica', '123')}
    ${sec('Identificación (1)', nifNombre())}${sec('Devengo (2)', devengo())}
    ${sec('Liquidación (3)', G('3fr 1.3fr 1.3fr 1.3fr', `
      ${E}${H('Dividendos y otras rentas de participación en fondos propios de entidades')}${H('Resto de rentas')}${H('Totales')}
      ${L('Número de rentas')}${cs('01', r.n, { n: true, cero: true })}${cs('02', null, { man: true })}${cs('03', r.n, { n: true, cero: true })}
      ${L('Base de retenciones e ingresos a cuenta')}${cs('04', r.base, { cero: true })}${cs('05', null, { man: true })}${cs('06', r.base, { cero: true })}
      ${L('Retenciones e ingresos a cuenta')}${cs('07', r.ret, { cero: true })}${cs('08', null, { man: true })}${cs('09', r.ret, { cero: true })}
      ${L('Periodificación')}${H('Ingresos ejercicios anteriores')}${H('Regularización')}${E}
      ${L('')}${cs('10', null, { man: true })}${cs('11', null, { man: true })}${E}
      ${L('<b>Total liquidación:</b> suma de retenciones e ingresos a cuenta y regularización, en su caso ([09] + [11])')}${E}${E}${cs('12', tot, { tot: true, cero: true })}
      ${L('A deducir (exclusivamente en caso de autoliquidación complementaria): resultados a ingresar de anteriores autoliquidaciones')}${E}${E}${cs('13', null, { man: true })}
      ${L('<b>Resultado a ingresar ([12] − [13])</b>')}${E}${E}${cs('14', res, { tot: true, cero: true })}`))}
    ${sec('Ingreso (4)', `<div class="arow">${fld('Importe del ingreso (casilla 14)', `<span class="cs"><i>I</i><b>${res > 0 ? fmt(res) : ''}</b></span>`)}${fld('Forma de pago', inp('txt', '123_pago', txt('123_pago') || 'Domiciliación', 'w120'))}${fld('Código IBAN', inp('txt', '123_iban', txt('123_iban'), 'wf'), 'f1')}</div>`)}
    ${sec('Negativa (5)', ck('123_neg', 'Autoliquidación negativa'))}
    ${sec('Complementaria (6)', `${ck('123_comp', 'Autoliquidación complementaria')} ${fld('Nº de justificante de la autoliquidación anterior', inp('txt', '123_njust', txt('123_njust'), 'w200'))}`)}${fin}
    ${tablaPerc(r, 'Perceptores (I.DV, I.DV.E, I.INT)')}
    <div class="muted noprint">Nota: pendiente decidir si I.INT (intereses) va en "Resto de rentas" (02, 05, 08) en lugar de en dividendos.</div>`;
  }

  return { f303, f349, f111, f115, f123 };
}
