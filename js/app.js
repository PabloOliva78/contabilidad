import { leerXlsx } from './xlsx.js';
import { filasALineas, procesar, DESCRIPCION, fechaExcel } from './reglas.js';
import { estado, cargar, guardar, ponerLote, lineasDe, periodosDe, borrarTodo } from './store.js';
import { MAP303, calcular303, calcular349, calcular111, calcular115, calcular123, CLAVE349 } from './modelos.js';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => {
  if (n === null || n === undefined || n === '') return '';
  const neg = n < 0, [e, d] = Math.abs(n).toFixed(2).split('.');
  return (neg ? '-' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
};
const fmtN = (n) => (n === undefined || n === null ? '' : String(n).replace('.', ','));

const S = { vista: 'importar', empresa: '', sel: '', libro: 'R', filtro: '', cod: '', cas: '', msg: '' };

// ---------- periodos ----------
function opcionesPeriodo(emp) {
  const ms = periodosDe(emp), o = [];
  for (const m of ms) o.push([m, m]);
  const años = [...new Set(ms.map((m) => m.slice(0, 4)))];
  for (const a of años) {
    for (let t = 1; t <= 4; t++) if (ms.some((m) => m.startsWith(a) && Math.ceil(+m.slice(5) / 3) === t)) o.push([`${a}-T${t}`, `${a} · Trimestre ${t}`]);
    o.push([a, `${a} · Año completo`]);
  }
  return o;
}
function mesesDeSel(emp, sel) {
  const ms = periodosDe(emp);
  if (/^\d{4}-\d{2}$/.test(sel)) return [sel];
  const t = /^(\d{4})-T(\d)$/.exec(sel);
  if (t) return ms.filter((m) => m.startsWith(t[1]) && Math.ceil(+m.slice(5) / 3) === +t[2]);
  return ms.filter((m) => m.startsWith(sel));
}
const claveExtra = () => `${S.empresa}|${S.sel}`;
const extra = () => (estado.extras[claveExtra()] ||= {});

function datos() {
  const meses = mesesDeSel(S.empresa, S.sel);
  const crudas = lineasDe(S.empresa, meses);
  return { meses, ...procesar(crudas) };
}

// ---------- importación ----------
export async function importarBuffer(nombre, buf, empresaForzada) {
  const filas = await leerXlsx(buf);
  const origen = /soportad/i.test(nombre) ? 'S' : /repercut/i.test(nombre) ? 'R' : null;
  if (!origen) throw new Error(`"${nombre}": el nombre debe contener Soportado o Repercutido`);
  const lineas = filasALineas(filas, origen);
  if (!lineas.length) throw new Error(`"${nombre}": no se han encontrado líneas`);
  let periodo = (/(\d{4})-(\d{2})/.exec(nombre) || [])[0];
  if (!periodo) {
    const c = {};
    for (const l of lineas) c[l.fecha.slice(0, 7)] = (c[l.fecha.slice(0, 7)] || 0) + 1;
    periodo = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  }
  const emp = empresaForzada || (/D365_([A-Z0-9]+)_/i.exec(nombre) || [])[1] || 'EMPRESA';
  ponerLote(emp.toUpperCase(), origen, periodo, nombre, lineas);
  await guardar();
  return { emp: emp.toUpperCase(), origen, periodo, n: lineas.length };
}
async function importarArchivos(files) {
  const out = [];
  for (const f of files) {
    try {
      const r = await importarBuffer(f.name, await f.arrayBuffer(), $('#empImp')?.value.trim().toUpperCase() || null);
      out.push(`<div class="ok">${esc(f.name)}: ${r.n} líneas → empresa ${esc(r.emp)}, libro ${r.origen === 'S' ? 'soportado' : 'repercutido'}, ${r.periodo}</div>`);
      S.empresa = r.emp; S.sel = r.periodo;
    } catch (e) { out.push(`<div class="warn">${esc(e.message)}</div>`); }
  }
  S.msg = out.join('');
  render();
}

// ---------- vistas ----------
function vImportar() {
  const emps = Object.keys(estado.empresas);
  const lotes = Object.values(estado.lotes).sort((a, b) => (a.empresa + a.periodo + a.origen).localeCompare(b.empresa + b.periodo + b.origen));
  return `<h2>Importar libros de IVA</h2>
  <div class="card">Sube los Excel de D365 (<b>Soportado</b> y <b>Repercutido</b>). Se detecta el libro y el mes por el nombre del archivo, p. ej. <i>D365_HER_Soportado_2022-01.xlsx</i>.
  Los datos se guardan solo en este navegador. Volver a importar el mismo mes sustituye el anterior.</div>
  <div class="bar">Empresa (código): <input id="empImp" size="10" placeholder="auto del nombre" value="${esc(S.empresa)}"> <span class="muted">${emps.length ? 'Existentes: ' + esc(emps.join(', ')) : ''}</span></div>
  <div id="drop" class="drop">Arrastra aquí los .xlsx o <button class="btn p" id="elegir">Elegir archivos</button><input id="file" type="file" accept=".xlsx" multiple hidden></div>
  ${S.msg}
  <h3>Cargado</h3>
  ${lotes.length ? `<table class="t"><tr><th>Empresa</th><th>Mes</th><th>Libro (archivo)</th><th class="r">Líneas</th><th>Archivo</th></tr>${lotes.map((l) => `<tr><td>${esc(l.empresa)}</td><td>${l.periodo}</td><td>${l.origen === 'S' ? 'Soportado' : 'Repercutido'}</td><td class="r">${l.lineas.length}</td><td>${esc(l.archivo)}</td></tr>`).join('')}</table>` : '<div class="muted">Nada importado todavía.</div>'}
  ${lotes.length ? '<p><button class="btn" id="borrar">Borrar todos los datos de este navegador</button></p>' : ''}`;
}

const cuentaPorCod = (ls) => {
  const m = {};
  for (const l of ls) { const x = m[l.cod] ||= { n: 0, base: 0, cuota: 0 }; x.n++; x.base += l.base; x.cuota += l.cuota; }
  return m;
};

function vLibros(d) {
  const ls = d.lineas.filter((l) => l.libro === S.libro);
  const resumen = cuentaPorCod(ls);
  const q = S.filtro.toLowerCase();
  const vis = ls.filter((l) => (!S.cod || l.cod === S.cod) && (!q || [l.asiento, l.doc, l.nif, l.nombre, l.cod].join(' ').toLowerCase().includes(q)));
  const avisosSet = new Set(d.avisos.map((a) => a.l.reg + a.l.origen));
  const tb = vis.slice(0, 1500);
  return `<h2>Libro de IVA ${S.libro === 'R' ? 'repercutido (emitidas)' : 'soportado (recibidas)'}</h2>
  <div class="tabs"><a data-libro="R" class="${S.libro === 'R' ? 'on' : ''}">Repercutidos</a><a data-libro="S" class="${S.libro === 'S' ? 'on' : ''}">Soportados</a></div>
  <div class="sum">${Object.entries(resumen).sort().map(([c, x]) => `<span data-cod="${esc(c)}" class="${S.cod === c ? 'on' : ''}" title="${esc(DESCRIPCION[c] || '')}"><b>${esc(c)}</b> · ${x.n} · ${fmt(x.base)}</span>`).join('')}</div>
  <div class="bar"><input type="search" id="filtro" placeholder="Filtrar por documento, NIF, nombre…" value="${esc(S.filtro)}" size="34"> ${S.cod ? `<button class="btn" id="quitaCod">Quitar filtro ${esc(S.cod)}</button>` : ''}
   <span class="muted">${vis.length} líneas · base ${fmt(vis.reduce((a, l) => a + l.base, 0))} · cuota ${fmt(vis.reduce((a, l) => a + l.cuota, 0))}</span></div>
  <div class="scroll"><table class="t"><tr><th>Reg.</th><th>Asiento</th><th>Documento</th><th>Fecha</th><th>NIF</th><th>Nombre</th><th class="r">Base</th><th class="r">%</th><th class="r">Cuota</th><th>Código</th><th>Estado</th></tr>
  ${tb.map((l) => `<tr><td>${l.reg}</td><td>${esc(l.asiento)}</td><td>${esc(l.doc)}</td><td>${l.fecha}</td><td>${esc(l.nif)}</td><td>${esc(l.nombre)}</td><td class="r">${fmt(l.base)}</td><td class="r">${fmtN(l.pct)}</td><td class="r">${fmt(l.cuota)}</td><td>${esc(l.cod)}</td>
   <td>${avisosSet.has(l.reg + l.origen) ? '<span class="chip w">AVISO</span> ' : ''}${l.cambios.map((c) => `<span class="chip c" title="${esc(c)}">corregido</span>`).join(' ')}</td></tr>`).join('')}</table></div>
  ${vis.length > tb.length ? `<div class="muted">Mostrando ${tb.length} de ${vis.length}; usa el filtro.</div>` : ''}`;
}

function vAvisos(d) {
  const g = {};
  for (const a of d.avisos) (g[a.tipo] ||= []).push(a.l);
  const cor = d.lineas.filter((l) => l.cambios.length);
  const cc = {};
  for (const l of cor) for (const c of l.cambios) (cc[c.replace(/ \(.*/, '')] ||= []).push(l);
  return `<h2>Avisos</h2>
  ${!d.avisos.length ? '<div class="ok">Sin avisos: todos los códigos están en la lista de su libro.</div>' : ''}
  ${Object.entries(g).map(([t, ls]) => `<div class="warn"><b>${esc(t)}</b> · ${ls.length} líneas · base ${fmt(ls.reduce((a, l) => a + l.base, 0))}
   <div class="scroll" style="max-height:30vh;margin-top:6px"><table class="t"><tr><th>Asiento</th><th>Documento</th><th>NIF</th><th>Nombre</th><th>Código</th><th>Libro</th><th class="r">Base</th><th class="r">Cuota</th></tr>
   ${ls.map((l) => `<tr><td>${esc(l.asiento)}</td><td>${esc(l.doc)}</td><td>${esc(l.nif)}</td><td>${esc(l.nombre)}</td><td>${esc(l.cod)}</td><td>${l.libro === 'R' ? 'Repercutidos' : 'Soportados'}</td><td class="r">${fmt(l.base)}</td><td class="r">${fmt(l.cuota)}</td></tr>`).join('')}</table></div></div>`).join('')}
  <h3>Correcciones automáticas aplicadas</h3>
  ${!cor.length ? '<div class="muted">Ninguna.</div>' : Object.entries(cc).map(([c, ls]) => `<div class="card"><b>${esc(c)}</b> · ${ls.length} líneas · ${[...new Set(ls.map((l) => l.cod))].join(', ')}</div>`).join('')}`;
}

// ---------- formularios ----------
const cb = (num, val, o = {}) => {
  const vacio = val === undefined || val === null || (val === 0 && !o.cero);
  return `<div class="cb ${o.k ? 'k' : ''} ${o.tot ? 'tot' : ''} ${S.cas === num ? 'sel' : ''} ${o.pend ? 'pend' : ''}" ${o.k ? `data-cas="${num}"` : ''}><i>${num}</i><b>${vacio ? '' : o.tipo ? fmtN(val) : o.n ? val : fmt(val)}</b></div>`;
};
const cabecera = (cls, titulo, sub, modelo, d) => `<div class="form ${cls}"><div class="cab"><div><b>${titulo}</b><small>${sub}</small></div><div>${esc(S.empresa)} · ${esc(S.sel)}</div><div class="m">${modelo}</div></div>`;

function lineasCasilla(id) {
  const g = [...MAP303.devengado, ...MAP303.deducible, ...MAP303.info].find((x) => x.id === id || (x.c && x.c.includes(id)));
  return g ? g.cods : [];
}

function f303(d) {
  const { c, pendientes } = calcular303(d.lineas);
  const K = (n, o = {}) => cb(n, c[n], { k: true, ...o });
  const fila = (lbl, b, t, q, tip) => `<div class="l lbl">${lbl}</div>${b ? K(b) : '<div></div>'}${t ? (c[t] ? cb(t, c[t], { tipo: true }) : cb(t, tip, { tipo: true })) : '<div></div>'}${q ? K(q) : '<div></div>'}`;
  const sel = S.cas && lineasCasilla(S.cas).length ? d.lineas.filter((l) => lineasCasilla(S.cas).includes(l.cod)) : null;
  return `${cabecera('m303', 'IVA · Autoliquidación', 'Agencia Tributaria · formato modelo 303', '303')}
  <div class="sec"><h5>Liquidación (3) · IVA devengado · régimen general</h5><div class="g" style="grid-template-columns:2.4fr 1fr 70px 1fr">
   <div></div><div class="h">Base imponible</div><div class="h">Tipo %</div><div class="h">Cuota</div>
   ${fila('Régimen general 4 %', '01', '02', '03', 4)}
   ${fila('Régimen general 10 %', '04', '05', '06', 10)}
   ${fila('Régimen general 21 %', '07', '08', '09', 21)}
   ${fila('Adquisiciones intracomunitarias de bienes y servicios', '10', null, '11')}
   ${fila('Otras operaciones con inversión del sujeto pasivo', '12', null, '13')}
   ${fila('Modificación bases y cuotas', '14', null, '15')}
   ${fila('Recargo de equivalencia 0,5 %', '168', '169', '170', 0.5)}
   ${fila('Recargo de equivalencia 1,4 %', '19', '20', '21', 1.4)}
   ${fila('Recargo de equivalencia 5,2 %', '22', '23', '24', 5.2)}
   <div class="l lbl"><b>Total cuota devengada</b></div><div></div><div></div>${cb('27', c['27'], { tot: true, cero: true })}
  </div></div>
  <div class="sec"><h5>IVA deducible</h5><div class="g" style="grid-template-columns:2.4fr 1fr 70px 1fr">
   <div></div><div class="h">Base</div><div></div><div class="h">Cuota</div>
   ${fila('Cuotas soportadas en operaciones interiores corrientes', '28', null, '29')}
   ${fila('Operaciones interiores con bienes de inversión', '30', null, '31')}
   ${fila('Importaciones de bienes corrientes (DUA)', '32', null, '33')}
   ${fila('Importaciones de bienes de inversión', '34', null, '35')}
   ${fila('Adquisiciones intracomunitarias de bienes y servicios corrientes', '36', null, '37')}
   ${fila('Rectificación de deducciones', '40', null, '41')}
   <div class="l lbl"><b>Total a deducir</b></div><div></div><div></div>${cb('45', c['45'], { tot: true, cero: true })}
   <div class="l lbl"><b>Resultado régimen general (27 − 45)</b></div><div></div><div></div>${cb('46', c['46'], { tot: true, cero: true })}
  </div></div>
  <div class="sec"><h5>Información adicional</h5><div class="g" style="grid-template-columns:3fr 1fr">
   <div class="l lbl">Entregas intracomunitarias de bienes y servicios</div>${K('59')}
   <div class="l lbl">Exportaciones y operaciones asimiladas</div>${K('60')}
   <div class="l lbl">Operaciones sujetas con inversión del sujeto pasivo</div>${K('122')}
   <div class="l lbl">IVA a la importación liquidado por la Aduana pendiente de ingreso</div>${cb('77', c['77'])}
  </div></div>
  ${pendientes.length ? `<div class="sec"><h5>Sin casilla confirmada (no suman en el 303 hasta asignarles casilla)</h5><div class="g" style="grid-template-columns:1fr 60px 1fr 1fr">
   ${pendientes.map((p) => `<div class="l lbl"><b>${esc(p.cod)}</b> ${esc(DESCRIPCION[p.cod] || '')}</div><div class="muted">${p.n}</div><div class="cb pend"><i>base</i><b>${fmt(p.base)}</b></div><div class="cb pend"><i>cuota</i><b>${fmt(p.cuota)}</b></div>`).join('')}</div></div>` : ''}
  </div>
  ${sel ? `<div class="card"><b>Casilla ${S.cas}</b> · ${sel.length} líneas · base ${fmt(sel.reduce((a, l) => a + l.base, 0))} · cuota ${fmt(sel.reduce((a, l) => a + l.cuota, 0))}
   <div class="scroll" style="max-height:34vh;margin-top:6px"><table class="t"><tr><th>Asiento</th><th>Documento</th><th>NIF</th><th>Nombre</th><th>Código</th><th class="r">Base</th><th class="r">Cuota</th></tr>
   ${sel.map((l) => `<tr><td>${esc(l.asiento)}</td><td>${esc(l.doc)}</td><td>${esc(l.nif)}</td><td>${esc(l.nombre)}</td><td>${esc(l.cod)}</td><td class="r">${fmt(l.base)}</td><td class="r">${fmt(l.cuota)}</td></tr>`).join('')}</table></div></div>` : '<div class="muted noprint">Pulsa una casilla para ver las facturas que la forman.</div>'}`;
}

function f349(d) {
  const r = calcular349(d.lineas, estado.terceros);
  const filas = r.ops.map((o, i) => `<tr><td>${i + 1}</td><td>${o.pais ? esc(o.pais) : `<input data-nifpais="${esc(o.nif)}" size="3" placeholder="país" style="border-color:#f2c400">`}</td><td>${esc(o.corto)}</td><td>${esc(o.nombre)}</td><td>${o.clave}</td><td class="r">${fmt(o.base)}</td><td class="muted">${o.n} líneas</td></tr>`).join('');
  return `${cabecera('m349', 'Declaración recapitulativa de operaciones intracomunitarias', 'Hoja resumen · formato modelo 349', '349')}
  <div class="sec"><h5>Resumen de los datos incluidos en la declaración</h5><div class="g" style="grid-template-columns:3fr 1fr">
   <div class="l lbl"><b>Número total de operadores intracomunitarios</b></div>${cb('01', r.operadores, { n: true, cero: true })}
   <div class="l lbl"><b>Importe de las operaciones intracomunitarias</b></div>${cb('02', r.importe, { cero: true })}
   <div class="l lbl">Número total de operadores con rectificaciones</div>${cb('03', null)}
   <div class="l lbl">Importe de las rectificaciones</div>${cb('04', null)}</div></div>
  <div class="sec"><h5>Relación de operaciones intracomunitarias (hojas interiores)</h5>
   <table class="t"><tr><th>Operador</th><th>País</th><th>NIF comunitario</th><th>Razón social</th><th>Clave</th><th class="r">Base imponible</th><th></th></tr>${filas || '<tr><td colspan="7" class="muted">Sin operaciones intracomunitarias</td></tr>'}</table>
   <div class="muted" style="padding:4px 10px">Claves: E entregas · A adquisiciones de bienes · S prestaciones de servicios · I adquisiciones de servicios.</div></div></div>
  ${r.avisos.length ? `<div class="warn">Hay ${r.avisos.length} operadores sin país deducible del NIF (por ejemplo sin prefijo). Escribe el código de país (2 letras) en la tabla y se guardará para ese NIF.</div>` : ''}`;
}

function tablaPerceptores(r, etiqueta) {
  return `<div class="card noprint"><b>${etiqueta}</b><div class="scroll" style="max-height:30vh;margin-top:6px"><table class="t"><tr><th>NIF</th><th>Nombre</th><th class="r">Base</th><th class="r">Retención</th></tr>
  ${r.perceptores.map((p) => `<tr><td>${esc(p.nif)}</td><td>${esc(p.nombre)}</td><td class="r">${fmt(p.base)}</td><td class="r">${fmt(p.ret)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">Sin datos</td></tr>'}</table></div></div>`;
}

function f111(d) {
  const r = calcular111(d.lineas), t = extra().t111 || {};
  const t3 = +t.ret || 0, t2 = +t.base || 0, t1 = +t.n || 0;
  const tot = Math.round((t3 + r.ret) * 100) / 100;
  const inp = (num, k, v) => `<div class="cb"><i>${num}</i><input data-t111="${k}" value="${v ? fmt(+v) : ''}" inputmode="decimal"></div>`;
  return `${cabecera('m111', 'Retenciones e ingresos a cuenta del IRPF', 'Rendimientos del trabajo y de actividades económicas · formato modelo 111', '111')}
  <div class="sec"><h5>Liquidación (3)</h5><div class="g" style="grid-template-columns:2fr 1fr 1.4fr 1.4fr">
   <div class="l lbl"><b>I. Rendimientos del trabajo</b> (del Excel de costes salariales)</div><div class="h">N.º perceptores</div><div class="h">Importe percepciones</div><div class="h">Retenciones</div>
   <div class="l lbl">Rendimientos dinerarios</div>${inp('01', 'n', t.n)}${inp('02', 'base', t.base)}${inp('03', 'ret', t.ret)}
   <div class="l lbl"><b>II. Rendimientos de actividades económicas</b></div><div class="h">N.º perceptores</div><div class="h">Importe percepciones</div><div class="h">Retenciones</div>
   <div class="l lbl">Rendimientos dinerarios (<i>I.PR.GN, I.PR.PRA</i>)</div>${cb('07', r.n, { n: true, cero: true })}${cb('08', r.base, { cero: true })}${cb('09', r.ret, { cero: true })}
   <div class="l lbl"><b>Total liquidación</b> · suma de retenciones (03 + 09)</div><div></div><div></div>${cb('28', tot, { tot: true, cero: true })}
   <div class="l lbl"><b>Resultado a ingresar</b></div><div></div><div></div>${cb('30', tot, { tot: true, cero: true })}</div></div></div>
  ${tablaPerceptores(r, 'Perceptores de actividades económicas')}`;
}
function f115(d) {
  const r = calcular115(d.lineas);
  return `${cabecera('m115', 'Retenciones sobre arrendamiento de inmuebles urbanos', 'Declaración-documento de ingreso · formato modelo 115', '115')}
  <div class="sec"><h5>Liquidación (3) · Retenciones e ingresos a cuenta</h5><div class="g" style="grid-template-columns:3fr 1.2fr">
   <div class="l lbl">Nº de perceptores</div>${cb('1', r.n, { n: true, cero: true })}
   <div class="l lbl">Base de las retenciones e ingresos a cuenta</div>${cb('2', r.base, { cero: true })}
   <div class="l lbl">Retenciones e ingresos a cuenta (<i>I.ALQ</i>)</div>${cb('3', r.ret, { cero: true })}
   <div class="l lbl">A deducir (solo complementaria)</div>${cb('4', null)}
   <div class="l lbl"><b>Resultado a ingresar (3 − 4)</b></div>${cb('5', r.ret, { tot: true, cero: true })}</div></div></div>
  ${tablaPerceptores(r, 'Perceptores (arrendadores)')}`;
}
function f123(d) {
  const r = calcular123(d.lineas);
  return `${cabecera('m123', 'Retenciones sobre rendimientos del capital mobiliario', 'Autoliquidación periódica · formato modelo 123', '123')}
  <div class="sec"><h5>Liquidación (3)</h5><div class="g" style="grid-template-columns:2fr 1fr 1fr 1fr">
   <div></div><div class="h">Dividendos y otras rentas de fondos propios</div><div class="h">Resto de rentas</div><div class="h">Totales</div>
   <div class="l lbl">Número de rentas</div>${cb('01', r.n, { n: true, cero: true })}${cb('02', null)}${cb('03', r.n, { n: true, cero: true })}
   <div class="l lbl">Base de retenciones e ingresos a cuenta</div>${cb('04', r.base, { cero: true })}${cb('05', null)}${cb('06', r.base, { cero: true })}
   <div class="l lbl">Retenciones e ingresos a cuenta</div>${cb('07', r.ret, { cero: true })}${cb('08', null)}${cb('09', r.ret, { cero: true })}
   <div class="l lbl"><b>Resultado a ingresar</b></div><div></div><div></div>${cb('14', r.ret, { tot: true, cero: true })}</div></div></div>
  ${tablaPerceptores(r, 'Perceptores (I.DV, I.DV.E, I.INT)')}
  <div class="muted">Nota: el 123 declara dividendos (I.DV e I.DV.E) e intereses (I.INT). Pendiente decidir si I.INT va en "Resto de rentas".</div>`;
}

// ---------- armazón ----------
const NAV = [
  ['importar', 'Importar', 'Libros de IVA'], ['libros', 'Libros de IVA', 'Libros de IVA'], ['avisos', 'Avisos', 'Libros de IVA'],
  ['autoliq', 'Autoliquidaciones', 'Impuestos'],
];
const MODELOS = [
  ['303', 'Modelo 303', 'IVA · autoliquidación'], ['349', 'Modelo 349', 'Operaciones intracomunitarias'], ['111', 'Modelo 111', 'Retenciones IRPF trabajo y profesionales'],
  ['115', 'Modelo 115', 'Retenciones por alquileres'], ['123', 'Modelo 123', 'Retenciones capital mobiliario'],
];
const esModelo = (v) => MODELOS.some((m) => m[0] === v);

function vAutoliq(d) {
  const lin = d.lineas;
  const resumen = {
    303: ['Resultado (46)', calcular303(lin).c['46']], 349: ['Importe operaciones (02)', calcular349(lin, estado.terceros).importe],
    111: ['Retención profesionales (09)', calcular111(lin).ret], 115: ['Retenciones (3)', calcular115(lin).ret], 123: ['Retenciones (09)', calcular123(lin).ret],
  };
  return `<h2>Autoliquidaciones</h2>
  <div class="bar"><select id="selModelo"><option value="">Elegir autoliquidación…</option>${MODELOS.map(([id, t, s]) => `<option value="${id}">${t} · ${s}</option>`).join('')}</select>
   <span class="muted">Período: ${esc(S.sel)} · empresa ${esc(S.empresa)}</span></div>
  <div class="tiles">${MODELOS.map(([id, t, s]) => `<div class="tile" data-v="${id}"><div class="num">${id}</div><div><b>${t}</b><br><span class="muted">${s}</span><br><span class="muted">${resumen[id][0]}:</span> <b>${fmt(resumen[id][1])}</b></div></div>`).join('')}</div>`;
}

function render() {
  const emps = Object.keys(estado.empresas);
  if (!S.empresa || !estado.empresas[S.empresa]) S.empresa = emps[0] || '';
  const ops = S.empresa ? opcionesPeriodo(S.empresa) : [];
  if (S.empresa && !ops.some((o) => o[0] === S.sel)) S.sel = ops[0] ? ops[0][0] : '';
  const hayDatos = S.empresa && S.sel;
  const d = hayDatos ? datos() : null;
  let cuerpo;
  if (S.vista === 'importar' || !hayDatos) cuerpo = vImportar();
  else if (S.vista === 'libros') cuerpo = vLibros(d);
  else if (S.vista === 'avisos') cuerpo = vAvisos(d);
  else if (S.vista === 'autoliq') cuerpo = vAutoliq(d);
  else cuerpo = `<div class="bar noprint"><button class="btn" data-v="autoliq">← Autoliquidaciones</button>
    <select id="selModelo">${MODELOS.map(([id, t, s]) => `<option value="${id}" ${id === S.vista ? 'selected' : ''}>${t} · ${s}</option>`).join('')}</select>
    <button class="btn p" onclick="print()">Imprimir / PDF</button></div>` +
    ({ 303: f303, 349: f349, 111: f111, 115: f115, 123: f123 })[S.vista](d);
  let grupo = '';
  $('#app').innerHTML = `<div class="top"><b>Contabilidad</b>
   <select id="selEmp">${emps.map((e) => `<option ${e === S.empresa ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select>
   <select id="selPer">${ops.map(([v, t]) => `<option value="${v}" ${v === S.sel ? 'selected' : ''}>${t}</option>`).join('')}</select>
   <span class="sp"></span><span>${d ? d.lineas.length + ' líneas' : ''}</span></div>
  <div class="wrap"><div class="nav">${NAV.map(([id, t, g]) => {
    const h = g !== grupo ? `<h4>${g}</h4>` : ''; grupo = g;
    return h + `<a data-v="${id}" class="${S.vista === id || (id === 'autoliq' && esModelo(S.vista)) ? 'on' : ''}">${t}${id === 'avisos' && d && d.avisos.length ? `<span class="n">${d.avisos.length}</span>` : ''}</a>`;
  }).join('')}</div><div class="main">${cuerpo}</div></div>`;
  enlazar();
}

function enlazar() {
  const A = $('#app');
  A.querySelectorAll('[data-v]').forEach((e) => (e.onclick = () => { S.vista = e.dataset.v; S.cas = ''; render(); }));
  A.querySelectorAll('[data-libro]').forEach((e) => (e.onclick = () => { S.libro = e.dataset.libro; S.cod = ''; render(); }));
  A.querySelectorAll('[data-cod]').forEach((e) => (e.onclick = () => { S.cod = S.cod === e.dataset.cod ? '' : e.dataset.cod; render(); }));
  A.querySelectorAll('[data-cas]').forEach((e) => (e.onclick = () => { S.cas = S.cas === e.dataset.cas ? '' : e.dataset.cas; render(); }));
  const on = (id, ev, f) => { const e = $(id); if (e) e[ev] = f; };
  on('#selEmp', 'onchange', (e) => { S.empresa = e.target.value; S.sel = ''; render(); });
  on('#selPer', 'onchange', (e) => { S.sel = e.target.value; render(); });
  on('#selModelo', 'onchange', (e) => { if (e.target.value) { S.vista = e.target.value; S.cas = ''; render(); } });
  on('#quitaCod', 'onclick', () => { S.cod = ''; render(); });
  on('#filtro', 'oninput', (e) => { S.filtro = e.target.value; const p = e.target.selectionStart; render(); const n = $('#filtro'); n.focus(); n.setSelectionRange(p, p); });
  on('#elegir', 'onclick', () => $('#file').click());
  on('#file', 'onchange', (e) => importarArchivos([...e.target.files]));
  on('#borrar', 'onclick', async () => { if (confirm('¿Borrar todos los datos importados de este navegador?')) { await borrarTodo(); S.msg = ''; render(); } });
  const dr = $('#drop');
  if (dr) {
    dr.ondragover = (e) => { e.preventDefault(); dr.classList.add('over'); };
    dr.ondragleave = () => dr.classList.remove('over');
    dr.ondrop = (e) => { e.preventDefault(); importarArchivos([...e.dataTransfer.files]); };
  }
  A.querySelectorAll('[data-nifpais]').forEach((e) => (e.onchange = async () => {
    const p = e.value.trim().toUpperCase();
    if (p.length === 2) { estado.terceros[e.dataset.nifpais] = { pais: p }; await guardar(); render(); }
  }));
  A.querySelectorAll('[data-t111]').forEach((e) => (e.onchange = async () => {
    const v = parseFloat(e.value.replace(/\./g, '').replace(',', '.')) || 0;
    (extra().t111 ||= {})[e.dataset.t111] = v; await guardar(); render();
  }));
}

(async () => {
  await cargar();
  const emps = Object.keys(estado.empresas);
  if (emps.length) { S.vista = 'autoliq'; }
  render();
  window.__app = { S, estado, importarBuffer, render, datos, calcular303, calcular349 };
})();

