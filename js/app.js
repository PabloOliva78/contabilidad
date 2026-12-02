import { leerXlsx } from './xlsx.js';
import { filasALineas, procesar, DESCRIPCION, fechaExcel } from './reglas.js';
import { estado, cargar, guardar, ponerLote, lineasDe, periodosDe, borrarTodo } from './store.js';
import { calcular303, calcular349, calcular111, calcular115, calcular123 } from './modelos.js';
import { crearFormas } from './formas.js';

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

const F = crearFormas({ S, estado, extra, fmt, esc });
let ultimaVista = null;

// Animaciones: onda al pulsar y aviso breve al guardar
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2300);
}
document.addEventListener('pointerdown', (ev) => {
  const el = ev.target.closest('.btn, .tile, .nav a, .cs.k, .sum span, .tabs a');
  if (!el) return;
  const r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
  const s = document.createElement('span');
  s.className = 'ripple';
  s.style.cssText = `width:${d}px;height:${d}px;left:${ev.clientX - r.left - d / 2}px;top:${ev.clientY - r.top - d / 2}px`;
  el.appendChild(s);
  setTimeout(() => s.remove(), 600);
});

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
  const out = [], empForz = $('#empImp')?.value.trim().toUpperCase() || null;
  S.imp = 'cargando'; render();
  const t0 = Date.now();
  for (const f of files) {
    try {
      const r = await importarBuffer(f.name, await f.arrayBuffer(), empForz);
      out.push(`<div class="ok">${esc(f.name)}: ${r.n} líneas → empresa ${esc(r.emp)}, libro ${r.origen === 'S' ? 'soportado' : 'repercutido'}, ${r.periodo}</div>`);
      S.empresa = r.emp; S.sel = r.periodo;
    } catch (e) { out.push(`<div class="warn">${esc(e.message)}</div>`); }
  }
  S.msg = out.join('');
  await new Promise((ok) => setTimeout(ok, Math.max(0, 800 - (Date.now() - t0))));
  S.imp = 'listo'; render();
  toast('Importación terminada');
  setTimeout(() => { S.imp = null; if (S.vista === 'importar' || !S.sel) render(); }, 1800);
}

// ---------- vistas ----------
function vImportar() {
  const emps = Object.keys(estado.empresas);
  const lotes = Object.values(estado.lotes).sort((a, b) => (a.empresa + a.periodo + a.origen).localeCompare(b.empresa + b.periodo + b.origen));
  return `<h2>Importar libros de IVA</h2>
  <div class="card">Sube los Excel de D365 (<b>Soportado</b> y <b>Repercutido</b>). Se detecta el libro y el mes por el nombre del archivo, p. ej. <i>D365_HER_Soportado_2022-01.xlsx</i>.
  Los datos se guardan solo en este navegador. Volver a importar el mismo mes sustituye el anterior.</div>
  <div class="bar">Empresa (código): <input id="empImp" size="10" placeholder="auto del nombre" value="${esc(S.empresa)}"> <span class="muted">${emps.length ? 'Existentes: ' + esc(emps.join(', ')) : ''}</span></div>
  <div id="drop" class="drop">Arrastra aquí los .xlsx o <button class="btn p ${S.imp ? 'imp-' + S.imp : ''}" id="elegir">${S.imp === 'cargando' ? '<span class="sx"></span> Importando…' : S.imp === 'listo' ? '✓ Listo' : 'Elegir archivos'}</button><input id="file" type="file" accept=".xlsx" multiple hidden></div>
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
    ({ 303: F.f303, 349: F.f349, 111: F.f111, 115: F.f115, 123: F.f123 })[S.vista](d);
  let grupo = '';
  $('#app').innerHTML = `<div class="top"><b>Contabilidad</b>
   <select id="selEmp">${emps.map((e) => `<option ${e === S.empresa ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select>
   <select id="selPer">${ops.map(([v, t]) => `<option value="${v}" ${v === S.sel ? 'selected' : ''}>${t}</option>`).join('')}</select>
   <span class="sp"></span><span>${d ? d.lineas.length + ' líneas' : ''}</span></div>
  <div class="wrap"><div class="nav">${NAV.map(([id, t, g]) => {
    const h = g !== grupo ? `<h4>${g}</h4>` : ''; grupo = g;
    return h + `<a data-v="${id}" class="${S.vista === id || (id === 'autoliq' && esModelo(S.vista)) ? 'on' : ''}">${t}${id === 'avisos' && d && d.avisos.length ? `<span class="n">${d.avisos.length}</span>` : ''}</a>`;
  }).join('')}</div><div class="main ${S.vista !== ultimaVista ? 'anim' : ''}">${cuerpo}</div></div>`;
  ultimaVista = S.vista;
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
  A.querySelectorAll('[data-st]').forEach((e) => (e.onchange = async () => {
    const st = e.dataset.st, k = e.dataset.k;
    if (st === 'emp') {
      estado.empresas[S.empresa][k] = e.value.trim();
    } else {
      const x = extra(); (x[st] ||= {});
      x[st][k] = e.type === 'checkbox' ? e.checked : st === 'man'
        ? (e.value.trim() === '' ? undefined : parseFloat(e.value.replace(/\./g, '').replace(',', '.')) || 0) : e.value;
    }
    await guardar(); render(); toast('Guardado');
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


