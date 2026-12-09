import { leerXlsx } from './xlsx.js';
import { filasALineas, procesar, DESCRIPCION, fechaExcel, causaExencion, tratamiento, paisDeNif, CAUSAS_EXENCION } from './reglas.js';
import { CUENTAS_D365 } from './pgc.js';
import { estado, cargar, guardar, ponerLote, lineasDe, periodosDe, borrarTodo, guardarPdf, leerPdf, borrarPdf, estadoCarga, estadoLocal, pdfLocal, borrarDatosDelNavegador, hayDatosEnNavegador } from './store.js?v=2';
import * as AL from './almacen.js?v=2';
import { leerListadoFundae, cursosBonificados } from './fundae.js';
import { calcular303, calcular349, calcular111, calcular115, calcular123 } from './modelos.js';
import { EF_BAL, EF_ND, EF_PYG, PGC_GR, PGC_SUB, efCtx, nivelEF } from './estados-datos.js';
import { leerSYS as leerSYSis, calcular200, calcular202, resultadoContable, limiteBin, binPendientes, porcentaje403, saldo, cuadre200 } from './impsoc.js';
import { leer200, casLiquidacion200, revisar200 } from './pdf200.js';
import { crearF200 } from './f200.js';
import { crearM200, calcular200Cg } from './m200.js';
import { leerCalendarioAeat } from './calaeat.js';
import { certificadoProfesional, certificadoCapital } from './certret.js';
import { crearFormas } from './formas.js?v=4';
import { leerRecibo, TIPOS_LOCALES } from './tribloc.js?v=1';
import { crearRegistral as crearRegistralCG } from './registral-cg.js?v=2';
import { duaDeTexto, duaFecha, duaNum, duaTipo, DUA_CAMPOS, DUA_GLOBO, DUA_TRIB } from './dua.js?v=1';
import { ficheroAeat, fichero349, bytesLatin1 } from './ficherosaeat.js?v=1';
import { htmlResumenes, ejerciciosDe, crearIndice, casillasMes, ejPer } from './resumenes.js?v=6';
import { leerMayorPdf, paginasPdf, normCuenta } from './mayor.js';
import { calcularCuenta, agrupar, GRUPOS } from './calculo.js?v=4';
import { leerPdf as leerPdfLib } from './leerpdf.js';
import { leerXlsxHojas, zipLite } from './xlsx.js';
import { crearConcSii, conciliarSii } from './concsii.js';
import { crearM583592, calc583, calc592, poner as poner5, datos583, datos592, importar592, datosA22, importarA22, csvA22, pasarA22 } from './m583592.js';
import { INTRA_COLS, INTRA_CFG0, MES_L, calcIntra, lineaIntra, filasIntra, filasDeTexto, sinRepetir, conciliarMes, oblIntrastat, fdmy, fechaIt } from './intrastat.js';
import { leerSII, leerCsv, vigente, recalcular } from './sii.js?v=2';
import { calcularPre303, CASILLAS, PERIODOS, mesesDe as mesesDePre } from './pre303.js?v=1';
import { centrosPorDefecto, codigoCentro } from './centros.js';
import { lineasPagina, nifDe, clasificar, leerCenso, leerActividades, leerObligaciones, leerSituacion, leerSituacionCompleta, leerRepresentantes, leerParticipes } from './aeatcenso.js';
import { leerNominas, clave, tot, COLS_RESUMEN } from './nominas.js?v=2';

const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => {
  if (n === null || n === undefined || n === '') return '';
  const neg = n < 0, [e, d] = Math.abs(n).toFixed(2).split('.');
  return (neg ? '-' : '') + e.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
};
const fmtN = (n) => (n === undefined || n === null ? '' : String(n).replace('.', ','));

const VERSION = '2.86', VERSION_FECHA = '04/12/2026'; // subir con cada publicación (y el ?v= de index.html)
// IBAN: formato y dígitos de control (módulo 97)
const ibanValido = (s) => /^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(s) && (BigInt([...(s.slice(4) + s.slice(0, 4))].map((ch) => (/[A-Z]/.test(ch) ? ch.charCodeAt(0) - 55 : ch)).join('')) % 97n === 1n);
// Periodos que puede usar el resumen contable de una cuenta (primera columna)
const PERIODOS_RC = {
  '': 'Periodo: elegir…',
  'Meses': 'Enero · Febrero · Marzo · Abril · Mayo · Junio · Julio · Agosto · Septiembre · Octubre · Noviembre · Diciembre',
  'Trimestres': '1T (enero–marzo) · 2T (abril–junio) · 3T (julio–septiembre) · 4T (octubre–diciembre)',
  'Años': 'Ejercicio completo (0A)',
  'Periodos del 202': '1P (abril) · 2P (octubre) · 3P (diciembre)',
};
const CW =[50, 80, 130, 90, 90, 110, 50, 230, 110, 60, 100, 120, 190, 150, 140];
const nuevoF = () => ({ asiento: '', doc: '', fecha: '', nif: '', nombre: '', base: '', pct: '', cuota: '', cod: '' });
const S = { vista: 'importar', empresa: '', sel: '', libro: 'R', alTab: 'des', alMsg: '', ssTab: 'nom', empTab: 'gen', modelo: '111', f: nuevoF(), cw: {}, cod: '', cas: '', msg: '', imp: null, impPct: 0, impTxt: '' };

// ---------- fechas en español ----------
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const fechaES = (iso) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : (iso || ''); };
const mesES = (p) => { const m = /^(\d{4})-(\d{2})$/.exec(p || ''); return m ? `${MESES[+m[2] - 1]} ${m[1]}` : (p || ''); };
const periodoES = (p) => { const t = /^(\d{4})-T(\d)$/.exec(p || ''); return /^\d{4}-\d{2}$/.test(p) ? mesES(p) : t ? `${t[2]}.º trimestre ${t[1]}` : /^\d{4}$/.test(p) ? `Año ${p}` : (p || ''); };

// ---------- periodos ----------
function opcionesPeriodo(emp) {
  const ms = periodosDe(emp), o = [];
  for (const m of ms) o.push([m, mesES(m)]);
  const años = [...new Set(ms.map((m) => m.slice(0, 4)))];
  for (const a of años) {
    for (let t = 1; t <= 4; t++) if (ms.some((m) => m.startsWith(a) && Math.ceil(+m.slice(5) / 3) === t)) o.push([`${a}-T${t}`, periodoES(`${a}-T${t}`)]);
    o.push([a, `Año ${a} completo`]);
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
const M5 = crearM583592({ fmt, esc });
const f200 = crearF200({ fmt, esc });
const m200 = crearM200({ fmt, esc });
let ultimaVista = null;

// Animaciones: onda al pulsar y aviso breve al guardar
function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2300);
}
document.addEventListener('pointerdown', (ev) => {
  const el = ev.target.closest('.btn, .tile, .nav a, .cs.k, .sum span, .tb a');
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
  // Mes y ejercicio: por las fechas de las líneas (el mes que más se repite); el nombre solo si no hay fechas válidas
  const c = {};
  for (const l of lineas) if (/^\d{4}-\d{2}/.test(l.fecha || '')) c[l.fecha.slice(0, 7)] = (c[l.fecha.slice(0, 7)] || 0) + 1;
  const deFechas = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
  const deNombre = (/(\d{4})-(\d{2})/.exec(nombre) || [])[0];
  const periodo = deFechas ? deFechas[0] : deNombre;
  if (!periodo) throw new Error(`"${nombre}": no se ha podido identificar el mes (ni por las fechas ni por el nombre)`);
  const aviso = deNombre && deNombre !== periodo ? `El nombre dice ${mesES(deNombre)} pero las fechas dicen ${mesES(periodo)}; usado ${mesES(periodo)}.` : '';
  const otros = deFechas ? Object.keys(c).filter((k) => k !== periodo).length : 0;
  const emp = empresaForzada || (/D365_([A-Z0-9]+)_/i.exec(nombre) || [])[1] || 'EMPRESA';
  ponerLote(emp.toUpperCase(), origen, periodo, nombre, lineas);
  await guardar();
  return { emp: emp.toUpperCase(), origen, periodo, n: lineas.length, aviso, otros };
}
async function importarArchivos(files) {
  const out = [], empForz = $('#empImp')?.value.trim().toUpperCase() || null;
  S.imp = 'cargando'; S.impPct = 0; S.impTxt = `0 de ${files.length} archivos`; S.msg = ''; render();
  await new Promise((ok) => setTimeout(ok, 60));
  const t0 = Date.now();
  let lineasTotal = 0, hechos = 0;
  for (const f of files) {
    if (/\.json$/i.test(f.name)) { // libros ya preparados (ContaGestión): {lotes: [{empresa, origen, periodo, archivo, lineas}]}
      try {
        const o = JSON.parse(await f.text()), ls = o.lotes || [];
        for (const l of ls) ponerLote(l.empresa, l.origen, l.periodo, l.archivo, l.lineas);
        if (ls.length) { S.empresa = ls[0].empresa; S.sel = ls.at(-1).periodo; await guardar(); }
        out.push(`<div class="ok">${esc(f.name)}: ${ls.length} libros (${ls.reduce((s, l) => s + l.lineas.length, 0).toLocaleString('es-ES')} líneas) cargados en ${esc((ls[0] || {}).empresa || '')}</div>`);
      } catch (e) { out.push(`<div class="warn">${esc(f.name)}: ${esc(e.message)}</div>`); }
      hechos++; S.impPct = Math.round((100 * hechos) / files.length); continue;
    }
    try {
      const r = await importarBuffer(f.name, await f.arrayBuffer(), empForz);
      lineasTotal += r.n;
      copiaDoc({ empresa: r.emp, ej: r.periodo.slice(0, 4), tipo: 'LIBROS_IVA', nombre: f.name }, f);
      out.push(`<div class="ok">${esc(f.name)}: ${r.n} líneas → empresa ${esc(r.emp)}, libro ${r.origen === 'S' ? 'soportado' : 'repercutido'}, mes de ${MESES[+r.periodo.slice(5) - 1]} · ejercicio ${r.periodo.slice(0, 4)}${r.aviso ? ` <b>(${esc(r.aviso)})</b>` : ''}${r.otros ? ` · hay fechas de otros ${r.otros} mes(es)` : ''}</div>`);
      S.empresa = r.emp; S.sel = r.periodo;
    } catch (e) { out.push(`<div class="warn">${esc(e.message)}</div>`); }
    hechos++;
    S.impPct = Math.round((100 * hechos) / files.length);
    S.impTxt = `${hechos} de ${files.length} archivos · ${lineasTotal.toLocaleString('es-ES')} líneas`;
    const pb = $('#pb'), pt = $('#pt');
    if (pb) pb.style.width = S.impPct + '%';
    if (pt) pt.textContent = S.impTxt;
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
  <div class="card">Sube los Excel de D365 (<b>Soportado</b> y <b>Repercutido</b>). El libro se detecta por el nombre (Soportado / Repercutido) y el <b>mes y el ejercicio por las fechas de las líneas</b>; la empresa, por el nombre, p. ej. <i>D365_HER_Soportado_2022-01.xlsx</i>.
  Los datos se guardan solo en este navegador. Volver a importar el mismo mes sustituye el anterior.</div>
  <div class="bar">Empresa (código): <input id="empImp" size="10" placeholder="auto del nombre" value="${esc(S.empresa)}"> <span class="muted">${emps.length ? 'Existentes: ' + esc(emps.join(', ')) : ''}</span></div>
  <div id="drop" class="drop">Arrastra aquí los .xlsx o <button class="btn p ${S.imp ? 'imp-' + S.imp : ''}" id="elegir">${S.imp === 'cargando' ? '<span class="sx"></span> Importando…' : S.imp === 'listo' ? '✓ Listo' : 'Elegir archivos'}</button><input id="file" type="file" accept=".xlsx,.json" multiple hidden></div>
  ${S.imp ? `<div class="pbar"><i id="pb" style="width:${S.impPct}%"></i></div><div class="muted" id="pt">${esc(S.impTxt)}</div>` : ''}
  ${S.msg}
  <h3>Cargado</h3>
  ${lotes.length ? `<table class="t"><tr><th>Empresa</th><th>Ejercicio</th><th>Mes</th><th>Libro (archivo)</th><th class="r">Líneas</th><th>Archivo</th></tr>${lotes.map((l) => `<tr><td>${esc(l.empresa)}</td><td>${l.periodo.slice(0, 4)}</td><td>${MESES[+l.periodo.slice(5) - 1]}</td><td>${l.origen === 'S' ? 'Soportado' : 'Repercutido'}</td><td class="r">${l.lineas.length}</td><td>${esc(l.archivo)}</td></tr>`).join('')}</table>` : '<div class="muted">Nada importado todavía.</div>'}
  ${lotes.length ? '<p><button class="btn" id="borrar">Borrar todos los datos de este navegador</button></p>' : ''}`;
}

const cuentaPorCod = (ls) => {
  const m = {};
  for (const l of ls) { const x = m[l.cod] ||= { n: 0, base: 0, cuota: 0 }; x.n++; x.base += l.base; x.cuota += l.cuota; }
  return m;
};

// celda editable de una línea del libro (se guarda al salir de la celda)
const ced = (l, campo, txt, cls = '') => `<td class="${cls}${l.ed && l.ed[campo] ? ' edit' : ''}" contenteditable="true" spellcheck="false" data-c="${campo}">${txt}</td>`;
function vLibros(d) {
  const ls = d.lineas.filter((l) => l.libro === S.libro);
  const resumen = cuentaPorCod(ls);
  const F_ = S.f, norm = (s) => String(s).toLowerCase();
  const paisDe = (l) => l.pais || paisDeNif(l.nif) || 'ES', exenDe = (l) => (l.exen !== undefined ? l.exen : causaExencion(l.cod));
  const txt = { asiento: (l) => l.asiento, doc: (l) => l.doc, fecha: (l) => fechaES(l.fecha), fechaFac: (l) => fechaES(l.fechaFac), nif: (l) => l.nif, pais: paisDe, nombre: (l) => l.nombre, cod: (l) => l.cod, trat: (l) => tratamiento(l.libro, l.cod), exen: exenDe };
  const num = { base: (l) => l.base, pct: (l) => l.pct, cuota: (l) => l.cuota };
  // ¿la línea cumple el filtro de esa columna?
  const cumple = (l, k) => {
    const v = norm(F_[k]).trim();
    if (!v) return true;
    if (txt[k]) return norm(txt[k](l) ?? '').includes(v);
    const x = num[k](l), vv = v.replace(',', '.');
    return String(x).includes(vv) || norm(fmt(x)).includes(v) || String(Math.abs(x)).includes(vv);
  };
  const claves = Object.keys(F_);
  const vis = ls.filter((l) => claves.every((k) => cumple(l, k)));
  // sugerencias de cada filtro: solo los valores que quedan al aplicar los OTROS filtros (si buscas R.UE, en Nombre solo salen los nombres de R.UE…)
  const valorDe = (l, k) => (txt[k] ? String(txt[k](l) ?? '') : k === 'pct' ? fmtN(num[k](l)) : fmt(num[k](l)));
  const sugerencias = (k) => {
    const set = new Set();
    for (const l of ls) { if (claves.every((k2) => k2 === k || cumple(l, k2))) { const v = valorDe(l, k); if (v) set.add(v); if (set.size > 600) break; } }
    return [...set].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  };
  const datalists = claves.map((k) => `<datalist id="dl_${k}">${sugerencias(k).map((v) => `<option value="${esc(v)}"></option>`).join('')}</datalist>`).join('');  const avisosSet = new Set(d.avisos.map((a) => a.l.reg + a.l.origen));
  const tb = vis.slice(0, 1500);
  const fi = (k, ph, r) => `<th class="fl${r ? ' r' : ''}"><input type="search" data-f="${k}" list="dl_${k}" placeholder="${ph}" value="${esc(F_[k])}"></th>`;
  const hay = Object.values(F_).some((v) => v);
  const fb = (k, ph, r) => `<input type="search" data-f="${k}" list="dl_${k}" placeholder="${ph}" value="${esc(F_[k])}" class="ff${r ? ' r' : ''}">`;
  return `${datalists}<div class="libro-per noprint"><b>${S.libro === 'R' ? 'Repercutidos' : 'Soportados'}</b> · ${esc(periodoES(S.sel))}</div><div class="filtros noprint">${fb('asiento', 'Asiento')}${fb('doc', 'Documento')}${fb('fecha', 'Fecha')}${fb('fechaFac', 'F. factura')}${fb('nif', 'NIF')}${fb('pais', 'País')}${fb('nombre', 'Nombre')}${fb('base', 'Base', 1)}${fb('pct', '%', 1)}${fb('cuota', 'Cuota', 1)}${fb('cod', 'Código')}${fb('trat', 'Tratamiento')}${fb('exen', 'E1…E6')}</div>
  <div class="bar">${hay ? '<button class="btn" id="quitaFiltros">Quitar filtros</button>' : ''}
   <span class="muted">${vis.length} líneas · base ${fmt(vis.reduce((a, l) => a + l.base, 0))} · cuota ${fmt(vis.reduce((a, l) => a + l.cuota, 0))}</span></div>
  <div class="scroll"><table class="t rsz libro"><colgroup>${CW.map((w, i) => `<col style="width:${S.cw[i] || w}px">`).join('')}</colgroup>
  <tr>${['Reg.', 'Asiento', 'Documento', 'Fecha', 'F. factura', 'NIF', 'País', 'Nombre', 'Base', '%', 'Cuota', 'Código', 'Tratamiento', 'Exención', 'Estado'].map((t, i) => `<th class="${[8, 9, 10].includes(i) ? 'r' : ''}"${i === 13 ? ` title="${esc(Object.entries(CAUSAS_EXENCION).map(([k, v]) => k + ' ' + v).join(' · '))}"` : ''}>${t}<span class="rz" data-rz="${i}"></span></th>`).join('')}</tr>
  ${tb.map((l) => `<tr data-k="${esc(l._k || '')}" data-reg="${esc(l.reg)}"><td>${l.reg}</td>${ced(l, 'asiento', esc(l.asiento))}${ced(l, 'doc', esc(l.doc))}${ced(l, 'fecha', fechaES(l.fecha))}${ced(l, 'fechaFac', fechaES(l.fechaFac))}${ced(l, 'nif', esc(l.nif))}${ced(l, 'pais', esc(paisDe(l)))}${ced(l, 'nombre', esc(l.nombre))}${ced(l, 'base', fmt(l.base), 'r')}${ced(l, 'pct', fmtN(l.pct), 'r')}${ced(l, 'cuota', fmt(l.cuota), 'r')}${ced(l, 'cod', esc(l.cod))}<td class="muted">${esc(tratamiento(l.libro, l.cod))}</td><td class="${l.ed && l.ed.exen ? 'edit' : ''}"><select class="exsel" data-exen title="${esc(CAUSAS_EXENCION[exenDe(l)] || '')}"><option value=""></option>${Object.entries(CAUSAS_EXENCION).map(([k, v]) => `<option value="${esc(k)}" title="${esc(v)}"${k === exenDe(l) ? ' selected' : ''}>${esc(k)} · ${esc(v)}</option>`).join('')}</select></td>
   <td>${avisosSet.has(l.reg + l.origen) ? '<span class="chip w">AVISO</span> ' : ''}${l.cambios.map((c) => `<span class="chip c" title="${esc(c)}">corregido</span>`).join(' ')}</td></tr>`).join('')}</table></div>
  ${vis.length > tb.length ? `<div class="muted">Mostrando ${tb.length} de ${vis.length}; usa los filtros.</div>` : ''}`;
}

function vAvisos(d) {
  const g = {};
  for (const a of d.avisos) (g[a.tipo] ||= []).push(a.l);
  const cor = d.lineas.filter((l) => l.cambios.length);
  const cc = {};
  for (const l of cor) for (const c of l.cambios) (cc[c.replace(/ \(.*/, '')] ||= []).push(l);
  return `${!d.avisos.length ? '<div class="ok">Sin avisos: todos los códigos están en la lista de su libro.</div>' : ''}
  ${Object.entries(g).map(([t, ls]) => `<div class="warn"><b>${esc(t)}</b> · ${ls.length} líneas · base ${fmt(ls.reduce((a, l) => a + l.base, 0))}
   <div class="scroll" style="max-height:30vh;margin-top:6px"><table class="t"><tr><th>Asiento</th><th>Documento</th><th>NIF</th><th>Nombre</th><th>Código</th><th>Libro</th><th class="r">Base</th><th class="r">Cuota</th></tr>
   ${ls.map((l) => `<tr><td>${esc(l.asiento)}</td><td>${esc(l.doc)}</td><td>${esc(l.nif)}</td><td>${esc(l.nombre)}</td><td>${esc(l.cod)}</td><td>${l.libro === 'R' ? 'Repercutidos' : 'Soportados'}</td><td class="r">${fmt(l.base)}</td><td class="r">${fmt(l.cuota)}</td></tr>`).join('')}</table></div></div>`).join('')}
  <h3>Correcciones automáticas aplicadas</h3>
  ${!cor.length ? '<div class="muted">Ninguna.</div>' : Object.entries(cc).map(([c, ls]) => `<div class="card"><b>${esc(c)}</b> · ${ls.length} líneas · ${[...new Set(ls.map((l) => l.cod))].join(', ')}</div>`).join('')}`;
}

// ---------- armazón ----------
// Módulos (franja bajo la cabecera): cada uno trae sus bloques a la botonera de la izquierda
const MODULOS = [['aeat', 'Información Tributaria'], ['ss', 'Seguridad Social'], ['cont', 'Contabilidad'], ['conc', 'Conciliaciones'], ['rm', 'Registro Mercantil'], ['adm', 'Administración']];
const MOD_BLOQUES = { aeat: ['panel', 'libros', 'autoliq', 'pres', 'inf', 'ret', 'sii', 'tloc', 'ivad'], ss: ['ss'], cont: ['ctas', 'estf'], conc: ['cfis', 'ccon', 'clab'], rm: ['rmer'], adm: ['empresa', 'admin', 'pagos', 'plsii', 'archivos'] };
const moduloDe = (v) => (v === 'ss' ? 'ss' : v === 'rmer' ? 'rm' : ['ctas', 'estf'].includes(v) ? 'cont' : ['cfis', 'ccon', 'clab'].includes(v) ? 'conc' : ['admin', 'empresa', 'almacen', 'archivos', 'pagos', 'plsii'].includes(v) ? 'adm' : 'aeat');
const NAV = [['panel', 'Panel', ''], ['empresa', 'Empresa', ''], ['libros', 'Libros de IVA', ''], ['autoliq', 'Autoliquidaciones', ''], ['pres', 'Presentaciones', ''], ['inf', 'Informativas', ''], ['ret', 'Retenciones', ''], ['ss', 'Seguridad Social', ''], ['sii', 'Libros agregados SII', ''], ['tloc', 'Tributos Locales', ''], ['ivad', 'IVA Diferido', ''], ['ctas', 'Cuentas contables', ''], ['estf', 'Estados Financieros', ''], ['cfis', 'Fiscales', ''], ['ccon', 'Contables', ''], ['clab', 'Laborales', ''], ['admin', 'Calendario Fiscal', ''], ['pagos', 'Pagos Domiciliados', ''], ['plsii', 'Plazos SII', ''], ['archivos', 'Información', ''], ['rmer', 'Registro Mercantil', '']];

// ---------- Almacenamiento: dónde se guardan los datos y los documentos ----------
const AL_TABS = [['des', 'Destino'], ['est', 'Estructura']];
// copia un documento (PDF, Excel…) al destino elegido; en el modo «navegador» no hace nada
function copiaDoc(info, blob) { registrarArchivo(info, blob); }
// Archivo de la empresa: se guarda en el destino (o en este navegador) y se anota en el índice «Información» (estado.archivos), por tipo y periodo
function registrarArchivo({ empresa, ej, tipo, nombre }, blob) {
  if (!empresa || !blob) return;
  const lista = (estado.archivos ||= []), x = perDeNombre(nombre), ejr = String(ej || (x && x.ej) || ''), per = x ? `${x.ej}-${x.per}` : '';
  const ruta = AL.activo() ? AL.rutaDoc({ empresa, ej, tipo, nombre }) : '';
  const prev = lista.find((a) => a.empresa === empresa && a.tipo === tipo && a.nombre === nombre && String(a.ej) === ejr);
  const id = prev ? prev.id : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, reg = { id, empresa, tipo, ej: ejr, per, nombre, tam: blob.size || 0, fecha: new Date().toISOString(), ruta, mime: blob.type || '' };
  if (prev) Object.assign(prev, reg); else lista.push(reg);
  if (ruta) AL.guardarDoc(ruta, blob).catch((e) => toast('No se pudo copiar al destino: ' + e.message)); else guardarPdf('arch:' + id, blob);
  clearTimeout(registrarArchivo.t); registrarArchivo.t = setTimeout(() => guardar(), 800);
}
function vAlmacenamiento() {
  const c = AL.cfg, sb = c.supabase, m = c.modo;
  const op = (id, t, d) => `<label class="opc${m === id ? ' on' : ''}"><input type="radio" name="almodo" data-almodo="${id}" ${m === id ? 'checked' : ''}> <b>${t}</b><span class="muted">${d}</span></label>`;
  const tab = S.alTab === 'est' ? `<div class="card"><h3 style="margin-top:0">Estructura de carpetas</h3>
      <div class="muted">La misma estructura se usa en la carpeta de OneDrive y en el almacenamiento de Supabase.</div>
      <pre class="arbol">${esc(`${AL.RUTA_ONEDRIVE}\\
├─ _datos\\estado.json                       todos los datos de la aplicación
└─ <EMPRESA>\\<EJERCICIO>\\
   ├─ PRESENTADAS\\   ${AL.TIPOS.PRESENTADAS}
   ├─ NOMINAS\\       ${AL.TIPOS.NOMINAS}
   ├─ LIBROS_IVA\\    ${AL.TIPOS.LIBROS_IVA}
   └─ OTROS\\         ${AL.TIPOS.OTROS}`)}</pre>
      <table class="t"><tr><th>Qué se guarda</th><th>Dónde</th><th>Ejemplo</th></tr>
      <tr><td>PDF presentados</td><td>&lt;EMPRESA&gt;/&lt;EJERCICIO&gt;/PRESENTADAS</td><td>HER/2025/PRESENTADAS/MOD 303 12 HEROGRA FERTILIZANTES 2025.pdf</td></tr>
      <tr><td>Excel de nóminas (todo el grupo)</td><td>GRUPO/&lt;EJERCICIO&gt;/NOMINAS</td><td>GRUPO/2026/NOMINAS/01 CONTABILIDAD COSTES SALARIALES … ENERO 2026.xlsx</td></tr>
      <tr><td>Excel de libros de IVA</td><td>&lt;EMPRESA&gt;/&lt;EJERCICIO&gt;/LIBROS_IVA</td><td>HER/2026/LIBROS_IVA/D365_HER_Soportado_2026-01.xlsx</td></tr>
      <tr><td>Datos (empresas, libros, presentadas, nóminas…)</td><td>_datos/estado.json (carpeta) · tabla app_estado (Supabase)</td><td>—</td></tr></table>
      <h3>Para IT: qué debe ofrecer «otro servidor»</h3>
      <div class="muted">Cualquier servidor de la empresa sirve si responde a estas llamadas (ejemplo funcionando en <b>servidor-local/servidor.js</b>, que puede instalarse en un servidor con las variables HOST, TOKEN y ORIGEN). Debe usarse con HTTPS y la clave (cabecera <code>Authorization: Bearer …</code>); el origen permitido es la dirección donde se abra la aplicación.</div>
      <pre class="arbol">GET  /api/ping                 → 200 {"ok":true,"carpeta":"nombre"}
PUT  /api/doc?ruta=A/B/c.pdf   → 200   guarda el cuerpo de la petición en esa ruta (crea las carpetas)
GET  /api/doc?ruta=A/B/c.pdf   → 200 con el archivo · 404 si todavía no existe
DELETE /api/doc?ruta=…         → 200
Cabeceras CORS: Access-Control-Allow-Origin (el de la aplicación), -Methods GET, PUT, DELETE, OPTIONS, -Headers Content-Type, Authorization</pre></div>`
    : `<div class="card"><h3 style="margin-top:0">Dónde guardar los datos y los documentos</h3>
      <div class="opcs">
       ${op('navegador', 'En este navegador', 'Lo de siempre: rápido y sin configurar, pero solo en este navegador de este equipo.')}
       ${op('local', 'Otro servidor · mi equipo (OneDrive) o el que ponga IT', `Un servidor propio: el programa <b>servidor-local</b> en tu ordenador guardando en <code>${esc(AL.RUTA_ONEDRIVE)}</code> (sin pedir permisos), o un servidor de la empresa cuya dirección y clave te dé IT. Funciona con cualquier navegador.`)}
       ${op('carpeta', 'En mi OneDrive · eligiendo la carpeta', 'Sin programa extra, pero pide permiso cada vez que abres la aplicación. Solo Chrome o Edge.')}
       ${op('supabase', 'En Supabase', 'Base de datos y almacenamiento en la nube, con usuario y contraseña.')}
      </div>
      ${m === 'local' ? `<div class="card sub"><div class="fich">
         <label class="fld"><span>Dirección del servidor</span><input data-allocal="url" value="${esc(c.local.url)}" placeholder="http://127.0.0.1:8787"></label>
         <label class="fld"><span>Clave de acceso del servidor (si IT la pide)</span><input data-allocal="token" type="password" value="${esc(c.local.token || '')}" placeholder="opcional"></label></div>
         <div id="alEstadoSrv" class="warn" style="margin:8px 0">Comprobando el servidor…</div>
         <div class="muted">En tu equipo: abre la carpeta <b>servidor-local</b> y haz doble clic en <b>iniciar-servidor.bat</b> (necesita Node.js); para que arranque solo, ejecuta una vez <b>instalar-inicio-automatico.bat</b>. La carpeta de destino está en <b>servidor-local\ruta.txt</b>. Si IT pone el servidor en la red de la empresa, basta cambiar aquí la dirección (y la clave). Después pulsa «Probar».</div></div>` : ''}
      ${m === 'carpeta' ? `<div class="card sub"><div class="bar"><button class="btn p" id="alElegir" ${AL.soportaCarpeta() ? '' : 'disabled'}>Elegir carpeta…</button><button class="btn" id="alReconectar">Reconectar</button>
         <span class="muted">${c.carpeta ? `Carpeta elegida: <b>${esc(c.carpeta)}</b>` : 'Ninguna carpeta elegida'}</span></div>
         <div class="muted">${AL.soportaCarpeta() ? `Al pulsar «Elegir carpeta…» selecciona <b>${esc(AL.RUTA_ONEDRIVE)}</b>. Cada vez que abras la aplicación hay que pulsar «Reconectar» para dar permiso otra vez (lo exige el navegador).` : 'Este navegador no permite elegir carpetas: usa Chrome o Edge.'}</div></div>` : ''}
      ${m === 'supabase' ? `<div class="card sub"><div class="fich">
         <label class="fld"><span>URL del proyecto</span><input data-al="url" value="${esc(sb.url)}" placeholder="https://xxxx.supabase.co"></label>
         <label class="fld"><span>Clave pública (anon / publishable)</span><input data-al="key" value="${esc(sb.key)}" placeholder="eyJ… o sb_publishable_…"></label>
         <label class="fld"><span>Bucket de documentos</span><input data-al="bucket" value="${esc(sb.bucket)}"></label>
         <label class="fld"><span>Usuario (correo)</span><input data-al="email" value="${esc(sb.email)}" placeholder="tu@correo.com"></label>
         <label class="fld"><span>Contraseña (no se guarda)</span><input data-al="pass" type="password" id="alPass"></label></div>
         <div class="bar"><button class="btn" id="alLogin">Iniciar sesión</button><button class="btn" id="alSql">Copiar el SQL de preparación</button></div>
         <details><summary>Ver el SQL que hay que ejecutar una vez en Supabase</summary><pre class="arbol">${esc(AL.SQL_SUPABASE)}</pre></details></div>` : ''}
      <div class="bar"><button class="btn p" id="alProbar">Probar</button>
        ${m !== 'navegador' ? '<button class="btn" id="alMigrar">Pasar al destino lo que hay en este navegador</button><button class="btn" id="alBajar">Recargar desde el destino</button><button class="btn" id="alBorrarLocal">Borrar los datos de este navegador</button>' : ''}</div>
      <div class="muted">${m === 'navegador' ? 'Los datos solo se guardan en este navegador de este equipo.' : '<b>Protección de datos:</b> con un destino activo el navegador no guarda datos ni documentos; todo va al destino. Si ya tenías datos en este navegador, pásalos al destino y después bórralos de aquí.'}</div>
      ${S.alMsg ? `<div class="${/^✗/.test(S.alMsg) ? 'warn' : 'ok'}">${esc(S.alMsg)}</div>` : ''}</div>`;
  return `${pestañas('almacen', AL_TABS, S.alTab, 'data-al-tab')}${tab}`;
}
// Bloque Seguridad Social: de momento la pestaña Nóminas (se irán añadiendo más)
const SS_TABS = [['nom', 'Nóminas'], ['cos', 'Costes salariales'], ['con', 'Conciliación Seg. Social']];
// Nóminas: resumen contable de nómina por empresa, centros y mes (del Excel de costes salariales)
// Asiento contable de la nómina del mes, con una línea por cada celda de los conceptos que van por centro de coste
const CTA_NOM = { dev: ['640.01', 'Sueldos y salarios'], km: ['640.02', 'Kilometraje'], die: ['640.03', 'Manutención'], totss: ['642.01', 'Seguridad Social a cargo de la empresa'], ss: ['4760.01', 'Organismos de la Seguridad Social, acreedores'], irpf: ['4751.01', 'Hacienda Pública, acreedora por retenciones IRPF'], emb: ['4620.01', 'Embargos'], ant: ['460.01', 'Anticipos de remuneraciones'], liq: ['4650.01', 'Remuneraciones pendientes de pago'] };
function lineasAsiento(r, listaCC) {
  const fila = (id, re) => r.filas.find((f) => f.id === id) || (re ? r.filas.find((f) => re.test(f.k)) : null);
  const F = { km: fila('km', /KILOMET/i), die: fila('die', /DIETAS|MANUT/i), dev: fila('dev'), totss: fila('totss'), ss: fila('ss'), irpf: fila('irpf'), emb: fila('emb', /EMBARGO/i), ant: fila('ant', /ANTICIPO/i), liq: fila('liq') };
  const L = [], v = (f, j) => r2n((f && f.v[j]) || 0), t = (f) => r2n(f ? f.v.reduce((s, x) => s + x, 0) : 0);
  const cc = (c) => c.cod || codigoCentro(listaCC, c.n) || '';
  // todas las líneas, aunque vengan a cero
  // el total devengado incluye el kilometraje y la manutención: a la 640.01 va lo que queda al restárselos, y cada uno a su cuenta con su centro de coste
  r.centros.forEach((c, j) => L.push({ cta: CTA_NOM.dev, centro: cc(c), nom: c.c, debe: r2n(v(F.dev, j) - v(F.km, j) - v(F.die, j)), haber: 0, lado: 'D' }));
  r.centros.forEach((c, j) => L.push({ cta: CTA_NOM.km, centro: cc(c), nom: c.c, debe: v(F.km, j), haber: 0, lado: 'D' }));
  r.centros.forEach((c, j) => L.push({ cta: CTA_NOM.die, centro: cc(c), nom: c.c, debe: v(F.die, j), haber: 0, lado: 'D' }));
  r.centros.forEach((c, j) => L.push({ cta: CTA_NOM.totss, centro: cc(c), nom: c.c, debe: v(F.totss, j), haber: 0, lado: 'D' }));
  L.push({ cta: CTA_NOM.ss, centro: '', nom: 'Total S.S. empresa + descontada al trabajador', debe: 0, haber: r2n(t(F.totss) + t(F.ss)), lado: 'H' });
  L.push({ cta: CTA_NOM.irpf, centro: '', nom: 'I.R.P.F.', debe: 0, haber: t(F.irpf), lado: 'H' });
  L.push({ cta: CTA_NOM.emb, centro: '', nom: 'Embargos', debe: 0, haber: t(F.emb), lado: 'H' });
  L.push({ cta: CTA_NOM.ant, centro: '', nom: 'Anticipos', debe: 0, haber: t(F.ant), lado: 'H' });
  L.push({ cta: CTA_NOM.liq, centro: '', nom: 'Líquido a percibir', debe: 0, haber: t(F.liq), lado: 'H' });
  return L.filter((l) => l.debe !== 0 || l.haber !== 0); // el asiento no lleva líneas a cero
}
function htmlAsiento(r, listaCC, mesTxt) {
  const L = lineasAsiento(r, listaCC);
  const D = r2n(L.reduce((s, l) => s + l.debe, 0)), H = r2n(L.reduce((s, l) => s + l.haber, 0)), dif = r2n(D - H);
  S.asientoNom = L.map((l) => [l.cta[0], l.centro, l.nom, l.lado === 'D' ? String(l.debe).replace('.', ',') : '', l.lado === 'H' ? String(l.haber).replace('.', ',') : ''].join('\t')).join('\n');
  return `<h3>Asiento de nómina · ${mesTxt}</h3><div class="scroll"><table class="t"><tr><th>Cuenta</th><th>Descripción</th><th>Centro de coste</th><th class="r">Debe</th><th class="r">Haber</th></tr>
    ${L.map((l) => `<tr><td>${esc(l.cta[0])}</td><td>${esc(l.cta[1])}${l.nom && l.centro ? ' · ' + esc(l.nom) : l.nom ? ' · ' + esc(l.nom) : ''}</td><td>${esc(l.centro)}</td><td class="r">${l.lado === 'D' ? fmt(l.debe) : ''}</td><td class="r">${l.lado === 'H' ? fmt(l.haber) : ''}</td></tr>`).join('')}
    <tr class="nb"><td colspan="3"><b>Total</b></td><td class="r"><b>${fmt(D)}</b></td><td class="r"><b>${fmt(H)}</b></td></tr></table></div>
    <div class="bar noprint" style="margin-top:8px"><span class="${dif === 0 ? 'ok' : 'warn'}">${dif === 0 ? 'El asiento cuadra' : 'Diferencia debe − haber: ' + fmt(dif)}</span><span class="sp"></span><button class="btn" id="asiCopiar">Copiar el asiento</button></div>`;
}
function vNominas(modo) { // modo 'nom': hoja del mes por centros · modo 'cos': costes salariales por meses y por empresa
  const N = Object.values(estado.nominas || {});
  const años = [...new Set(N.map((r) => r.ej))].sort();
  const ej = años.includes(+S.nomEj) ? +S.nomEj : años[años.length - 1];
  const delAño = N.filter((r) => r.ej === ej);
  const mesesHay = [...new Set(delAño.map((r) => r.mes))].sort((a, b) => a - b);
  const mes = mesesHay.includes(+S.nomMes) ? +S.nomMes : mesesHay[mesesHay.length - 1];
  const barra = `<div class="drop noprint" id="dropNom">Arrastra aquí los Excel de <b>costes salariales</b> (uno o varios meses) o <button class="btn p" id="nomElegir">Elegir archivos</button><input id="nomFile" type="file" accept=".xlsx,.json" multiple hidden>
    <div class="muted">Un archivo por mes (p. ej. «… COSTES SALARIALES GRUPO HEROGRA ENERO 2026.xlsx»), una hoja por empresa; la hoja se asigna a la empresa por sus siglas.</div></div>
    ${N.length ? `<div class="bar noprint">Ejercicio <select id="nomEj">${años.map((a) => `<option ${a === ej ? 'selected' : ''}>${a}</option>`).join('')}</select>
    Mes <select id="nomMes">${mesesHay.map((m) => `<option value="${m}" ${m === mes ? 'selected' : ''}>${MESES[m - 1]}</option>`).join('')}</select></div>` : ''}`;
  if (!N.length) {
    // sin datos también se ve el armazón: la hoja de la empresa (conceptos × centros), el año por meses y el grupo
    const CONC = ['KILOMET.EXENT', 'DIETAS MANUT', 'INDEMNIZAC', 'T.DEVENGADO', 'DTO. S.S.', 'I.R.P.F.', 'SEG.MEDICO', 'ANTICIPOS', 'EMBARGOS', 'LIQUIDO', 'BASE IRPF', 'TOTAL S.S.'];
    const guion = '<td class="r"><span class="rz0">–</span></td>';
    const cab = COLS_RESUMEN.map(([, t]) => `<th class="r">${t}</th>`).join('');
    const aviso = '<div class="warn noprint">Todavía no hay nóminas: importa el Excel de costes salariales del mes y se rellenarán estas tablas.</div>';
    const hoja = `<h3>${esc(S.empresa || 'Empresa')} · resumen contable de nómina · mes</h3>
      <div class="scroll"><table class="t"><tr><th>Concepto</th><th class="r">CENTRO<small class="sub">nombre del centro · código</small></th><th class="r">CENTRO<small class="sub">nombre del centro · código</small></th><th class="r">TOTALES</th></tr>
      ${CONC.map((c) => `<tr><td>${c}</td>${guion}${guion}${guion}</tr>`).join('')}</table></div>`;
    if (modo !== 'cos') return `${barra}${aviso}${hoja}`;
    return `${barra}${aviso}
      <h3>${esc(S.empresa || 'Empresa')} · ejercicio por meses</h3>
      <div class="scroll"><table class="t"><tr><th>Mes</th>${cab}</tr>${MESES.map((n) => `<tr><td>${n}</td>${COLS_RESUMEN.map(() => guion).join('')}</tr>`).join('')}<tr class="nb"><td><b>Total ejercicio</b></td>${COLS_RESUMEN.map(() => guion).join('')}</tr></table></div>
      <h3>Todas las empresas · mes</h3>
      <div class="scroll"><table class="t"><tr><th>Empresa</th>${cab}</tr><tr><td class="muted">Una fila por empresa del grupo</td>${COLS_RESUMEN.map(() => guion).join('')}</tr></table></div>`;
  }
  const r = delAño.find((x) => x.mes === mes && x.siglas === S.empresa);
  const mesTxt = `${MESES[mes - 1]} ${ej}`;
  const listaCC = (estado.empresas[S.empresa] || {}).centros || centrosPorDefecto(S.empresa); // centros de coste de la empresa
  // 1) la hoja de la empresa seleccionada, tal cual el Excel
  let t1;
  if (!r) {
    const hay = delAño.filter((x) => x.mes === mes).map((x) => x.siglas).join(', ');
    t1 = `<div class="warn">No hay hoja de <b>${esc(S.empresa || '—')}</b> en ${mesTxt}. Hojas de ese mes: ${esc(hay || 'ninguna')}. La hoja se asigna a la empresa por sus siglas (código de empresa).</div>`;
  } else {
    t1 = `<h3>${esc(r.empresa)} · resumen contable de nómina · ${mesTxt}</h3><div class="scroll"><table class="t"><tr><th>Concepto</th>${r.centros.map((c) => `<th class="r">${esc(c.c)}<small class="sub">${esc(c.n)}${(c.cod || codigoCentro(listaCC, c.n)) ? ' · ' + esc(c.cod || codigoCentro(listaCC, c.n)) : ''}</small></th>`).join('')}<th class="r">TOTALES</th></tr>
      ${r.filas.map((f) => `<tr class="${['base', 'irpf', 'totss', 'liq', 'dev'].includes(f.id) ? 'nb' : ''}"><td>${esc(f.k)}</td>${f.v.map((v) => `<td class="r">${v ? fmt(v) : '<span class="rz0">–</span>'}</td>`).join('')}<td class="r"><b>${r2n(f.v.reduce((s, x) => s + x, 0)) ? fmt(r2n(f.v.reduce((s, x) => s + x, 0))) : '<span class="rz0">–</span>'}</b></td></tr>`).join('')}</table></div>
      <div class="bar noprint" style="margin-top:8px"><span class="muted">Para el modelo 111 de ${mesTxt}: base imponible (casillas 02+05) <b>${fmt(tot(r, 'base') || 0)}</b> · retenciones nóminas (03+06) <b>${fmt(tot(r, 'irpf') || 0)}</b></span><span class="sp"></span><button class="btn" id="nom111" data-nclave="${esc(clave(r))}">Copiar al 111 de este mes</button></div>`;
  }
  // 2) la empresa a lo largo del ejercicio
  const propias = delAño.filter((x) => x.siglas === S.empresa).sort((a, b) => a.mes - b.mes);
  const tabla2 = (filas, etq) => `<table class="t"><tr><th>${etq}</th>${COLS_RESUMEN.map(([, t]) => `<th class="r">${t}</th>`).join('')}</tr>
    ${filas.map(([n, x]) => `<tr><td>${esc(n)}</td>${COLS_RESUMEN.map(([id]) => { const v = x ? tot(x, id) : null; return `<td class="r">${v ? fmt(v) : '<span class="rz0">–</span>'}</td>`; }).join('')}</tr>`).join('')}</table>`;
  const sumaAño = COLS_RESUMEN.map(([id]) => `<td class="r"><b>${fmt(r2n(propias.reduce((a, x) => a + (tot(x, id) || 0), 0)))}</b></td>`).join('');
  const t2 = propias.length ? `<h3>${esc(S.empresa)} · ${ej} por meses</h3><div class="scroll"><table class="t"><tr><th>Mes</th>${COLS_RESUMEN.map(([, t]) => `<th class="r">${t}</th>`).join('')}</tr>
      ${MESES.map((n, i) => { const x = propias.find((p) => p.mes === i + 1); return `<tr><td>${n}</td>${COLS_RESUMEN.map(([id]) => { const v = x ? tot(x, id) : null; return `<td class="r">${v ? fmt(v) : '<span class="rz0">–</span>'}</td>`; }).join('')}</tr>`; }).join('')}
      <tr class="nb"><td><b>Total ${ej}</b></td>${sumaAño}</tr></table></div>` : '';
  // 3) todas las empresas del mes
  const delMes = delAño.filter((x) => x.mes === mes);
  const t3 = `<h3>Todas las empresas · ${mesTxt}</h3><div class="scroll">${tabla2(delMes.map((x) => [`${x.siglas} · ${x.empresa}`, x]), 'Empresa')}</div>`;
  return modo === 'cos' ? `${barra}${t2}${t3}` : `${barra}${t1}${r ? htmlAsiento(r, listaCC, mesTxt) : ''}`;
}
const r2n = (x) => Math.round(x * 100) / 100;
// ---- cursos bonificados (FUNDAE): los dos Excel (grupos formativos y costes) se dejan en <EMPRESA>/<EJERCICIO>/FUNDAE y se enlazan solos ----
const rutaFundae = (emp, ej) => `${emp}/${ej}/FUNDAE`;
// cursos de la empresa: une los listados de todos los archivos leídos y enlaza grupos con costes
function cursosFundae(emp) {
  const fich = Object.values(((estado.fundae || {})[emp] || {}).fich || {}), g = new Map(), c = new Map();
  for (const f of fich) { if (f.tipo === 'grupos') f.filas.forEach((x) => g.set(x.cod, x)); else if (f.tipo === 'costes') f.filas.forEach((x) => c.set(x.cod, x)); }
  return cursosBonificados([...g.values()], [...c.values()]);
}
// guarda en el estado lo leído de unos archivos .xls (y devuelve cuántos listados nuevos o cambiados había)
async function aprenderFundae(emp, archivos) {
  let n = 0; const f = (((estado.fundae ||= {})[emp] ||= {}).fich ||= {});
  for (const [nombre, buf] of archivos) {
    try { const l = leerListadoFundae(buf), firma = JSON.stringify(l.filas); if (!f[nombre] || JSON.stringify(f[nombre].filas) !== firma) { f[nombre] = { tipo: l.tipo, nif: l.nif || '', razon: l.razon || '', filas: l.filas }; n++; } }
    catch (e) { toast(`${nombre}: ${e.message}`); }
  }
  if (n) await guardar();
  return n;
}
// lee la carpeta FUNDAE del ejercicio (servidor local o carpeta del equipo) y coge lo que haya nuevo
async function leerCarpetaFundae(emp, ej, avisar) {
  if (!AL.activo()) { if (avisar) toast('Para leer una carpeta hay que conectar el almacenamiento (Ajustes › Almacenamiento). Mientras, arrastra los dos Excel aquí.'); return; }
  const nombres = (await AL.listarDocs(rutaFundae(emp, ej))).filter((x) => /\.xls$/i.test(x)), lote = [];
  for (const nom of nombres) { const b = await AL.leerDoc(`${rutaFundae(emp, ej)}/${nom}`); if (b) lote.push([nom, await b.arrayBuffer()]); }
  const n = await aprenderFundae(emp, lote);
  if (n) render(); else if (avisar) toast(nombres.length ? 'La carpeta está al día' : `No hay archivos .xls en ${rutaFundae(emp, ej)}`);
}
async function subirFundae(emp, ej, ficheros) { ficheros = PF(ficheros, 'FUNDAE');
  const lote = []; for (const f of ficheros) lote.push([f.name, await f.arrayBuffer()]);
  const n = await aprenderFundae(emp, lote);
  if (AL.activo()) for (const f of ficheros) { try { await AL.guardarDoc(`${rutaFundae(emp, ej)}/${f.name}`, f); } catch (e) { toast('No se pudo guardar en la carpeta: ' + e.message); } }
  if (n) { toast('Listados de FUNDAE leídos'); render(); }
}
function panelFundae(ej, cursos) {
  const sitio = AL.activo() && ['local', 'carpeta'].includes(AL.cfg.modo) ? `<b>${esc(rutaFundae(S.empresa, ej))}</b> (dentro de la carpeta de documentos, ${esc(AL.RUTA_ONEDRIVE)})` : `<b>${esc(rutaFundae(S.empresa, ej))}</b> de la carpeta de documentos cuando conectes el almacenamiento`;
  const total = r2n(cursos.reduce((s, c) => s + c.coste, 0));
  return `<h3>Cursos bonificados · FUNDAE</h3>
    <div class="muted">Deja los dos Excel de FUNDAE (<i>Listado de grupos formativos</i> y <i>Listado de costes</i>) en ${sitio}: se leen solos al abrir esta pestaña, se enlazan por el código del grupo (AAFF/Grupo) y cada curso se pone en el mes en que termina. También puedes arrastrarlos aquí.</div>
    <div id="dropFundae" class="drop">Arrastra aquí los .xls de FUNDAE o <button class="btn p" id="fundaeElegir">Elegir archivos</button> <button class="btn" id="fundaeLeer">Leer la carpeta ahora</button><input id="fundaeFile" type="file" accept=".xls" multiple hidden></div>
    ${cursos.length ? `<div class="scroll"><table class="t"><tr><th>Mes</th><th>Grupo</th><th>Curso</th><th>Inicio</th><th>Fin</th><th class="r">Coste bonificado</th></tr>${cursos.map((c) => `<tr><td>${MESES[+c.mes.slice(5) - 1]}</td><td>${esc(c.cod)}</td><td>${esc(c.nombre)}</td><td>${esc(fechaES(c.inicio))}</td><td>${esc(fechaES(c.fin))}</td><td class="r">${fmt(c.coste)}</td></tr>`).join('')}<tr class="nb"><td><b>Total ${ej}</b></td><td></td><td></td><td></td><td></td><td class="r"><b>${fmt(total)}</b></td></tr></table></div>` : `<div class="muted">Todavía no hay cursos de FUNDAE de ${ej}.</div>`}`;
}
// Conciliación de la Seguridad Social: lo contabilizado en el HABER de la 4760.01 menos lo que la gestoría descuenta (IT de los trabajadores de ese mes y cursos bonificados) debe coincidir con lo pagado (DEBE de la 4760.01 del mes siguiente)
function vConciliacionSS() {
  if (!S.empresa) return '<div class="warn">Elige una empresa.</div>';
  const e = estado.empresas[S.empresa] || {}, movs = movsDe(S.empresa, '4760.01');
  const años = [...new Set([...movs.map((m) => +String(m.fecha).slice(0, 4)), ...Object.values(estado.nominas || {}).filter((r) => r.siglas === S.empresa).map((r) => r.ej)])].filter(Boolean).sort();
  if (!años.length) return '<div class="warn">No hay movimientos de la 4760.01 ni nóminas de esta empresa: importa el mayor (Cuentas contables) y las nóminas.</div>';
  const ej = años.includes(+S.ssConEj) ? +S.ssConEj : años[años.length - 1];
  const man = (e.ssConc || {});
  // cursos bonificados de FUNDAE: se lee la carpeta una vez por sesión al abrir esta pestaña
  const clF = `${S.empresa}|${ej}`; (S.fundaeLeido ||= {}); if (!S.fundaeLeido[clF]) { S.fundaeLeido[clF] = 1; setTimeout(() => leerCarpetaFundae(S.empresa, ej, false).catch(() => {}), 0); }
  const cursos = cursosFundae(S.empresa).filter((c) => c.mes.startsWith(String(ej))), bonFund = {};
  for (const c of cursos) bonFund[c.mes] = r2n((bonFund[c.mes] || 0) + c.coste);
  const suma = (anio, mes, lado) => r2n(movs.filter((m) => String(m.fecha).slice(0, 7) === `${anio}-${String(mes).padStart(2, '0')}`).reduce((s, m) => s + (lado === 'h' ? m.haber : m.debe), 0));
  const nomina = (mes) => { const r = (estado.nominas || {})[`${S.empresa}|${ej}-${String(mes).padStart(2, '0')}`]; return r ? r2n((tot(r, 'totss') || 0) + (tot(r, 'ss') || 0)) : null; };
  const num = (v) => (v === null || v === undefined || v === '' ? null : v);
  const celda = (v) => (v === null || v === undefined ? '<span class="rz0">–</span>' : fmt(v));
  const dif = (v) => (v === null ? '<span class="rz0">–</span>' : `<span class="${Math.abs(v) > 0.05 ? 'warn' : 'ok'}" style="font-weight:700">${fmt(v)}</span>`);
  const filas = MESES.map((n, i) => {
    const m = i + 1, k = `${ej}-${String(m).padStart(2, '0')}`, x = man[k] || {};
    const cont = suma(ej, m, 'h'), nom = nomina(m), pag = m === 12 ? suma(ej + 1, 1, 'd') : suma(ej, m + 1, 'd');
    const it = num(x.it), bon = num(x.bon) !== null ? num(x.bon) : (bonFund[k] || null); // lo escrito a mano manda; si no, los cursos de FUNDAE de ese mes
    const esperado = r2n(cont - (it || 0) - (bon || 0));
    return `<tr><td>${n}</td><td class="r">${cont ? fmt(cont) : celda(null)}</td><td class="r">${pag ? fmt(pag) : celda(null)}</td>
      <td class="in"><input class="r" data-sscon="it" data-m="${k}" value="${it === null ? '' : fmt(it)}" placeholder="-" size="11"></td><td class="in"><input class="r" data-sscon="bon" data-m="${k}" value="${bon === null ? '' : fmt(bon)}" placeholder="-" size="11"></td>
      <td class="r">${cont ? fmt(esperado) : celda(null)}</td><td class="r">${!cont || !pag ? celda(null) : dif(r2n(pag - esperado))}</td></tr>`;
  }).join('');
  const regs = MESES.map((n, i) => ({ n, k: `${ej}-${String(i + 1).padStart(2, '0')}`, it: num((man[`${ej}-${String(i + 1).padStart(2, '0')}`] || {}).it) })).filter((x) => x.it);
  S.asientoIT = regs.map((x) => [`${x.k}-01`.slice(0, 7), '4760.01', 'IT descontada en el RLC', String(x.it).replace('.', ','), ''].join('\t') + '\n' + [x.k, '640.01', 'IT descontada en el RLC', '', String(x.it).replace('.', ',')].join('\t')).join('\n');
  const asientoIT = regs.length ? `<h3>Asiento de regularización de la IT</h3><div class="muted">Todo el bruto de la nómina va a la 640.01; la IT que descuenta la gestoría en el RLC se saca de la 4760.01 con abono a la 640.01.</div>
    <div class="scroll"><table class="t"><tr><th>Mes</th><th>Cuenta</th><th>Descripción</th><th class="r">Debe</th><th class="r">Haber</th></tr>${regs.map((x) => `<tr><td>${x.n}</td><td>4760.01</td><td>Organismos de la Seguridad Social, acreedores</td><td class="r">${fmt(x.it)}</td><td></td></tr><tr><td></td><td>640.01</td><td>Sueldos y salarios · IT descontada en el RLC</td><td></td><td class="r">${fmt(x.it)}</td></tr>`).join('')}</table></div>
    <div class="bar noprint" style="margin-top:8px"><span class="sp"></span><button class="btn" id="asiITCopiar">Copiar el asiento de la IT</button></div>` : '<div class="muted">Escribe la IT del RLC de cada mes y aparecerá aquí el asiento: debe 4760.01 / haber 640.01.</div>';
  return `<div class="bar noprint">Ejercicio <select id="ssConEj">${años.map((a) => `<option ${a === ej ? 'selected' : ''}>${a}</option>`).join('')}</select>
    <span class="muted">${movs.length} movimientos de la 4760.01 · el pago de un mes se busca en el DEBE del mes siguiente</span></div>
    <div class="scroll ssconc"><table class="t"><tr><th>Mes</th><th class="r">Contabilizado<small class="sub">haber 4760.01</small></th><th class="r">PAGOS SS<small class="sub">debe 4760.01 del mes siguiente</small></th>
      <th class="r">IT descontada en el RLC<small class="sub">incapacidad temporal · gestoría · lo escribes tú</small></th><th class="r">Bonificaciones<small class="sub">cursos FUNDAE · se rellena sola · puedes cambiarla</small></th>
      <th class="r">A pagar<small class="sub">contabilizado − IT − bonif.</small></th><th class="r">Diferencia<small class="sub">PAGOS SS − a pagar</small></th></tr>${filas}</table></div>
    <div class="muted">La gestoría descuenta en el pago la IT (incapacidad temporal) de los trabajadores de ese mes y los cursos bonificados, que en contabilidad van como subvenciones recibidas (grupo 7). Lo que escribes en IT y Bonificaciones se guarda con los datos de la empresa.</div>${asientoIT}${panelFundae(ej, cursos)}`;
}
// ---------- Panel de la empresa (pantalla de inicio): impuestos del periodo, conciliaciones, saldos cruzados con los impuestos, pendientes y tareas de fin de mes ----------
// SS de un mes: contabilizado (haber 4760.01), pago (debe del mes siguiente) y lo que debería pagarse tras IT y bonificaciones
function ssMes(emp, ym) {
  const y = +ym.slice(0, 4), m = +ym.slice(5), movs = movsDe(emp, '4760.01'), x = ((estado.empresas[emp] || {}).ssConc || {})[ym] || {};
  const suma = (yy, mm, lado) => r2n(movs.filter((q) => String(q.fecha).slice(0, 7) === `${yy}-${String(mm).padStart(2, '0')}`).reduce((s, q) => s + (lado === 'h' ? q.haber : q.debe), 0));
  const cont = suma(y, m, 'h'), pag = m === 12 ? suma(y + 1, 1, 'd') : suma(y, m + 1, 'd');
  const bon = x.bon !== undefined && x.bon !== null && x.bon !== '' ? x.bon : r2n(cursosFundae(emp).filter((c) => c.mes === ym).reduce((s, c) => s + c.coste, 0));
  const esperado = r2n(cont - (x.it || 0) - (bon || 0));
  return { cont, pag, esperado, dif: r2n(pag - esperado) };
}
const TAREAS_MES = [
  ['libros', 'Libros de IVA del mes importados (soportado y repercutido)', (c) => c.libros],
  ['mayor', 'Mayor de las cuentas contables cargado hasta fin de mes', (c) => c.mayor],
  ['nomina', 'Nómina del mes cargada', (c) => c.nomina],
  ['asiento', 'Asiento de nómina contabilizado', null],
  ['sii', 'Libros del SII del mes cargados', (c) => c.sii],
  ['alq', 'Facturas de alquiler contabilizadas (I.ALQ)', (c) => c.alq],
  ['pres', 'Liquidaciones del periodo presentadas', (c) => c.pres],
  ['copia', 'Copia de seguridad hecha', null],
];
function vPanel() {
  const emp = S.empresa, e = estado.empresas[emp];
  if (!emp || !e) return '<div class="warn">Elige o crea una empresa.</div>';
  const meses = S.sel ? mesesDeSel(emp, S.sel).filter((m) => /^\d{4}-\d{2}$/.test(m)) : [];
  if (!meses.length) return `<h2>Panel · ${esc(emp)}</h2><div class="warn">Todavía no hay periodos: <a class="lnk" data-v="importar">importa los libros de IVA</a> y el panel se rellenará.</div>`;
  const ym = meses[meses.length - 1], ej = +ym.slice(0, 4), mm = +ym.slice(5), per = periodoES(S.sel);
  const hay = (v) => v !== undefined && v !== null, g = (v) => (hay(v) && !Number.isNaN(v) ? fmt(v) : '—');
  const ok = (t = 'Cuadra') => `<span class="d-ok">✓ ${esc(t)}</span>`, ko = (t = 'Descuadre') => `<span class="d-ko">✕ ${esc(t)}</span>`, nd = (t = 'Sin datos') => `<span class="d-nd">• ${esc(t)}</span>`;
  const idx = crearIndice(e.presentadas || []);
  const cas = (modelo) => meses.map((m) => casillasMes(idx, modelo, +m.slice(0, 4), +m.slice(5))).filter(Boolean);
  const pres = (modelo, claves) => { const cs = cas(modelo); let any = false, s = 0; for (const c of cs) { const vs = claves.map((k) => c[k]).filter((v) => typeof v === 'number'); if (vs.length) { any = true; s += vs.reduce((a, b) => a + b, 0); } } return any ? r2n(s) : null; };
  const presentado = (modelo) => cas(modelo).length > 0;
  const historia = (modelo) => (e.presentadas || []).some((p) => p.modelo === modelo);
  // lo calculado desde los libros de IVA y las nóminas
  let d = null; try { d = datos(); } catch { /* sin libros */ }
  const L = d && d.lineas && d.lineas.length ? d.lineas : null;
  const nomR = meses.map((m) => (estado.nominas || {})[`${emp}|${m}`]).filter(Boolean);
  const calc = {};
  try {
    if (L) { calc['111'] = r2n(nomR.reduce((s, r) => s + (tot(r, 'irpf') || 0), 0) + calcular111(L).ret); calc['115'] = calcular115(L).ret; calc['123'] = calcular123(L).ret; calc['303'] = calcular303(L).c['46']; calc['349'] = calcular349(L, estado.terceros || {}).importe; }
    else if (nomR.length) calc['111'] = r2n(nomR.reduce((s, r) => s + (tot(r, 'irpf') || 0), 0));
  } catch { /* sin datos suficientes */ }
  const tarjeta = (go, tit, cuerpo, cls = '') => `<div class="dash-c${cls}" data-go="${go}"><div class="dash-t">${esc(tit)}</div>${cuerpo}</div>`;
  // 1) impuestos del periodo
  const MODS = [['111', 'Modelo 111', ['03', '06', '09']], ['115', 'Modelo 115', ['03']], ['123', 'Modelo 123', ['09']], ['303', 'Modelo 303', ['46']], ['349', 'Modelo 349', ['02']], ['592', 'Modelo 592', ['08']], ['INTRASTAT', 'Intrastat · Exportaciones UE', ['EXP'], 'INTRASTAT'], ['INTRASTAT_IMP', 'Intrastat · Importaciones UE', ['INT'], 'INTRASTAT']];
  const presM = {}; MODS.forEach(([m, , cl, r0]) => { presM[m] = pres(r0 || m, cl); });
  // obligatorio = lo que la empresa presenta según Empresa › Liquidaciones
  const cfg = (k) => e['liq_' + k], obligatorio = (m) => { const v = cfg(m === 'INTRASTAT' ? 'Intrastat' : m); return !!v && v !== 'No presenta' && v !== 'Solo si hay datos'; };
  const imps = MODS.filter(([m, , , r0]) => ['111', '115', '303'].includes(m) || obligatorio(r0 || m) || historia(r0 || m) || hay(calc[m]) && Math.abs(calc[m]) > 0.005).map(([m, tit, , r0]) => {
    const real = r0 || m, c = calc[m], pr = presM[m], info = m === '349' || real === 'INTRASTAT', val = hay(c) ? c : pr;
    const sub = info ? 'Informativa' : !hay(val) ? '' : val > 0.005 ? 'A ingresar' : val < -0.005 ? 'A compensar' : 'Cero';
    const cu = !presentado(real) ? nd('Sin presentar') : pr === null || !hay(c) ? ok('Presentado') : Math.abs(pr - c) <= 1 ? ok('Presentado y coincide') : ko(`Presentado ${g(pr)}`);
    return tarjeta('autoliq|modelo|' + real, tit, `<div class="dash-v">${g(val)}</div><div class="dash-s">${sub || '&nbsp;'}</div><div class="dash-s">${cu}</div>`, presentado(real) && pr !== null && hay(c) && Math.abs(pr - c) <= 1 ? ' dash-verde' : !presentado(real) ? ' dash-rojo' : pr !== null && hay(c) ? ' dash-amarillo' : '');
  });
  // los demás modelos, solo en el mes que les toca: 180, 190 y 193 en diciembre; 200 en junio; 232 y 583 en noviembre; 202 en marzo (1P), septiembre (2P) y noviembre (3P); SII cada mes
  {
    const regs = (m, y, per) => (e.presentadas || []).filter((p) => p.modelo === m && ejPer(p).ej === String(y) && (!per || String(ejPer(p).per).toUpperCase() === per));
    const suma = (rs) => (rs.length ? r2n(rs.reduce((s, p) => s + (p.importe || 0), 0)) : null);
    const enMes = (n) => meses.some((x) => +x.slice(5) === n);
    [['180', 12], ['190', 12], ['193', 12], ['200', 6], ['232', 10]].forEach(([m, mes]) => {
      if (!enMes(mes)) return; const pr = regs(m, ej - 1); if (cfg(m) !== 'Anual' && !pr.length) return;
      const info = m !== '200', imp = m === '200' ? importeItem(emp, { m, ejOrigen: ej - 1 }) : null, pimp = suma(pr), val = hay(imp) && !Number.isNaN(imp) ? imp : pimp;
      const sub = info ? 'Informativa' : !hay(val) ? '' : val > 0.005 ? 'A ingresar' : val < -0.005 ? 'A compensar' : 'Cero';
      const cuadra = pr.length && !info && hay(pimp) && hay(imp) && !Number.isNaN(imp) ? Math.abs(pimp - imp) <= 1 : null;
      const cu = !pr.length ? nd('Sin presentar') : cuadra === false ? ko(`Presentado ${g(pimp)}`) : ok(cuadra ? 'Presentado y coincide' : 'Presentado');
      imps.push(tarjeta('autoliq|modelo|' + m, `Modelo ${m} · ${ej - 1}`, `<div class="dash-v">${info ? '' : g(val)}</div><div class="dash-s">${sub || '&nbsp;'}</div><div class="dash-s">${cu}</div>`, !pr.length ? ' dash-rojo' : cuadra === false ? ' dash-amarillo' : ' dash-verde'));
    });
    [['1P', 3], ['2P', 9], ['3P', 11]].forEach(([k, mes]) => {
      if (!enMes(mes)) return; const pr = regs('202', ej, k); if (cfg('202_' + k) !== 'Presenta' && !pr.length) return;
      imps.push(tarjeta('autoliq|modelo|202', `Modelo 202 · ${k}/${ej}`, `<div class="dash-v">${g(suma(pr))}</div><div class="dash-s">Pago fraccionado</div><div class="dash-s">${pr.length ? ok('Presentado') : nd('Sin presentar')}</div>`, pr.length ? ' dash-verde' : ' dash-rojo'));
    });
    if (enMes(10)) {
      const k583 = [['3T', ej, '3T'], ['0A', ej - 1, '0A']].filter(([k]) => cfg('583_' + k) === 'Presenta'), r583 = regs('583', ej, '3T').concat(regs('583', ej - 1, '0A'));
      if (k583.length || r583.length) { const hechos = k583.filter(([, y, per]) => regs('583', y, per).length).length;
        imps.push(tarjeta('autoliq|modelo|583', `Modelo 583 · ${ej}`, `<div class="dash-v">${g(suma(r583))}</div><div class="dash-s">3T y anual</div><div class="dash-s">${hechos < k583.length ? nd(`${hechos} de ${k583.length} presentados`) : ok('Todos presentados')}</div>`, hechos < k583.length ? ' dash-rojo' : ' dash-verde')); }
    }
    [['E', 'SII emitidas'], ['R', 'SII recibidas']].forEach(([s, n]) => {
      const cargados = siiDe(emp, s).flatMap(([, x]) => x.registros).filter((r) => Number(r.ej) === ej && mesesDePre(r.per).some((q) => meses.some((x) => +x.slice(5) === q))).length;
      if (cfg(n) !== 'Mensual' && !cargados) return;
      // importe total del IVA devengado (emitidas) o deducible (recibidas) del periodo elegido, según los libros del SII cargados
      let iva = null;
      if (cargados) { try { const per0 = meses.length === 1 ? String(mm).padStart(2, '0') : meses.length === 3 && mm % 3 === 0 ? `${mm / 3}T` : '0A', E0 = siiDe(emp, 'E').flatMap(([, x]) => x.registros), R0 = siiDe(emp, 'R').flatMap(([, x]) => x.registros), c0 = calcularPre303(E0, R0, String(ej), per0); iva = s === 'E' ? c0.totDev : c0.totDed; } catch { iva = null; } }
      imps.push(tarjeta('sii|siiTab|P', n, `<div class="dash-v">${g(iva)}</div><div class="dash-s">${s === 'E' ? 'IVA devengado' : 'IVA deducible'}${cargados ? ` · ${cargados} registros` : ''}</div><div class="dash-s">${cargados ? ok('Cargado') : nd('Sin cargar')}</div>`, cargados ? ' dash-verde' : ' dash-rojo'));
    });
  }
  // 2) conciliaciones
  const conc = []; const claseConc = (st) => (st.includes('d-ko') ? ' dash-rojo' : st.includes('d-ok') ? ' dash-verde' : '');
  ['111', '115', '123', '349'].forEach((m) => {
    const pr = presM[m], c = calc[m]; let st = nd(), dif = '';
    if (pr !== null && hay(c)) { const df = r2n(pr - c); st = Math.abs(df) > 1 ? ko() : ok(); if (Math.abs(df) > 1) dif = `<div class="dash-s">Presentado − libros: ${g(df)} €</div>`; }
    conc.push(tarjeta('autoliq|modelo|' + m, 'Conciliación ' + m, `<div class="dash-s">${st}</div>${dif}`, claseConc(st)));
  });
  { // 202: el pago fraccionado que toca en el periodo (1P en marzo, 2P en septiembre, 3P en noviembre) frente al calculado con el balance
    let st = nd(), dif = ''; const k = [['1P', 3], ['2P', 9], ['3P', 11]].find(([, mes]) => meses.some((x) => +x.slice(5) === mes));
    try {
      if (k) {
        const rs = (e.presentadas || []).filter((p) => p.modelo === '202' && ejPer(p).ej === String(ej) && String(ejPer(p).per).toUpperCase() === k[0]), pr = rs.length ? r2n(rs.reduce((s, p) => s + (p.importe || 0), 0)) : null, R = calc202Ing(e, ej, k[0]);
        if (pr !== null && R) { const df = r2n(pr - R.v); st = Math.abs(df) > 1 ? ko() : ok(); if (Math.abs(df) > 1) dif = `<div class="dash-s">Presentado − balance: ${g(df)} €</div>`; }
      }
    } catch { /* sin balance */ }
    conc.push(tarjeta('autoliq|modelo|202', 'Conciliación 202' + (k ? ' · ' + k[0] : ''), `<div class="dash-s">${st}</div>${dif}`, claseConc(st))); }
  { let st = nd(), dif = '';
    try {
      const E = siiDe(emp, 'E').flatMap(([, x]) => x.registros), R = siiDe(emp, 'R').flatMap(([, x]) => x.registros), pr = presM['303'];
      const p = meses.length === 1 ? String(mm).padStart(2, '0') : meses.length === 3 && mm % 3 === 0 ? `${mm / 3}T` : '';
      if ((E.length || R.length) && p && pr !== null) { const c = calcularPre303(E, R, String(ej), p), df = r2n(pr - c.dif); st = Math.abs(df) > 1 ? ko() : ok(); if (Math.abs(df) > 1) dif = `<div class="dash-s">Presentado − SII: ${g(df)} €</div>`; }
    } catch { /* sin SII */ }
    conc.push(tarjeta('sii|siiTab|P', 'Conciliación 303 · SII', `<div class="dash-s">${st}</div>${dif}`, claseConc(st))); }
  { let st = nd(), det = '';
    try {
      const mal = [], cal = meses.map((m) => [m, ssMes(emp, m)]).filter(([, x]) => x.cont && x.pag);
      cal.forEach(([m, x]) => { if (Math.abs(x.dif) > 1) mal.push(`<div class="dash-s">${esc(MESES[+m.slice(5) - 1])}: descuadra ${g(x.dif)}</div>`); });
      if (cal.length) { st = mal.length ? ko() : ok(); det = mal.slice(0, 6).join(''); }
    } catch { /* sin mayor */ }
    conc.push(tarjeta('ss|ssTab|con', 'Conciliación Seguridad Social', `<div class="dash-s">${st}</div>${det}`, claseConc(st))); }
  const nMal = conc.filter((c) => c.includes('d-ko')).length;
  // 3) saldos de las cuentas contables a fin del periodo, cruzados con el impuesto presentado
  const neg = (v) => (v === null ? null : r2n(-v));
  const v303 = presM['303'], ssx = ssMes(emp, ym);
  const CTAS = [
    ['4700.01', 'H.P. deudora por IVA · Modelo 303', 'MODELO 303 IVA A COMPENSAR', () => (v303 === null ? null : r2n(v303 < 0 ? -v303 : 0))],
    ['4750.01', 'H.P. acreedora por IVA · Modelo 303', 'MODELO 303 IVA A INGRESAR', () => (v303 === null ? null : r2n(-Math.max(0, v303)))],
    ['4751.01', 'H.P. acreedora por retenciones · modelo 111', 'MODELO 111 RETENCIONES RDTOS DEL TRABAJO Y ACTIV. ECONOMICAS', () => neg(presM['111'])],
    ['4751.02', 'H.P. acreedora por retenciones · modelo 115', 'MODELO 115 RETENCIONES DEL CAPITAL INMOBILIARIO', () => neg(presM['115'])],
    ['4751.04', 'H.P. acreedora por retenciones · modelo 123', 'MODELO 123 RETENCIONES DEL CAPITAL MOBILIARIO', () => neg(presM['123'])],
    ['4760.01', 'Organismos de la Seguridad Social, acreedores', 'SEGURIDAD SOCIAL MES EN CURSO', () => (ssx.cont ? r2n(-ssx.esperado) : null)],
  ];
  const corte = `${ym}-31`;
  const filasC = CTAS.map(([c, nom, mod, fi]) => {
    const mv = movsDe(emp, c); if (!mv.length) return null;
    const saldo = r2n(mv.filter((q) => String(q.fecha) <= corte).reduce((s, q) => s + q.debe - q.haber, 0)), imp = fi(), df = imp === null ? null : r2n(saldo - imp);
    // cada cuenta, en píldora como los impuestos: saldo grande, modelo con el que se concilia y estado (verde cuadra, rojo descuadra, rosa sin declaración)
    const buena = imp !== null && Math.abs(df) <= 1;
    return tarjeta(`ctas|ctaSel|${c}`, `${esc(c)} · ${esc(({ '4700.01': 'IVA a compensar', '4750.01': 'IVA a ingresar', '4751.01': 'Retenciones 111', '4751.02': 'Retenciones 115', '4751.04': 'Retenciones 123', '4760.01': 'Seguridad Social' })[c] || nom)}`, `<div class="dash-v">${g(saldo)}</div><div class="dash-s">${imp === null ? 'Impuesto: –' : `Impuesto ${g(imp)}`}</div><div class="dash-s">${imp === null ? nd('Sin declaración') : buena ? ok('Cuadra') : ko(`Dif. ${g(df)}`)}</div>`, imp === null ? '' : buena ? ' dash-verde' : ' dash-rojo');
  }).filter(Boolean);
  const ctas = filasC.length ? `<div class="dash-g">${filasC.join('')}</div>` : '<p class="hint">Carga el mayor de las cuentas (Cuentas contables) para ver los saldos.</p>';
  // 4) liquidaciones pendientes de presentar: modelos que la empresa ya presentó otras veces y faltan en el periodo
  const modoDe = (m) => { const ps = (e.presentadas || []).filter((p) => p.modelo === m).map((p) => String(ejPer(p).per)); return ps.some((x) => /^\d\d$/.test(x)) ? 'M' : ps.some((x) => /^[1-4]T$/.test(x)) ? 'T' : ''; };
  const pend = [];
  ['111', '115', '123', '303', '349', 'INTRASTAT', '592'].filter(historia).forEach((m) => {
    const modo = modoDe(m); if (!modo) return;
    meses.forEach((x) => { const mo = +x.slice(5), yy = +x.slice(0, 4); if (modo === 'T' && mo % 3) return; if (!casillasMes(idx, m, yy, mo)) pend.push({ mod: m, per: modo === 'T' ? `${mo / 3}T/${yy}` : `${String(mo).padStart(2, '0')}/${yy}`, imp: m === 'INTRASTAT' ? null : hay(calc[m]) ? calc[m] : null }); });
  });
  const siiN = (s) => siiDe(emp, s).flatMap(([, x]) => x.registros).filter((r) => Number(r.ej) === ej && mesesDePre(r.per).some((q) => meses.some((x) => +x.slice(5) === q))).length;
  const siiTxt = [];
  [['E', 'SII emitidas'], ['R', 'SII recibidas']].forEach(([s, n]) => { const c = siiN(s); if (c) siiTxt.push(ok(`${n}: cargado (${c} registros)`)); else if (siiDe(emp, s).length) pend.push({ mod: n, per: `${String(mm).padStart(2, '0')}/${ej}`, imp: null }); });
  // en píldoras como los impuestos: cada liquidación pendiente en rojo; si no falta ninguna, una en verde
  const pendP = pend.map((f) => tarjeta('pres|presTab|PEND', /^\d+$/.test(f.mod) ? 'Modelo ' + f.mod : f.mod, `<div class="dash-v">${g(f.imp)}</div><div class="dash-s">${esc(f.per)}</div><div class="dash-s">${nd('Sin presentar')}</div>`, ' dash-rojo'));
  const liq = pend.length ? `<div class="dash-g">${pendP.join('')}</div>`
    : (e.presentadas || []).length ? `<div class="dash-g">${tarjeta('pres|presTab|PRES', 'Liquidaciones del periodo', `<div class="dash-v">✓</div><div class="dash-s">&nbsp;</div><div class="dash-s">${ok('Todas presentadas')}</div>`, ' dash-verde')}</div>`
      : '<p class="hint">Todavía no hay autoliquidaciones presentadas cargadas (Autoliquidaciones): sin ellas no se sabe qué falta.</p>';
  // 5) tareas de fin de mes (algunas se marcan solas al detectar los datos; todas se pueden marcar a mano)
  const man = ((e.tareasMes || {})[ym]) || {};
  const auto = { libros: !!L, mayor: movsDe(emp, '4760.01').some((q) => String(q.fecha).slice(0, 7) === ym) || Object.values((estado.mayor || {})[emp] || {}).some((q) => String(q.f).slice(0, 7) === ym), nomina: nomR.length > 0, sii: siiN('E') + siiN('R') > 0, alq: !!L && L.some((l) => /^I\.ALQ/.test(l.cod || '')), pres: pend.length === 0 && (e.presentadas || []).length > 0 };
  const tareas = TAREAS_MES.map(([id, txt, f]) => { const a = f ? !!f(auto) : false, v = man[id] === undefined ? a : man[id]; return `<label class="tarea${v ? ' hecha' : ''}"><input type="checkbox" data-tarea="${id}|${ym}"${v ? ' checked' : ''}> ${esc(txt)}${f ? ` <small class="muted">${a ? '· detectado' : '· no detectado'}</small>` : ''}</label>`; }).join('');
  const hechas = TAREAS_MES.filter(([id, , f]) => (man[id] === undefined ? (f ? !!f(auto) : false) : man[id])).length;
  return `<div class="inicio"><h2>Panel · ${esc(emp)}${e.nombre ? ' · ' + esc(e.nombre) : ''}</h2>
    <section class="dsec"><h3>Impuestos del periodo · ${esc(per)}</h3><div class="dash-g">${imps.join('')}</div></section>
    <section class="dsec"><h3>Conciliaciones</h3><div class="conc-resumen ${nMal ? 'd-ko' : 'd-ok'}">${nMal ? `✕ ${nMal} conciliación${nMal > 1 ? 'es' : ''} con descuadre` : '✓ Ninguna conciliación con descuadre'}</div><div class="dash-g">${conc.join('')}</div></section>
    <section class="dsec"><h3>Saldos de las cuentas contables · a fin de ${esc(mesES(ym))}</h3>${ctas}</section>
    <section class="dsec"><h3>Liquidaciones a presentar pendientes</h3>${liq}</section>
    <section class="dsec"><h3>Tareas de fin de mes · ${esc(mesES(ym))} <small class="muted">(${hechas} de ${TAREAS_MES.length})</small></h3><div class="tareas">${tareas}</div></section>
    <p class="hint">Pincha en cualquier recuadro o fila para ir a su pestaña. El periodo se elige arriba.</p></div>`;
}
function vSeguridadSocial() {
  return `<h2>Seguridad Social${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('ss', SS_TABS, S.ssTab, 'data-ss')}${S.ssTab === 'con' ? vConciliacionSS() : S.ssTab === 'nom' ? vNominas('nom') : vNominas('cos')}`;
}
// ---------- Libros agregados SII: libros registro de emitidas y recibidas descargados de la Sede de la AEAT ----------
// ancho de cada columna del libro SII (por nombre de columna; se recuerda en este navegador)
let cwSii = {}; try { cwSii = JSON.parse(localStorage.getItem('cw-sii-v1') || '{}'); } catch {}
const anchoSii = (c) => cwSii[c] || (/nombre|raz/i.test(c) ? 260 : /factura|serie/i.test(c) ? 150 : /fecha/i.test(c) ? 170 : /nif|identificador/i.test(c) ? 120 : 120);
let siiVista = []; // registros que se ven ahora en la tabla (para editarlos)
const SII_TABS = [['imp', 'Importar'], ['E', 'Emitidas'], ['R', 'Recibidas'], ['P', 'Pre-303 desde SII']];
// 303 precumplimentado con las reglas de la AEAT (ejercicio 2026) a partir de los libros SII importados
function vPre303(cab) {
  const E = siiDe(S.empresa, 'E').flatMap(([, x]) => x.registros), R = siiDe(S.empresa, 'R').flatMap(([, x]) => x.registros);
  if (!E.length && !R.length) return `${cab}<div class="warn">No hay libros del SII cargados: usa la pestaña Importar.</div>`;
  const ejs = [...new Set([...E, ...R].map((r) => r.ej).filter(Boolean))].sort();
  const P = S.pre || (S.pre = { ej: String(ejs[ejs.length - 1] || ''), per: '1T', k: '' });
  const c = calcularPre303(E, R, P.ej, P.per);
  const fila = ([k, , cb, cc, t]) => { const f = c.filas[k]; return `<tr class="${P.k === k ? 'sel' : ''}" data-pre="${k}"><td>${cb || ''}${cb && cc ? ' / ' : ''}${cc}</td><td>${esc(t)}</td><td class="r">${cb ? fmt(f.base) : ''}</td><td class="r">${fmt(f.cuota)}</td><td class="r">${f.det.length}</td></tr>`; };
  const bloque = (b, tit, tot) => `<h3>${tit}</h3><table class="t pre303"><tr><th>Casilla</th><th>Concepto</th><th class="r">Base</th><th class="r">Cuota</th><th class="r">Facturas</th></tr>${CASILLAS.filter((x) => x[1] === b).map(fila).join('')}<tr class="nb"><td></td><td>${b === 'dev' ? 'Total cuota devengada (casilla 27)' : 'Total a deducir (casilla 45)'}</td><td></td><td class="r">${fmt(tot)}</td><td></td></tr></table>`;
  const sel = P.k ? c.filas[P.k] : null, def = P.k ? CASILLAS.find((x) => x[0] === P.k) : null;
  const detalle = sel ? `<h3>Facturas de ${esc(def[2] || def[3])}${def[2] && def[3] ? ' / ' + def[3] : ''} · ${esc(def[4])}</h3><div class="scroll"><table class="t"><tr><th>Factura</th><th>NIF</th><th>Nombre</th><th>Tipo</th><th>Periodo</th><th class="r">Base</th><th class="r">Cuota</th><th>Nota</th></tr>${sel.det.slice(0, 500).map((d) => `<tr><td>${esc(d.r.factura)}</td><td>${esc(d.r.nif)}</td><td>${esc(d.r.nombre)}</td><td>${esc(d.r.tipo)}</td><td>${d.r.ej} ${esc(d.r.per)}</td><td class="r">${fmt(d.base)}</td><td class="r">${fmt(d.cuota)}</td><td>${esc(d.nota)}</td></tr>`).join('')}</table></div>` : '<div class="muted">Pulsa una casilla para ver de qué facturas sale.</div>';
  return `${cab}<div class="bar"><select id="preEj">${ejs.map((e) => `<option ${String(e) === String(P.ej) ? 'selected' : ''}>${e}</option>`).join('')}</select>
    <select id="prePer">${PERIODOS.map(([v, t]) => `<option value="${v}" ${v === P.per ? 'selected' : ''}>${t}</option>`).join('')}</select>
    <span class="sp"></span><span class="muted">Reglas de la AEAT «pre-303» 2026 sobre los libros SII · réplica, contrasta con la Sede</span></div>
  ${bloque('dev', 'IVA devengado', c.totDev)}${bloque('ded', 'IVA deducible', c.totDed)}
  <h3>Resultado (casilla 27 − 45)</h3><div class="card"><b>${fmt(c.dif)}</b> <span class="muted">${c.dif >= 0 ? 'a ingresar (antes de otros ajustes)' : 'a compensar o devolver'}</span></div>${detalle}`;
}
const siiDe = (emp, sentido) => Object.entries(estado.sii || {}).filter(([, x]) => x.empresa === emp && (!sentido || x.sentido === sentido));
function vSii() {
  const cab = `<h2>Libros agregados SII${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('sii', SII_TABS, S.siiTab || 'imp', 'data-sii')}`;
  if (!S.empresa) return cab + '<div class="warn">Elige o crea una empresa para cargar sus libros del SII.</div>';
  const tab = S.siiTab || 'imp';
  if (tab === 'imp') {
    const lista = siiDe(S.empresa);
    return `${cab}<div class="bar"><span class="muted">Descarga de la Sede de la AEAT (Consulta de facturas emitidas / recibidas) en Excel o CSV. Se añade a <b>${esc(S.empresa)}</b>; el tipo (emitidas o recibidas) se reconoce por las columnas.</span></div>
    <div id="dropSii" class="drop">Arrastra aquí los .xlsx o .csv del SII o <button class="btn p" id="siiElegir">Elegir archivos</button><input id="siiFile" type="file" accept=".xlsx,.csv" multiple hidden></div>
    <h3>Cargado</h3>${lista.length ? `<table class="t"><tr><th>Libro</th><th>Archivo</th><th class="r">Registros</th><th class="r">Base</th><th class="r">Cuota</th><th></th></tr>
    ${lista.map(([k, x]) => `<tr><td>${x.sentido === 'E' ? 'Emitidas' : 'Recibidas'}</td><td>${esc(x.archivo)}</td><td class="r">${x.registros.length}</td><td class="r">${fmt(r2n(x.registros.filter(vigente).reduce((a, r) => a + r.base, 0)))}</td><td class="r">${fmt(r2n(x.registros.filter(vigente).reduce((a, r) => a + r.cuota, 0)))}</td><td><button class="btn" data-siidel="${esc(k)}">Quitar</button></td></tr>`).join('')}</table>` : '<div class="muted">Nada importado todavía.</div>'}`;
  }
  if (tab === 'P') return vPre303(cab);
  // un registro por factura (si un archivo repite una factura, vale la del último)
  const mapa = new Map();
  for (const [, x] of siiDe(S.empresa, tab)) for (const r of x.registros) mapa.set([r.ej, r.per, r.factura, r.nif].join('|'), r);
  const todos = [...mapa.values()];
  if (!todos.length) return `${cab}<div class="warn">No hay libro de ${tab === 'E' ? 'emitidas' : 'recibidas'} cargado: usa la pestaña Importar.</div>`;
  const F = S.siiF || (S.siiF = { ej: '', per: '', q: '', est: '' });
  const ejs = [...new Set(todos.map((r) => r.ej))].sort(), pers = [...new Set(todos.filter((r) => !F.ej || String(r.ej) === F.ej).map((r) => r.per))].sort();
  const ests = [...new Set(todos.map((r) => r.estado).filter(Boolean))].sort(), q = F.q.toLowerCase().trim();
  const vis = todos.filter((r) => (!F.ej || String(r.ej) === F.ej) && (!F.per || r.per === F.per) && (!F.est || r.estado === F.est)
    && (!q || [r.factura, r.nif, r.nombre, r.tipo].some((s) => String(s).toLowerCase().includes(q))));
  const agg = new Map();
  for (const r of vis.filter(vigente)) { const k = `${r.ej}|${r.per}`; const a = agg.get(k) || { ej: r.ej, per: r.per, n: 0, base: 0, cuota: 0, ded: 0 }; a.n++; a.base += r.base; a.cuota += r.cuota; a.ded += r.deducible; agg.set(k, a); }
  const filasAgg = [...agg.values()].sort((a, b) => a.ej - b.ej || String(a.per).localeCompare(b.per));
  const tot = filasAgg.reduce((a, x) => ({ n: a.n + x.n, base: a.base + x.base, cuota: a.cuota + x.cuota, ded: a.ded + x.ded }), { n: 0, base: 0, cuota: 0, ded: 0 });
  const sel = (id, v, ops, ph) => `<select id="${id}"><option value="">${ph}</option>${ops.map((o) => `<option ${String(o) === v ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
  const conDed = tab === 'R';
  siiVista = vis.slice(0, 1500);
  const cols = []; for (const [, x] of siiDe(S.empresa, tab)) for (const c of x.cols || []) if (!cols.includes(c)) cols.push(c);
  const esFecha = (c) => /^fecha/i.test(c), esNum = (c) => /base|cuota|importe|tipo impositivo|recargo|deducible/i.test(c);
  const valSii = (c, v) => { if (v === undefined) return ''; if (typeof v === 'number') return esFecha(c) && v > 30000 && v < 80000 ? fechaES(new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 86400000).toISOString().slice(0, 10)) : esNum(c) ? fmt(v) : esc(v); const s = String(v); if (esNum(c) && /^-?\d+([.,]\d+)?$/.test(s)) return fmt(parseFloat(s.replace(',','.'))); if (esFecha(c)) { const m = /^(\d{4})-(\d{2})-(\d{2})(.*)$/.exec(s); if (m) return esc(`${m[3]}/${m[2]}/${m[1]}${m[4]}`); } return esc(s); };
  return `${cab}<div class="bar">${sel('siiEj', F.ej, ejs, 'Todos los ejercicios')} ${sel('siiPer', F.per, pers, 'Todos los periodos')} ${sel('siiEst', F.est, ests, 'Todos los estados')}
    <input id="siiQ" type="search" placeholder="Buscar factura, NIF, nombre, tipo" value="${esc(F.q)}" size="30"><span class="sp"></span><span class="muted">${vis.length} registros</span></div>
  <h3>Agregado por periodo (sin anuladas)</h3><div class="scroll"><table class="t"><tr><th>Ejercicio</th><th>Periodo</th><th class="r">Facturas</th><th class="r">Base</th><th class="r">Cuota</th>${conDed ? '<th class="r">Cuota deducible</th>' : ''}</tr>
  ${filasAgg.map((x) => `<tr><td>${x.ej}</td><td>${esc(x.per)}</td><td class="r">${x.n}</td><td class="r">${fmt(r2n(x.base))}</td><td class="r">${fmt(r2n(x.cuota))}</td>${conDed ? `<td class="r">${fmt(r2n(x.ded))}</td>` : ''}</tr>`).join('')}
  <tr class="nb"><td><b>Total</b></td><td></td><td class="r"><b>${tot.n}</b></td><td class="r"><b>${fmt(r2n(tot.base))}</b></td><td class="r"><b>${fmt(r2n(tot.cuota))}</b></td>${conDed ? `<td class="r"><b>${fmt(r2n(tot.ded))}</b></td>` : ''}</tr></table></div>
  <h3>Facturas · todas las columnas con datos (${cols.length}) <small class="muted">· haz clic en una celda para editarla · arrastra el borde de la cabecera para el ancho</small></h3><div class="scroll"><table class="t rsz sii" style="width:${cols.reduce((a, c) => a + anchoSii(c), 0)}px;min-width:0"><colgroup>${cols.map((c) => `<col style="width:${anchoSii(c)}px">`).join('')}</colgroup><tr>${cols.map((c, j) => `<th class="${esNum(c) ? 'r' : ''}" title="${esc(c)}">${esc(c)}<span class="rz" data-sz="${j}"></span></th>`).join('')}</tr>
  ${vis.slice(0, 1500).map((r, n) => `<tr data-n="${n}" class="${vigente(r) ? '' : 'muted'}">${cols.map((c) => `<td class="${esNum(c) ? 'r' : ''}${r.ed && r.ed[c] ? ' edit' : ''}" contenteditable="true" spellcheck="false" data-c="${esc(c)}">${valSii(c, r.raw ? r.raw[c] : undefined)}</td>`).join('')}</tr>`).join('')}</table></div>
  ${vis.length > 1500 ? `<div class="muted">Mostrando 1500 de ${vis.length}; usa los filtros.</div>` : ''}`;
}
// Página Empresa con pestañas: Datos generales · Datos censales · Datos registrales
const EMP_TABS = [['gen', 'Datos generales'], ['cen', 'Datos censales'], ['act', 'Relación de actividades'], ['sit', 'Situación tributaria'], ['soc', 'Socios / partícipes'], ['obl', 'Mis obligaciones'], ['rep', 'Mis representantes'], ['reg', 'Datos registrales'], ['liq', 'Liquidaciones'], ['con', 'Contabilidad'], ['cta', 'Cuentas contables'], ['cc', 'Centros de coste'], ['usr', 'Usuarios'], ['alm', 'Almacenamiento'], ['tem', 'Tipo Empresa'], ['umb', 'Umbrales']];
// Conceptos de la nómina (Excel de costes salariales) que una columna puede coger como importe
const NOMINA_CONCEPTOS = [['dev', 'Total devengado'], ['base', 'Base IRPF'], ['irpf', 'IRPF (retenciones)'], ['ss', 'Seguridad Social descontada al trabajador'], ['totss', 'Total Seguridad Social'], ['liq', 'Líquido a percibir']];
// Cuentas de pago de modelos y Seguridad Social: el pago se hace el mes SIGUIENTE al de la liquidación del impuesto,
// así que el resumen contable de cada mes trae el importe de la liquidación del mes anterior (se puede cambiar por cuenta).
const DESFASE_DEFECTO = { '4750.01': -1, '4751.01': -1, '4751.02': -1, '4751.04': -1, '4760.01': -1 };
// el pago se difiere un mes en las grandes empresas (el pago de diciembre corresponde a noviembre); en una PYME no, salvo que se indique lo contrario
const desfaseDe = (e, cuenta) => { const d = (e.resumenDesfase || {})[cuenta]; return d === undefined ? (e.tipo === 'PYME' ? 0 : (DESFASE_DEFECTO[cuenta] || 0)) : d; };
// «2026-11» con desfase -1 → «2026-10»
function mesDesfasado(sel, d) { const m = /^(\d{4})-(\d{2})$/.exec(sel || ''); if (!m) return ''; const t = (+m[1]) * 12 + (+m[2]) - 1 + d; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; }
// importe de un concepto de la nómina de la empresa seleccionada en el mes de la liquidación (periodo elegido arriba ± desfase); null si no hay nómina cargada
function valorNomina(id, d = 0) {
  const mes = mesDesfasado(S.sel, d);
  if (!id || !S.empresa || !mes) return null;
  const r = (estado.nominas || {})[`${S.empresa}|${mes}`];
  return r ? tot(r, id) : null;
}
const valorNominaTxt = (id, d = 0) => { if (!id) return '<span class="rz0">–</span>'; const v = valorNomina(id, d); return v === null ? '<span class="muted" title="No hay nómina cargada del mes de la liquidación">sin nómina</span>' : `<b>${fmt(v)}</b>`; };// ---- Mayor en PDF y resumen calculado de cada cuenta ----
// impuesto elegido → modelo y casillas de la autoliquidación presentada de donde sale el importe
const IMPUESTO_CASILLA = {
  'IVA devengado (303 · casilla 27)': ['303', ['27']], 'IVA deducible (303 · casilla 45)': ['303', ['45']], 'Resultado IVA (303 · casilla 46)': ['303', ['46']], 'IVA de aduanas (303 · casilla 77)': ['303', ['77']],
  'IRPF · retenciones del trabajo (111 · 03+06)': ['111', ['03', '06']], 'IRPF · retenciones profesionales (111 · 09)': ['111', ['09']],
  'IRPF · retenciones de alquileres (115)': ['115', ['03']], 'IRPF · retenciones de capital mobiliario (123)': ['123', ['09']],
  'Pagos fraccionados del Impuesto sobre Sociedades (202)': ['202', ['34']], 'Operaciones intracomunitarias (349)': ['349', ['02']],
  'Impuesto de envases de plástico (592)': ['592', ['08']], 'Impuesto sobre la producción de energía eléctrica (583)': ['583', ['08']],
};
// mes (puede salirse de 1..12 por el desfase) → [año, mes] reales
function mesReal(ej, mes) { const t = (+ej) * 12 + (mes - 1); return [Math.floor(t / 12), (t % 12) + 1]; }
// de dónde salen los importes de nómina e impuestos de una empresa en un ejercicio
function origenDe(emp, ej) {
  const idx = crearIndice(((estado.empresas[emp] || {}).presentadas) || []);
  return {
    nomina: (mes, id) => { const [y, m] = mesReal(ej, mes); const r = (estado.nominas || {})[`${emp}|${y}-${String(m).padStart(2, '0')}`]; return r ? tot(r, id) : null; },
    impuesto: (nombre, mes) => {
      const [y, m] = mesReal(ej, mes);
      if (nombre === 'Seguridad Social a cargo de la empresa') { const r = (estado.nominas || {})[`${emp}|${y}-${String(m).padStart(2, '0')}`]; return r ? tot(r, 'totss') : null; }
      if (nombre === 'Seguridad Social empresa + trabajador') { const r = (estado.nominas || {})[`${emp}|${y}-${String(m).padStart(2, '0')}`]; return r ? Math.round(((tot(r, 'totss') || 0) + (tot(r, 'ss') || 0)) * 100) / 100 : null; }
      if (nombre === 'Seguridad Social descontada al trabajador') { const r = (estado.nominas || {})[`${emp}|${y}-${String(m).padStart(2, '0')}`]; return r ? tot(r, 'ss') : null; }
      const [modelo, cas] = IMPUESTO_CASILLA[nombre] || []; if (!modelo) return null;
      const c = casillasMes(idx, modelo, y, m); if (!c) return null;
      const v = cas.map((k) => c[k]).filter((x) => x !== undefined); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) * 100) / 100 : null;
    },
  };
}
// movimientos del mayor de una cuenta de una empresa
function movsDe(emp, cuenta) {
  const todos = (estado.mayor || {})[emp] || {}, c = normCuenta(cuenta), out = [];
  for (const [k, m] of Object.entries(todos)) if (m.c === c) out.push({ fecha: m.f, cuenta: m.c, debe: m.d, haber: m.h, asiento: m.a, desc: m.t, centro: m.ce, k, man: !!m.man, ed: m.ed || null });
  return out;
}
const hayMayor = (emp) => Object.keys((estado.mayor || {})[emp] || {}).length;
// ejercicio por defecto del resumen calculado
function ejercicioCalculo(emp) {
  if (S.ctaEj) return +S.ctaEj;
  const ys = new Set(Object.values((estado.mayor || {})[emp] || {}).map((m) => +m.f.slice(0, 4)));
  Object.keys(estado.nominas || {}).filter((k) => k.startsWith(emp + '|')).forEach((k) => ys.add(+k.split('|')[1].slice(0, 4)));
  return ys.size ? Math.max(...ys) : +(S.sel || '').slice(0, 4) || new Date().getFullYear();
}
// tabla con el resumen calculado de una cuenta (por meses, trimestres, año o periodos del 202 según lo elegido) y sus columnas configuradas
const rcAnchos = () => leerAj('anchos-rc', {});
// color de las columnas del resumen por su nombre: diferencias en gris, saldo mes en rosa palo, saldo cuenta en verde y total diferencias en rojo muy suave
// en las cuentas con pago diferido un mes (grandes empresas), las columnas de PAGOS del tipo Debe cogen los movimientos del mes siguiente salvo que se elija otra cosa
const colsConMov = (cols, desf) => cols.map((c) => (c && c.tipo === 'Debe' && c.mov === undefined && desf === -1 && /pago/i.test(c.nom || '') ? { ...c, mov: 'sig' } : c));
const clsColRc = (c) => { if (c.tipo === 'Importe de nómina' || c.tipo === 'Importe de impuesto') return ' col-ext'; /* columnas que traen impuestos, Seguridad Social o nóminas: amarillo */ const n = String(c.nom || ''); if (/total\s+diferencias?/i.test(n)) return ' col-totdif'; if (/^\s*(dif\b|dif\.|diferenc)/i.test(n)) return ' col-dif'; if (/saldo\s+mes/i.test(n)) return ' col-salmes'; if (/saldo\s+cuenta/i.test(n)) return ' col-sal'; return ''; };
function htmlCalculado(emp, x, cols, ej, desf, colores = false, pintar = colores) {
  const clsCol = (c) => (pintar ? clsColRc(c) : '');
  const usadas = cols.map((c, i) => [c, i]).filter(([c]) => c && c.tipo);
  if (!usadas.length) return '';
  const completas = Array.from({ length: 12 }, (_, i) => cols[i] || {});
  const r = calcularCuenta({ movs: movsDe(emp, x.c), cols: colsConMov(completas, desf), ov: ((estado.empresas[emp] || {}).resumenOv || {})[x.c], sigla: emp, ej, desfase: desf, origen: origenDe(emp, ej), origenAnt: (y) => origenDe(emp, y) });
  const tipoPer = ((estado.empresas[emp] || {}).resumenPer || {})[x.c] || 'Meses';
  const filas = agrupar(r.filas, completas, tipoPer);
  const f = (v) => (v === null || v === undefined ? '<span class="rz0">–</span>' : fmt(v));
  const conTotal = tipoPer === 'Meses' || tipoPer === 'Trimestres';
  const ap = usadas.some(([c, i]) => (c.tipo === 'Saldo cuenta' || c.tipo === 'Acumulado') && r.apertura[i]) ? `<div class="muted">Saldo de partida (ejercicios anteriores): ${usadas.filter(([c]) => c.tipo === 'Saldo cuenta' || c.tipo === 'Acumulado').map(([c, i]) => `${esc(c.nom || 'Col. ' + (i + 1))} <b>${fmt(r.apertura[i])}</b>`).join(' · ')}</div>` : '';
  return `<details class="rcalc" open><summary>Resumen calculado · ${esc(x.c)} · ejercicio ${ej} · ${esc(tipoPer.toLowerCase())}</summary>${ap}<div class="scroll"><table class="t${colores ? ' rcres' : ''}">${colores ? `<colgroup><col style="width:${rcAnchos()[x.c + '|p'] || 110}px">${usadas.map(([, i]) => `<col data-rcw="${esc(x.c)}|${i}" style="width:${rcAnchos()[x.c + '|' + i] || 150}px">`).join('')}</colgroup>` : ''}<tr><th>Periodo${colores ? '<span class="rzc" data-rcz="p"></span>' : ''}</th>${usadas.map(([c, i]) => `<th class="r${clsCol(c)}">${esc(c.nom || 'Col. ' + (i + 1))}<small class="sub">${esc(c.tipo)}</small>${colores ? `<span class="rzc" data-rcz="${i}"></span>` : ''}</th>`).join('')}</tr>
    ${filas.map((fl) => `<tr><td>${esc(fl.etiqueta)}</td>${usadas.map(([c, i]) => `<td class="r${clsCol(c)}">${f(fl.vals[i])}</td>`).join('')}</tr>`).join('')}
    ${conTotal ? `<tr class="nb"><td><b>Total / saldo final</b></td>${usadas.map(([, i]) => `<td class="r"><b>${f(r.total[i])}</b></td>`).join('')}</tr>` : ''}</table></div></details>`;
}// el resumen calculado de una cuenta con todos los ejercicios, dentro de su apartado plegable (Empresa › Cuentas contables)
function htmlCalcTodosDet(emp, x, cols, desf) {
  const movs = movsDe(emp, x.c), años = [...new Set([...movs.map((m) => +String(m.fecha).slice(0, 4)), +ejercicioCalculo(emp)])].filter(Boolean).sort((p, q) => p - q);
  const t = htmlCalculadoTodos(emp, x, cols, años, desf);
  return t ? `<details class="rcalc" open><summary>Resumen calculado · ${esc(x.c)} · todos los ejercicios · meses</summary>${t}</details>` : '';
}
// resumen calculado de TODOS los ejercicios en una sola tabla (cada año con su fila de total); columnas de ancho ajustable
function htmlCalculadoTodos(emp, x, cols, años, desf) {
  const clsCol = clsColRc;
  const usadas = cols.map((c, i) => [c, i]).filter(([c]) => c && c.tipo);
  if (!usadas.length) return '';
  const completas = Array.from({ length: 12 }, (_, i) => cols[i] || {});
  const tipoPer = ((estado.empresas[emp] || {}).resumenPer || {})[x.c] || 'Meses';
  const conTotal = tipoPer === 'Meses' || tipoPer === 'Trimestres';
  const f = (v) => (v === null || v === undefined ? '<span class="rz0">–</span>' : fmt(v));
  const anch = rcAnchos();
  let cuerpo = '';
  for (const y of años) {
    const r = calcularCuenta({ movs: movsDe(emp, x.c), cols: colsConMov(completas, desf), ov: ((estado.empresas[emp] || {}).resumenOv || {})[x.c], sigla: emp, ej: y, desfase: desf, origen: origenDe(emp, y), origenAnt: (z) => origenDe(emp, z) });
    const grupos = GRUPOS[tipoPer] || GRUPOS.Meses;
    // solo los periodos con movimientos de la cuenta: los meses vacíos no salen
    const filas = agrupar(r.filas, completas, tipoPer).map((fl, k) => ({ fl, k })).filter(({ k }) => grupos[k][1].some((m) => r.filas[m - 1].hay > 0));
    // las celdas de las columnas de colores se pueden escribir a mano (solo en la vista por meses); vaciar la celda vuelve al valor calculado
    cuerpo += filas.map(({ fl, k }) => { const clave = `${y}-${String(grupos[k][1][0]).padStart(2, '0')}`; return `<tr><td>${esc(fl.etiqueta)} ${y}</td>${usadas.map(([c, i]) => { const cl = clsCol(c); return `<td class="r${cl}"${cl && tipoPer === 'Meses' ? ` contenteditable="true" spellcheck="false" data-rov="${esc(x.c)}|${clave}|${i}"` : ''}>${f(fl.fl ? fl.fl.vals[i] : fl.vals[i])}</td>`; }).join('')}</tr>`; }).join('');
  }
  const hayOv = Object.keys(((estado.empresas[emp] || {}).resumenOv || {})[x.c] || {}).length > 0;
  return `${hayOv ? `<div class="bar noprint"><button class="btn" data-rovreset="${esc(x.c)}">Volver a los valores calculados</button></div>` : ''}<div class="scroll"><table class="t rcres" data-rcc="${esc(x.c)}"><colgroup><col style="width:${anch[x.c + '|p'] || 130}px">${usadas.map(([, i]) => `<col data-rcw="${esc(x.c)}|${i}" style="width:${anch[x.c + '|' + i] || 150}px">`).join('')}</colgroup><tr><th>Periodo<span class="rzc" data-rcz="p"></span></th>${usadas.map(([c, i]) => `<th class="r${clsCol(c)}">${esc(c.nom || 'Col. ' + (i + 1))}<small class="sub">${esc(c.tipo)}</small><span class="rzc" data-rcz="${i}"></span></th>`).join('')}</tr>${cuerpo}</table></div>`;
}
// miniatura del resumen calculado de una cuenta (hasta 5 columnas, los 12 meses y el total) para verlo de un vistazo en la lista
function htmlMini(emp, x, cols, ej, desf) {
  const usadas = cols.map((c, i) => [c, i]).filter(([c]) => c && c.tipo).slice(0, 5);
  if (!usadas.length) return '<div class="mini vacio">Sin resumen</div>';
  const completas = Array.from({ length: 12 }, (_, i) => cols[i] || {});
  const r = calcularCuenta({ movs: movsDe(emp, x.c), cols: colsConMov(completas, desf), ov: ((estado.empresas[emp] || {}).resumenOv || {})[x.c], sigla: emp, ej, desfase: desf, origen: origenDe(emp, ej), origenAnt: (y) => origenDe(emp, y) });
  const f = (v) => (v === null || v === undefined ? '–' : fmt(v));
  const M = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  return `<div class="mini"><table><tr><th></th>${usadas.map(([c, i]) => `<th>${esc((c.nom || 'Col. ' + (i + 1)).slice(0, 11))}</th>`).join('')}</tr>${r.filas.map((fl, k) => `<tr><td>${M[k]}</td>${usadas.map(([, i]) => `<td>${f(fl.vals[i])}</td>`).join('')}</tr>`).join('')}<tr class="nb"><td>Total</td>${usadas.map(([, i]) => `<td>${f(r.total[i])}</td>`).join('')}</tr></table></div>`;
}// Impuestos que se pueden elegir como origen del importe de una columna (se pueden añadir más con «+ Nuevo impuesto…»)
const IMPUESTOS_BASE = ['IVA devengado (303 · casilla 27)', 'IVA deducible (303 · casilla 45)', 'Resultado IVA (303 · casilla 46)', 'IVA de aduanas (303 · casilla 77)', 'IRPF · retenciones del trabajo (111 · 03+06)', 'IRPF · retenciones profesionales (111 · 09)', 'IRPF · retenciones de alquileres (115)', 'IRPF · retenciones de capital mobiliario (123)', 'Impuesto sobre Sociedades (200)', 'Pagos fraccionados del Impuesto sobre Sociedades (202)', 'Operaciones intracomunitarias (349)', 'Impuesto de envases de plástico (592)', 'Impuesto sobre la producción de energía eléctrica (583)', 'Seguridad Social a cargo de la empresa', 'Seguridad Social descontada al trabajador', 'Seguridad Social empresa + trabajador'];
const ROLES_TXT = { admin: 'Administrador: todo, incluidos usuarios y almacenamiento', contable: 'Contable: ve y modifica datos y documentos', consulta: 'Consulta: solo ve y consulta, no modifica nada' };
// Usuarios y roles: los gestiona el servidor (modo «Otro servidor»); aquí solo se administran si eres administrador
async function cargarUsuarios() {
  S.usrMsg = ''; S.usuarios = null; S.roles = null; S.srvLogin = null;
  if (AL.cfg.modo !== 'local') return;
  try {
    const p = await AL.pingLocal(); S.srvLogin = p ? !!p.login : null; S.srvVersion = p ? (p.version || 1) : 0;
    if (p && p.login && AL.sesion()) { S.roles = await AL.rolesLocal(); if (AL.puedeAdministrar()) S.usuarios = await AL.usuariosLocal(); }
  } catch (e) { S.usrMsg = e.message; }
}
const si = (b) => (b ? '✓' : '–');
function vUsuarios() {
  const roles = S.roles || Object.entries(ROLES_TXT).map(([r, t]) => ({ rol: r, descripcion: t.split(': ')[1], escribir: r !== 'consulta', usuarios: r === 'admin', base: true }));
  const tablaRoles = (editable) => `<table class="t"><tr><th>Rol</th><th>Descripción</th><th class="r">Modifica datos</th><th class="r">Administra</th>${editable ? '<th class="noprint"></th>' : ''}</tr>
    ${roles.map((x) => `<tr><td><b>${esc(x.rol)}</b>${x.base ? '' : ' <span class="muted">(propio)</span>'}</td><td>${esc(x.descripcion || '')}</td><td class="r">${si(x.escribir)}</td><td class="r">${si(x.usuarios)}</td>${editable ? `<td class="noprint">${x.base ? '' : `<button class="btn" data-roldel="${esc(x.rol)}">Quitar</button>`}</td>` : ''}</tr>`).join('')}</table>`;
  let cuerpo;
  if (AL.cfg.modo === 'supabase') cuerpo = '<div class="muted">Con Supabase los usuarios se crean en <b>Authentication › Users</b> y su rol se pone en la tabla <b>perfiles</b> (el SQL de la pestaña Almacenamiento la prepara y hace que Supabase aplique los roles).</div>';
  else if (AL.cfg.modo !== 'local') cuerpo = '<div class="muted">Los usuarios y contraseñas necesitan un servidor: elige <b>Otro servidor</b> en la pestaña Almacenamiento. Con los datos solo en este navegador no hay forma segura de proteger el acceso.</div>';
  else if (S.srvVersion === 1) cuerpo = '<div class="warn">El servidor que está en marcha es de una <b>versión anterior</b> y no sabe crear usuarios ni roles. Ejecuta una vez <b>servidor-local\\reiniciar-servidor.bat</b> (lo para y lo vuelve a arrancar) y entra de nuevo en esta pestaña.</div>';
  else if (S.srvLogin === false) cuerpo = `<div class="warn">El servidor todavía <b>no tiene usuarios</b>: cualquiera que llegue a él puede leer y escribir. Crea ahora el <b>primer administrador</b>; después se pedirá usuario y contraseña para entrar.</div>
      <div class="fich"><label class="fld"><span>Usuario</span><input id="paUsuario" autocomplete="off"></label>
       <label class="fld"><span>Contraseña (mínimo 8)</span><input id="paClave" type="password" autocomplete="new-password"></label>
       <label class="fld"><span>Repite la contraseña</span><input id="paClave2" type="password" autocomplete="new-password"></label></div>
      <div class="bar"><button class="btn p" id="paCrear">Crear administrador</button><span class="muted" id="paMsg"></span></div>`;
  else if (S.usrMsg) cuerpo = `<div class="warn">${esc(S.usrMsg)}</div>`;
  else if (!AL.puedeAdministrar()) cuerpo = `<div class="muted">Solo el administrador gestiona los usuarios y los roles. Tu rol: <b>${esc(AL.rolActual() || '—')}</b>.</div>`;
  else {
    const us = S.usuarios || [];
    cuerpo = `<h3>Usuarios</h3><table class="t"><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th class="noprint"></th></tr>
      ${us.map((u) => `<tr><td>${esc(u.usuario)}</td><td>${esc(u.rol)}</td><td>${u.activo ? 'activo' : '<span class="muted">desactivado</span>'}</td><td class="noprint"><button class="btn" data-usredit="${esc(u.usuario)}|${esc(u.rol)}">Cambiar</button> <button class="btn" data-usract="${esc(u.usuario)}|${u.activo ? '0' : '1'}|${esc(u.rol)}">${u.activo ? 'Desactivar' : 'Activar'}</button> <button class="btn peligro" data-usrdel="${esc(u.usuario)}">Quitar</button></td></tr>`).join('')}</table>
      <h3>Crear o cambiar un usuario</h3><div class="fich">
       <label class="fld"><span>Usuario</span><input id="usrNombre" autocomplete="off"></label>
       <label class="fld"><span>Rol</span><select id="usrRol">${roles.map((r) => `<option>${esc(r.rol)}</option>`).join('')}</select></label>
       <label class="fld"><span>Contraseña (mínimo 8; vacía = no cambiarla)</span><input id="usrClave" type="password" autocomplete="new-password"></label></div>
      <div class="bar"><button class="btn p" id="usrGuardar">Guardar usuario</button><span class="muted" id="usrMsg">${esc(S.usrOk || '')}</span></div>
      <h3>Crear un rol nuevo</h3><div class="fich">
       <label class="fld"><span>Nombre del rol</span><input id="rolNombre" placeholder="p. ej. Auxiliar de nóminas"></label>
       <label class="fld"><span>Descripción</span><input id="rolDesc" placeholder="qué hace este rol"></label></div>
      <div class="bar"><label class="ck"><input type="checkbox" id="rolEscribir" checked> Puede modificar datos y documentos</label><label class="ck"><input type="checkbox" id="rolAdmin"> Puede administrar usuarios, roles y almacenamiento</label>
       <button class="btn p" id="rolGuardar">Crear rol</button><span class="muted" id="rolMsg"></span></div>`;
  }
  const mostrarRoles = !(AL.cfg.modo === 'local' && S.srvLogin === false);
  return `<div class="card"><h3 style="margin-top:0">Usuarios y roles</h3>${cuerpo}${mostrarRoles ? `<h3>Roles</h3>${tablaRoles(AL.cfg.modo === 'local' && AL.puedeAdministrar())}` : ''}</div>`;
}const LIQ_PERIODICAS = [['111', 'Retenciones de trabajo y profesionales'], ['115', 'Retenciones de alquileres'], ['123', 'Retenciones de capital mobiliario'], ['303', 'IVA'], ['349', 'Operaciones intracomunitarias'], ['Intrastat', 'Estadística de intercambio de bienes'], ['592', 'Envases de plástico no reutilizables'], ['SII emitidas', 'Libro del SII · facturas emitidas'], ['SII recibidas', 'Libro del SII · facturas recibidas']];
const LIQ_ANUALES = [['200', 'Impuesto sobre Sociedades'], ['190', 'Resumen anual de retenciones'], ['180', 'Resumen anual de alquileres'], ['193', 'Resumen anual de capital mobiliario'], ['232', 'Operaciones con personas o entidades vinculadas']];
const LIQ_202 = [['1P', 'Primer pago · abril'], ['2P', 'Segundo pago · octubre'], ['3P', 'Tercer pago · diciembre']];
function vEmpresaPag() {
  const e = estado.empresas[S.empresa] || {};
  const campo = (k, t, ph, tipo) => `<label class="fld"><span>${t}</span><input ${tipo ? `type="${tipo}"` : ''} data-st="emp" data-k="${k}" value="${esc(e[k] || '')}" placeholder="${ph || ''}"></label>`;
  const lista = (k, t, ops) => `<label class="fld"><span>${t}</span><select data-st="emp" data-k="${k}"><option value="">— elegir —</option>${ops.map((o) => `<option ${e[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`;
  const nota = '<div class="muted">Se guarda al salir del campo.</div>';
  // Crear empresa: botón siempre visible; el formulario se abre solo si aún no hay ninguna empresa
  const formNueva = `<div class="card noprint"><h3 style="margin-top:0">Crear empresa</h3><div class="fich">
      <label class="fld"><span>Código (siglas, p. ej. HER; el de los archivos D365)</span><input id="neCodigo" maxlength="8" placeholder="HER" style="text-transform:uppercase"></label>
      <label class="fld"><span>Razón social</span><input id="neNombre" placeholder="HEROGRA FERTILIZANTES S.A."></label>
      <label class="fld"><span>CIF / VAT</span><input id="neNif" placeholder="A18341404"></label>
      <label class="fld"><span>Tipo de empresa</span><select id="neTipo"><option value="">— elegir —</option><option>PYME</option><option>Gran empresa</option></select></label>
      <label class="fld"><span>Cuenta bancaria (IBAN)</span><input id="neIban" placeholder="ES00 0000 0000 0000 0000 0000"></label>
      <div class="fld"><span>Logo</span><div class="logo" id="neLogoVista">${S.neLogo ? `<img src="${S.neLogo}" alt="Logo">` : '<em>Sin logo</em>'}</div>
       <div><label class="btn" for="neLogo">Subir logo</label><input id="neLogo" type="file" accept="image/*" hidden></div></div></div>
      <div class="bar"><button class="btn p" id="neCrear">Crear</button>${Object.keys(estado.empresas).length ? '<button class="btn" id="neCancelar">Cancelar</button>' : ''}<span class="muted" id="neMsg"></span></div></div>`;
  const nueva = (S.crearEmpresa || !Object.keys(estado.empresas).length) ? formNueva : '';
  const cab = S.vista === 'ctas' ? `<h2>Cuentas contables${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>` : `<h2>Empresa${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('empresa', EMP_TABS, S.empTab, 'data-emp')}<div class="bar noprint"><button class="btn p" id="neAbrir">+ Crear empresa</button>${S.empresa ? `<button class="btn peligro" id="neBorrar">Borrar empresa ${esc(S.empresa)}</button>` : ''}</div>${nueva}`;
  if (S.empTab === 'tem') return `<h2>Empresa${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('empresa', EMP_TABS, S.empTab, 'data-emp')}${vTipoEmpresa()}`;
  if (S.empTab === 'umb') return `<h2>Empresa${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('empresa', EMP_TABS, S.empTab, 'data-emp')}${vUmbrales()}`;
  if (S.empTab === 'usr') return `<h2>Empresa${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('empresa', EMP_TABS, S.empTab, 'data-emp')}${vUsuarios()}`;
  // Almacenamiento: dónde se guardan los datos y documentos de toda la aplicación (no depende de la empresa elegida)
  if (S.empTab === 'alm') return `<h2>Empresa${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('empresa', EMP_TABS, S.empTab, 'data-emp')}${vAlmacenamiento()}`;
  if (S.empTab === 'cc') {
    const lista = e.centros || centrosPorDefecto(S.empresa);
    return `${cab}<div class="card cens-aeat"><h3 style="margin-top:0">Centros de coste de las nóminas</h3>
      <div class="muted noprint">Cada centro de trabajo de la empresa y su centro de coste (dimensión) en D365. Es la lista de «CENTRO COSTES POR EMPRESA»; las nóminas la usan para poner el código a cada columna del Excel.</div>
      <div class="cens-wrap"><table class="dash-tab cens-liq cens-cc" style="margin-top:8px"><tr><th>Centro de trabajo</th><th>Centro de coste (código)</th><th class="noprint"></th></tr>
      ${lista.map((c, i) => `<tr><td><input data-cc="${i}|n" value="${esc(c.n)}" size="36"></td><td><input data-cc="${i}|cod" value="${esc(c.cod)}" size="14"></td><td class="noprint"><button class="btn" data-ccdel="${i}">Quitar</button></td></tr>`).join('')}
      ${lista.length ? '' : '<tr><td colspan="3" class="muted">Esta empresa no tiene centros de coste en la lista. Añade el primero.</td></tr>'}</table></div>
      <div class="bar noprint" style="margin-top:8px"><button class="btn p" id="ccAdd">Añadir centro</button>${e.centros ? '<button class="btn" id="ccReset">Volver a la lista original</button>' : '<span class="muted">Lista original sin modificar.</span>'}</div></div>`;
  }
  if (S.empTab === 'cta') {
    const sel = e.ctas || {}, extra_ = e.ctasExtra || [];
    // Solo las cuentas indicadas por el usuario (D365 FO) más las que añada a mano
    const todas = [...CUENTAS_D365, ...extra_.map((x) => ({ ...x, propia: true }))];
    const nSel = todas.filter((x) => sel[x.c]).length;
    const TIPOS =['', 'Debe', 'Haber', 'Suma', 'Resta', 'Saldo cuenta', 'Acumulado', 'Importe de impuesto', 'Importe de nómina', 'Fórmula del mes'];
    const IMPUESTOS = [...new Set([...IMPUESTOS_BASE, ...(e.impuestos || []).map((t) => t.nombre || t)])];
    // Resumen contable de la cuenta: hasta 12 columnas (siglas de los asientos, tipo y cómo se forma)
    const resumen = (x) => {
      const rc = (e.resumen || {})[x.c] || [];
      const col = (i) => rc[i] || {};
      const desf = desfaseDe(e, x.c);
      const fila = (campo, t, f) => `<div class="rcl">${t}<span class="rclz" data-rcgz="rclw" title="Arrastra para cambiar el ancho de los enunciados"></span></div>${Array.from({ length: 12 }, (_, i) => `<div>${f(i, col(i)[campo] || '')}</div>`).join('')}`;
      return `<details class="rc" open><summary>Resumen contable · ${esc(x.c)}</summary><div class="rcg">
        <div><select data-rp="${esc(x.c)}" title="Periodos del resumen">${Object.keys(PERIODOS_RC).map((k) => `<option ${((e.resumenPer || {})[x.c] || '') === k ? 'selected' : ''}>${k}</option>`).join('')}</select></div>${Array.from({ length: 12 }, (_, i) => `<div class="rch">Col. ${i + 1}<span class="rclz" data-rcgz="rcw" title="Arrastra para cambiar el ancho de las columnas"></span></div>`).join('')}
        ${fila('nom', 'Nombre de la columna', (i, v) => `<input data-rc="${esc(x.c)}|${i}|nom" value="${esc(v)}" class="rcn">`)}
        ${fila('sig', 'Siglas de los asientos', (i, v) => `<input data-rc="${esc(x.c)}|${i}|sig" value="${esc(v)}">`)}
        ${fila('tipo', 'Va al / Operación', (i, v) => `<select data-rc="${esc(x.c)}|${i}|tipo">${TIPOS.map((t) => `<option value="${t}" ${v === t ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
        ${fila('mov', 'Mes de los movimientos', (i) => { const ef = colsConMov([col(i)], desf)[0].mov || ''; return `<select data-rc="${esc(x.c)}|${i}|mov"><option value="" ${!ef ? 'selected' : ''}>el mismo mes</option><option value="sig" ${ef === 'sig' ? 'selected' : ''}>el mes siguiente</option></select>`; })}
        ${fila('nomi', 'Nómina que aporta el importe', (i, v) => `<select data-rc="${esc(x.c)}|${i}|nomi"><option value=""></option>${NOMINA_CONCEPTOS.map(([id, t]) => `<option value="${id}" ${v === id ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`)}
        <div class="rcl">Importe de la nómina (mes de la liquidación)</div>${Array.from({ length: 12 }, (_, i) => `<div class="rcv" data-rcv="${esc(x.c)}|${i}">${valorNominaTxt(col(i).nomi, desf)}</div>`).join('')}
        ${fila('imp', 'Impuesto que aporta el importe', (i, v) => `<select data-rc="${esc(x.c)}|${i}|imp"><option value=""></option>${(v && !IMPUESTOS.includes(v) ? [...IMPUESTOS, v] : IMPUESTOS).map((t) => `<option ${v === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}<option value="__nuevo__">+ Nuevo impuesto…</option></select>`)}
        ${fila('form', 'Cómo se calcula (fórmula del mes / saldo / acumulado)', (i, v) => `<input data-rc="${esc(x.c)}|${i}|form" value="${esc(v)}" class="${['Saldo cuenta', 'Acumulado', 'Fórmula del mes'].includes(col(i).tipo) ? 'calc' : ''}">`)}
      </div><div class="rcper" data-rpl="${esc(x.c)}">${esc(PERIODOS_RC[(e.resumenPer || {})[x.c] || ''] || '')}</div>
      <div class="rcdes">Mes del importe: <select data-rd="${esc(x.c)}"><option value="0" ${desf === 0 ? 'selected' : ''}>el de la liquidación del mismo mes</option><option value="-1" ${desf === -1 ? 'selected' : ''}>el de la liquidación del mes anterior (el pago se hace al mes siguiente)</option></select>
       <span class="muted" data-rdl="${esc(x.c)}">${mesDesfasado(S.sel, desf) ? `· para ${esc(periodoES(S.sel))} se toma ${esc(mesES(mesDesfasado(S.sel, desf)))}` : ''}</span></div>${S.empresa ? htmlCalcTodosDet(S.empresa, x, rc, desf) : ''}</details>`;
    };
    const lab = (x) => `<div class="ctaBlk" data-txt="${esc((x.c + ' ' + x.n).toLowerCase())}"><div class="ctaTop"><label class="cta"><input type="checkbox" data-cta="${esc(x.c)}" ${sel[x.c] ? 'checked' : ''}> <b>${esc(x.c)}</b> ${esc(x.n)}${x.propia ? ' <em>(propia)</em>' : ''}</label></div>${resumen(x)}</div>`;
    const grupos = `<details class="grp" open><summary><b>Cuentas D365 FO</b> <span class="muted">· <span data-gcount="d">${nSel}</span> de ${todas.length} marcadas</span></summary><div class="ctas">${todas.map(lab).join('')}</div></details>`;
    const ejCalc = ejercicioCalculo(S.empresa), añosCalc = [...new Set([ejCalc, new Date().getFullYear(), ...Object.values((estado.mayor || {})[S.empresa] || {}).map((m) => +m.f.slice(0, 4))])].sort();
    const barraMayor = `<div class="bar noprint"><button class="btn p" id="mayorElegir">Importar mayor (PDF de D365)</button><input id="mayorFile" type="file" accept="application/pdf" multiple hidden>
      Ejercicio del resumen <select id="ctaEj">${añosCalc.map((a) => `<option ${a === ejCalc ? 'selected' : ''}>${a}</option>`).join('')}</select>
      <span class="muted"><b>${S.empresa ? hayMayor(S.empresa) : 0}</b> movimientos del mayor cargados${S.mayorMsg ? ' · ' + esc(S.mayorMsg) : ''}</span>${S.empresa && hayMayor(S.empresa) ? '<button class="btn peligro" id="mayorBorrar">Quitar el mayor de esta empresa</button>' : ''}</div>`;
    // bloque «Cuentas contables» del menú (diseño de ContaGestión): cada cuenta marcada en Empresa es una pestaña con cabecera, totales, extracto y resumen
    if (S.vista === 'ctas') {
      const marcadas = todas.filter((x) => sel[x.c]);
      if (!marcadas.length) return `${cab}<div class="warn">Marca cuentas en Empresa › Cuentas contables y aparecerán aquí como pestañas, con su extracto y su resumen.</div>`;
      const x = marcadas.find((m) => m.c === S.ctaSel) || marcadas[0]; S.ctaSel = x.c;
      const rev = ((e.ctaRev ||= {})[x.c] ||= { balance: null, marks: {} });
      const movs = movsDe(S.empresa, x.c).sort((p, q) => String(p.fecha).localeCompare(String(q.fecha)));
      const todoExt = S.ctaAmb !== 'ej';
      const previo = todoExt ? [] : movs.filter((m) => +String(m.fecha).slice(0, 4) < +ejCalc), delEj = todoExt ? movs : movs.filter((m) => +String(m.fecha).slice(0, 4) === +ejCalc);
      const saldoIni = r2n(previo.reduce((p, m) => p + m.debe - m.haber, 0));
      let saldo = saldoIni;
      const cx = (m, campo, v, cls = '') => `<td class="${cls}${m.ed && m.ed[campo] ? ' edit' : ''}" contenteditable="true" spellcheck="false" data-exk="${esc(m.k)}" data-exc="${campo}">${v}</td>`;
      const filasEx = delEj.slice(0, 1500).map((m) => { saldo = r2n(saldo + m.debe - m.haber); const mk = rev.marks[m.k] || '';
        return `<tr class="${mk === 'Sí' ? 'cf-ok' : mk === 'No' ? 'cf-ko' : ''}">${cx(m, 'f', esc(fechaES(m.fecha)))}${cx(m, 'a', esc(m.asiento || ''))}${cx(m, 't', esc(m.desc || ''))}${cx(m, 'd', m.debe ? fmt(m.debe) : '', 'r')}${cx(m, 'h', m.haber ? fmt(m.haber) : '', 'r')}<td class="r" style="color:${saldo < 0 ? '#a32b2b' : 'inherit'}">${fmt(saldo)}</td><td class="noprint"><input type="checkbox" data-excomp="${esc(m.k)}" data-cv="Sí" ${mk === 'Sí' ? 'checked' : ''} title="Conciliada (fila en gris)"> <input type="checkbox" data-excomp="${esc(m.k)}" data-cv="No" ${mk === 'No' ? 'checked' : ''} title="Excepción (fila en rojo suave)"> ${m.man ? `<button class="btn" data-exdel="${esc(m.k)}" title="Quitar este asiento manual">✖</button>` : ''}</td></tr>`; }).join('');
      const tD = r2n(delEj.reduce((p, m) => p + m.debe, 0)), tH = r2n(delEj.reduce((p, m) => p + m.haber, 0)), saldoFin = r2n(saldoIni + tD - tH);
      const nCom = delEj.filter((m) => rev.marks[m.k] === 'Sí').length, nExc = delEj.filter((m) => rev.marks[m.k] === 'No').length, nPen = delEj.length - nCom - nExc;
      const cob = delEj.length ? (nCom + nExc) / delEj.length : 0, circ = 2 * Math.PI * 26, arco = cob * circ, cobPct = Math.round(cob * 1000) / 10;
      const bal = rev.balance, dif = bal === null || bal === undefined ? null : r2n(saldoFin - bal);
      const kp = (tit, val, col, extra = '') => `<div class="xc-k" style="border-top-color:${col}"><div class="xc-kt">${tit}</div><div class="xc-kv">${val}</div>${extra}</div>`;
      const banner = `<div class="xc-cab"><div class="xc-top"><div class="xc-ruta">Cuentas contables › Extracto · ${esc(normCuenta(x.c))} · ${esc(S.empresa)}${e.nombre ? ' · ' + esc(e.nombre) : ''}${e.nif ? ' · ' + esc(e.nif) : ''}</div>
        <div class="xc-fila"><div class="xc-izq"><div class="xc-tit">Extracto de cuenta contable</div><div class="xc-sub">Formato auditoría · papel de trabajo: movimientos, saldo acumulado y controles de revisión</div>
          <div class="xc-sel"><span class="xc-p">${esc(normCuenta(x.c))} ${esc(x.n)}</span><span class="xc-p">Ejercicio del resumen <b>${ejCalc}</b></span><span class="xc-p">Extracto <select id="ctaAmb"><option value="todo" ${todoExt ? 'selected' : ''}>Todos los ejercicios</option><option value="ej" ${todoExt ? '' : 'selected'}>Solo ${ejCalc}</option></select></span><span class="xc-p">Saldo según balance <input class="xc-balin" id="ctaBal" inputmode="decimal" value="${bal === null || bal === undefined ? '' : fmt(bal)}" placeholder="-"></span></div></div>
          <div class="xc-rev"><svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label="Cobertura de la revisión ${cobPct} por ciento"><circle cx="32" cy="32" r="26" fill="none" stroke="rgba(255,255,255,.28)" stroke-width="7"/><circle cx="32" cy="32" r="26" fill="none" stroke="#7be0b4" stroke-width="7" stroke-linecap="round" stroke-dasharray="${arco.toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle" fill="#fff" font-size="13">${cobPct} %</text></svg>
          <div class="xc-rt"><b>Revisión</b><div>${nCom} de ${delEj.length} comprobadas</div><div>${nPen} pendientes</div><div>${nExc} con excepción</div></div></div></div></div>
        <div class="xc-kg">${kp('Saldo inicial', fmt(saldoIni), '#98a2b3')}${kp('Total debe', `<span style="color:#1d4ed8">${fmt(tD)}</span>`, '#2f6df0')}${kp('Total haber', `<span style="color:#5b3fd0">${fmt(tH)}</span>`, '#7a5af8')}${kp('Saldo final calculado', `<span style="color:#17703a">${fmt(saldoFin)}</span>`, '#19b36b')}${kp('Frente al balance', dif === null ? '-' : `<span style="color:${dif === 0 ? '#17703a' : '#a32b2b'}">${fmt(dif)}</span>`, dif === 0 ? '#19b36b' : '#e0334c', dif === null ? '' : `<span class="xc-est ${dif === 0 ? 'ok' : 'ko'}">${dif === 0 ? 'Cuadra' : 'Revisar diferencia'}</span>`)}</div></div>`;
      const filaAdd = `<div class="filtros noprint"><input type="date" id="exF" value="${ejCalc}-01-01" title="Fecha"><input id="exA" placeholder="Asiento" size="10"><input id="exT" placeholder="Descripción" size="24"><input id="exD" placeholder="Debe" size="9"><input id="exH" placeholder="Haber" size="9"><button class="btn p" id="exAdd">Registrar asiento</button></div>`;
      const extracto = `<h3 style="margin-top:0">Extracto Contable · ${esc(normCuenta(x.c))} ${esc(x.n)}</h3><div class="scroll"><table class="t rcres" data-rck="ext"><colgroup>${[100, 120, 280, 120, 120, 130, 110].map((w, i) => `<col data-rcw="ext|${i}" style="width:${rcAnchos()['ext|' + i] || w}px">`).join('')}</colgroup><tr>${[['Fecha', ''], ['Asiento', ''], ['Descripción', ''], ['Debe', 'r'], ['Haber', 'r'], ['Saldo', 'r'], ['✓ / ✗', 'noprint']].map(([t, c], i) => `<th class="${c}">${t}<span class="rzc" data-rcz="${i}"></span></th>`).join('')}</tr>${previo.length ? `<tr><td colspan="5" class="muted">Saldo anterior (ejercicios previos)</td><td class="r">${fmt(saldoIni)}</td><td class="noprint"></td></tr>` : ''}${filasEx}</table></div>${filaAdd}`;
      const añosRes = [...new Set([...movs.map((m) => +String(m.fecha).slice(0, 4)), +ejCalc])].filter(Boolean).sort((p, q) => p - q); // todos los ejercicios con movimientos
      const resumenCalc = htmlCalculadoTodos(S.empresa, x, (e.resumen || {})[x.c] || [], añosRes, desfaseDe(e, x.c)) || '<div class="muted">Esta cuenta aún no tiene columnas en su resumen contable. Configúralas en Empresa › Cuentas contables.</div>';
      const barraImp = `<div class="bar noprint"><button class="btn" id="movJsonElegir">Importar movimientos (.json)</button><input id="movJson" type="file" accept=".json,application/json" hidden><span class="muted">Movimientos de cuentas sacados de ContaGestión; no se duplican si ya están.</span><button class="btn" id="ctaCopiar" title="Copia las columnas, siglas, fórmulas y periodos de esta cuenta a las que aún no tienen resumen">Copiar el resumen de ${esc(normCuenta(x.c))} a las demás cuentas</button></div>`;
      return `${cab}${barraMayor}${barraImp}${pestañas('ctas', marcadas.map((m) => [m.c, normCuenta(m.c)]), x.c, 'data-ctap')}${banner}<div class="ctasplit"><div class="ctasext">${extracto}</div><div class="ctasdiv noprint" title="Arrastra a izquierda o derecha para repartir el ancho entre el extracto y el resumen"></div><div class="ctasres"><h3 style="margin-top:0">Resumen por periodo · ${esc(normCuenta(x.c))} ${esc(x.n)}</h3>${resumenCalc}<div class="muted">Sale de lo que configuras en Empresa › Cuentas contables › Resumen contable y suma los asientos del extracto.</div></div></div>`;
    }
    return `${cab}<div class="card">${barraMayor}<div class="bar noprint"><input type="search" id="ctaBuscar" placeholder="Buscar cuenta por número o nombre…" size="36">
      <button class="btn" id="ctaMarcar">Marcar visibles</button><button class="btn" id="ctaDesmarcar">Desmarcar visibles</button>
      <span class="muted"><b id="ctaTotal">${nSel}</b> cuentas seleccionadas para ${esc(S.empresa || 'la empresa')}</span></div>
      <div class="bar noprint">Añadir cuenta propia: <input id="ctaNum" placeholder="Nº (p. ej. 4730.06)" size="16"> <input id="ctaNom" placeholder="Nombre" size="34"> <button class="btn p" id="ctaAdd">Añadir</button></div>
      ${grupos}<div class="muted">Marca las cuentas que aparecerán en esta empresa. Se guarda al marcar.</div></div>`;
  }
  if (S.empTab === 'con') return `${cab}<div class="card"><h3 style="margin-top:0">Datos contables</h3><div class="fich">
    ${lista('plan', 'Plan contable', ['PGC general', 'PGC PYMES', 'PGC abreviado'])}${lista('erp', 'ERP', ['Dynamics 365 Finance & Operations (D365 FO)', 'Dynamics 365 Business Central (D365 BC)', 'Otro'])}
    ${campo('ejIni', 'Inicio del ejercicio', '', 'date')}${campo('ejFin', 'Fin del ejercicio', '', 'date')}
    ${lista('nivelCuentas', 'Nivel de desglose de las cuentas', ['Grupo (1 dígito)', 'Subgrupo (2 dígitos)', 'Cuenta (3 dígitos)', 'Subcuenta (4 dígitos)', '5 dígitos', '6 dígitos', '7 dígitos', '8 dígitos', '9 dígitos', '10 dígitos'])}${campo('longCuenta', 'Longitud total de la cuenta', 'p. ej. 8')}
    ${campo('estructuraCuenta', 'Estructura por niveles', 'p. ej. 4 + 4 (subcuenta + auxiliar)')}${campo('moneda', 'Moneda', 'EUR')}
    ${campo('diario', 'Diario de IVA / asientos', 'p. ej. VENTAS, COMPRAS')}${campo('numAsiento', 'Formato de nº de asiento', 'p. ej. HER-0000001')}
   </div></div>
   <div class="card"><h3 style="margin-top:0">Cuentas habituales</h3><div class="fich">
    ${campo('c477', 'IVA repercutido', '4770.00')}${campo('c472', 'IVA soportado', '4720.00')}
    ${campo('c4700', 'H.P. deudora por IVA', '4700.01')}${campo('c4750', 'H.P. acreedora por IVA', '4750.01')}
    ${campo('c4751', 'H.P. acreedora por retenciones practicadas', '4751.01')}${campo('c473', 'H.P. retenciones y pagos a cuenta', '4730.01')}
    ${campo('c4752', 'H.P. acreedora por impuesto sobre sociedades', '4752.01')}${campo('c4709', 'H.P. deudora por devolución de impuestos', '4709.01')}
    ${campo('c4650', 'Remuneraciones pendientes de pago', '4650.1')}${campo('c4760', 'Organismos de la Seguridad Social, acreedores', '4760.01')}
    ${campo('c6400', 'Sueldos y salarios', '6400.01')}${campo('c6420', 'Seguridad Social a cargo de la empresa', '6420.01')}
    ${campo('c6310', 'Otros tributos', '6310.00')}${campo('c430', 'Clientes', '430')}${campo('c400', 'Proveedores', '400')}${campo('c572', 'Bancos', '572')}
   </div>${nota}</div>`;
  if (S.empTab === 'liq') {
    const ej = +(/^(\d{4})/.exec(S.sel) || [])[1] || new Date().getFullYear();
    const sel = (k, ops, def) => `<select data-st="emp" data-k="liq_${k}">${ops.map((o) => `<option ${(e['liq_' + k] || def) === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
    const fila = (id, t, ops, def, extra = '') => `<tr><td><b>Modelo ${id}</b></td><td>${t}</td><td>${sel(id, ops, def)}${extra}</td></tr>`;
    // «Solo si hay datos»: el modelo 123 se presenta únicamente en los periodos en que haya rentas (dividendos, intereses…)
    let estado123 = '';
    if (e.liq_123 === 'Solo si hay datos') {
      let r = null; try { if (S.empresa && S.sel) r = calcular123(datos().lineas); } catch { r = null; }
      estado123 = `<div class="muted">${r === null ? 'Carga los libros del periodo para comprobarlo.' : r.n > 0 ? `<b>${esc(periodoES(S.sel))}: hay datos</b> (${r.n} perceptor${r.n === 1 ? '' : 'es'}, retenciones ${fmt(r.ret)}) → <b>se presenta</b>.` : `<b>${esc(periodoES(S.sel))}: no hay datos</b> → no se presenta.`}</div>`;
    }
    return `${cab}
    <div class="card cens-aeat"><h3 style="margin-top:0">Periódicas · mensual o trimestral</h3><div class="cens-wrap"><table class="dash-tab cens-liq"><tr><th>Modelo</th><th>Concepto</th><th>Se presenta</th></tr>
     ${LIQ_PERIODICAS.map(([i, t]) => (i === '123' ? fila(i, t, ['No presenta', 'Mensual', 'Trimestral', 'Solo si hay datos'], 'No presenta', estado123) : fila(i, t, ['No presenta', 'Mensual', 'Trimestral'], 'No presenta'))).join('')}</table></div></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Anuales</h3><div class="cens-wrap"><table class="dash-tab cens-liq"><tr><th>Modelo</th><th>Concepto</th><th>Se presenta</th></tr>
     ${LIQ_ANUALES.map(([i, t]) => fila(i, t, ['No presenta', 'Anual'], 'No presenta')).join('')}</table></div></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Modelo 202 · pagos fraccionados</h3><div class="cens-wrap"><table class="dash-tab cens-liq"><tr><th>Pago</th><th>Periodo</th><th>Se presenta</th></tr>
     ${LIQ_202.map(([i, t]) => `<tr><td><b>${i}</b></td><td>${t}</td><td>${sel('202_' + i, ['No presenta', 'Presenta'], 'No presenta')}</td></tr>`).join('')}</table></div></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Modelo 583 · impuesto sobre el valor de la producción de energía eléctrica</h3><div class="cens-wrap"><table class="dash-tab cens-liq"><tr><th>Periodo</th><th>Cuándo</th><th>Se presenta</th></tr>
     <tr><td><b>3T/${ej}</b></td><td>Tercer trimestre del ejercicio (pago de noviembre)</td><td>${sel('583_3T', ['No presenta', 'Presenta'], 'No presenta')}</td></tr>
     <tr><td><b>0A/${ej - 1}</b></td><td>Anual del ejercicio anterior, para quien no supera los 500.000 € de importe (se presenta en noviembre, el mismo mes que el 3T)</td><td>${sel('583_0A', ['No presenta', 'Presenta'], 'No presenta')}</td></tr></table></div></div>
    ${nota}`;
  }
  if (['act', 'sit', 'soc', 'obl', 'rep'].includes(S.empTab)) return `${cab}${vCensoAeat(e, S.empTab)}`;
  if (S.empTab === 'cen') return `${cab}<div class="card cens-aeat"><h3 style="margin-top:0">${TIT_AEAT.censo} · consulta de la AEAT${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3>${DROP_AEAT}${vCensoTabla(e)}${nota}</div>`;
  if (S.empTab === 'reg') return `${cab}<div class="card"><div class="fich">
    ${campo('regMercantil', 'Registro Mercantil de', 'Provincia')}${campo('fConst', 'Fecha de constitución', '', 'date')}
    ${campo('tomo', 'Tomo')}${campo('libro', 'Libro')}${campo('folio', 'Folio')}${campo('hoja', 'Hoja')}${campo('inscripcion', 'Inscripción')}
    ${campo('notario', 'Notario de la escritura')}${campo('protocolo', 'Nº de protocolo')}
    ${campo('capital', 'Capital social (€)')}${campo('formaJuridica', 'Forma jurídica', 'S.A., S.L.…')}
    ${campo('administrador', 'Administrador / órgano de administración')}${campo('lei', 'Código LEI')}
    ${campo('objeto', 'Objeto social (resumen)')}
   </div>${nota}</div>`;
  return `${cab}
  <div class="card"><h3 style="margin-top:0">Datos de la empresa</h3>
   <div class="fich">
    ${campo('nombre', 'Razón social')}${campo('nif', 'CIF / VAT', 'A12345678 · ESA12345678')}
    ${campo('direccion', 'Dirección', 'Calle, nº, CP, localidad, provincia')}
    <label class="fld"><span>Tipo de empresa</span><select data-st="emp" data-k="tipo"><option value="">— elegir —</option>${['PYME', 'Gran empresa'].map((t) => `<option ${e.tipo === t ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    ${campo('iban', 'Cuenta bancaria (IBAN)', 'ES00 0000 0000 0000 0000 0000')}
    ${campo('siglas', 'Siglas para asientos', 'p. ej. HER')}
    ${campo('contacto', 'Persona de contacto')}${campo('telefono', 'Teléfono')}
    <div class="fld"><span>Logo</span><div class="logo">${e.logo ? `<img src="${e.logo}" alt="Logo">` : '<em>Sin logo</em>'}</div>
     <div><label class="btn" for="logoF">${e.logo ? 'Cambiar' : 'Subir logo'}</label><input id="logoF" type="file" accept="image/*" hidden>${e.logo ? ' <button class="btn" id="logoQ">Quitar</button>' : ''}</div></div>
   </div>
   <div class="muted">Razón social, CIF/VAT, contacto y teléfono se usan en la cabecera de los modelos. Se guarda al salir del campo.</div></div>`;
}
const MODELOS = [['111', 'Modelo 111'], ['115', 'Modelo 115'], ['123', 'Modelo 123'], ['303', 'Modelo 303'], ['349', 'Modelo 349']];

// Barra de pestañas con línea azul deslizante
const pestañas = (grupo, items, activo, attr) => `<div class="tb" data-grupo="${grupo}">${items.map(([id, t, n]) =>
  `<a ${attr}="${id}" class="${id === activo ? 'on' : ''}">${t}${n ? `<span class="n">${n}</span>` : ''}</a>`).join('')}<span class="ln"></span></div>`;

function vLibrosPag(d) {
  const nAv = d.avisos.length;
  return `${tabsLibros(nAv)}${S.libro === 'A' ? vAvisos(d) : vLibros(d)}`;
}
// Pestañas del bloque Libros de IVA (Importar es una más)
function tabsLibros(nAv) {
  const act = S.vista === 'importar' ? 'I' : S.libro;
  return `<h2>Libros de IVA</h2>${pestañas('libros', [['I', 'Importar'], ['R', 'Repercutidos'], ['S', 'Soportados'], ['A', 'Avisos', nAv || '']], act, 'data-lib')}`;
}
// Resumen anual por meses de cada modelo
function vResumenes() {
  const e = estado.empresas[S.empresa] || {}, pres = e.presentadas || [];
  const años = ejerciciosDe(pres);
  if (!años.length) años.push(String(new Date().getFullYear()));
  const año = años.includes(S.anio) ? S.anio : años[años.length - 1];
  S.anio = año;
  const tipo = tipoEmpEj(e, año) || '';
  const ASP = [['clasico', 'Clásico'], ['barras', 'Barras en la celda'], ['calor', 'Mapa de calor'], ['pildoras', 'Píldoras'], ['limpio', 'Limpio, sin colores'], ['calendario', 'Calendario (estado del año)']];
  const asp = ASP.some((x) => x[0] === S.resAsp) ? S.resAsp : (aj()['res-aspecto'] || localStorage.getItem('res-aspecto') || 'pildoras');
  return `<div class="bar noprint">Ejercicio: <select id="resAnio">${años.map((a) => `<option ${a === año ? 'selected' : ''}>${a}</option>`).join('')}</select>
    Aspecto: <select id="resAsp">${ASP.map(([k, n]) => `<option value="${k}" ${k === asp ? 'selected' : ''}>${n}</option>`).join('')}</select>
    <span class="muted">${tipo ? `${esc(tipo)}: ${tipo === 'PYME' ? 'filas por trimestres' : 'filas por meses'}` : 'Sin tipo de empresa (Empresa › Datos generales): filas por meses o trimestres según lo presentado'} · casillas leídas de las autoliquidaciones presentadas${pres.length ? ` (${pres.length})` : ''}.</span></div>
   ${pres.length ? '' : '<div class="warn noprint">Todavía no hay presentaciones: suelta los PDF o importa las casillas extraídas en la pestaña <b>Presentadas</b>.</div>'}
   <div class="resg">${htmlResumenes({ presentadas: pres, año, tipo, fmt, esc, aspecto: asp })}</div>`;
}
// Casilla del resultado de cada modelo (el importe que se registra)
const CASILLA_IMPORTE = { 111: '30', 115: '05', 123: '14', 202: '34', 303: '71', 349: '02', 592: '08', A22: 'IMP' };
// Lector de PDF: pdf.js se descarga la primera vez que hace falta
let _pdfjs = null;
async function abrirPdfDocInit() {
  if (!_pdfjs) {
    _pdfjs = await import('./vendor/pdf.min.mjs');
    _pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdf.worker.min.mjs', import.meta.url).href;
  }
}
async function abrirPdfDoc(file) {
  await abrirPdfDocInit();
  return _pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
}
async function leerPdfAEAT(file) { return leerPdfLib(await abrirPdfDoc(file)); }
// ---- Información tributaria de la AEAT (clon de ContaGestión): PDF de la Sede → datos censales, actividades, situación, socios, obligaciones y representantes ----
const feES = (d) => (d ? String(d).split('-').reverse().join('/') : '');
const pcES = (n) => (n == null || Number.isNaN(n) ? '' : n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const DROP_AEAT = '<div class="drop noprint" id="dropAeat">Suelta aquí los <b>PDF de la Sede de la AEAT</b> (uno o varios) o <button class="btn p" id="aeatElegir">Elegir PDF</button><input id="aeatFile" type="file" accept="application/pdf" multiple hidden></div>';
// Datos de la consulta censal que la ficha no tenía (los que sí tenía —delegación, domicilio fiscal, SII, IAE, régimen de IVA…— se rellenan solos al cargar el PDF)
function extrasCenso(e) {
  const c = e.aeat?.censo; if (!c) return '';
  const f = (t, v) => `<label class="fld"><span>${esc(t)}</span><input readonly value="${esc(v ?? '')}"></label>`;
  const d = (x = {}, p) => [f(`${p} · tipo vía`, x.tipoVia), f(`${p} · nombre vía`, x.nombreVia), f(`${p} · tipo de número`, x.tipoNumero), f(`${p} · número`, x.numero), f(`${p} · complemento`, x.complemento), f(`${p} · código postal`, x.cp), f(`${p} · municipio`, x.municipio), f(`${p} · provincia`, x.provincia)];
  return [f('Fecha de constitución', feES(c.constitucion)), f('Obligado a notificaciones electrónicas', c.notificaciones), f('Suscrito voluntariamente a notificaciones', c.suscrito),
    f('SII · fecha de situación', c.sii_tabla?.fecha), f('SII · obligación mensual IVA', c.sii_tabla?.obligacion), f('SII · fecha alta efectiva', c.sii_tabla?.alta), f('SII · fecha baja efectiva', c.sii_tabla?.baja),
    f('Referencia catastral', c.fiscal?.refCatastral), ...d(c.fiscal, 'Domicilio fiscal'), f('Domicilio social', c.social?.direccion), ...d(c.social, 'Domicilio social')].join('');
}
// Datos censales con la disposición de las demás pestañas de la AEAT: tabla de concepto y valor, por bloques; lo editable es un control dentro de su celda y lo que viene del PDF va en solo lectura
function vCensoTabla(e) {
  const ci = (k, ph, tipo) => `<input ${tipo ? `type="${tipo}"` : ''} data-st="emp" data-k="${k}" value="${esc(e[k] || '')}" placeholder="${ph || ''}">`;
  const cl = (k, ops) => `<select data-st="emp" data-k="${k}"><option value="">— elegir —</option>${ops.map((o) => `<option ${e[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  const fila = (t, ctl) => `<tr><th>${t}</th><td class="cv">${ctl}</td></tr>`;
  const ro = (t, v) => fila(t, `<input readonly value="${esc(v ?? '')}">`);
  const sec = (t) => `<tr class="cens-sec"><td colspan="2">${t}</td></tr>`;
  const c = e.aeat?.censo, d = (x = {}, p) => [ro(`${p} · tipo vía`, x.tipoVia), ro(`${p} · nombre vía`, x.nombreVia), ro(`${p} · tipo de número`, x.tipoNumero), ro(`${p} · número`, x.numero), ro(`${p} · complemento`, x.complemento), ro(`${p} · código postal`, x.cp), ro(`${p} · municipio`, x.municipio), ro(`${p} · provincia`, x.provincia)].join('');
  const base = [fila('Domicilio fiscal', ci('domFiscal', 'Si es distinto de la dirección')), fila('Delegación / Administración AEAT', ci('delegacion')), fila('Fecha de alta censal', ci('fAltaCensal', '', 'date')), fila('Cierre del ejercicio', ci('fCierre', 'p. ej. 31/12')),
    fila('Epígrafe IAE', ci('iae')), fila('CNAE', ci('cnae')), fila('Régimen de IVA', cl('regIva', ['General', 'Simplificado', 'Recargo de equivalencia', 'Criterio de caja', 'Grupo de entidades'])),
    fila('Periodicidad de IVA (303)', cl('periodoIva', ['Mensual', 'Trimestral'])), fila('Suministro Inmediato de Información (SII)', cl('sii', ['Sí', 'No'])), fila('Devolución mensual (REDEME)', cl('redeme', ['Sí', 'No'])),
    fila('Registro de Operadores Intracomunitarios (ROI)', cl('roi', ['Alta', 'No inscrita'])), fila('Gran empresa (AEAT)', cl('grande', ['Sí', 'No'])),
    fila('Régimen del Impuesto sobre Sociedades', cl('regIs', ['General', 'Entidad de reducida dimensión (ERD)', 'Consolidación fiscal', 'Otro'])), fila('Pago fraccionado (202)', cl('pagoFrac', ['Art. 40.2 (cuota)', 'Art. 40.3 (base)']))].join('');
  const extra = c ? sec('Otros datos de la consulta censal') + ro('Fecha de constitución', feES(c.constitucion)) + ro('Obligado a notificaciones electrónicas', c.notificaciones) + ro('Suscrito voluntariamente a notificaciones', c.suscrito)
    + sec('Suministro Inmediato de Información · situación en el censo') + ro('Fecha de situación', c.sii_tabla?.fecha) + ro('Obligación mensual IVA', c.sii_tabla?.obligacion) + ro('Fecha alta efectiva', c.sii_tabla?.alta) + ro('Fecha baja efectiva', c.sii_tabla?.baja)
    + sec('Domicilio fiscal') + ro('Referencia catastral', c.fiscal?.refCatastral) + d(c.fiscal, 'Domicilio fiscal') + sec('Domicilio social') + ro('Dirección', c.social?.direccion) + d(c.social, 'Domicilio social') : '';
  return `<div class="cens-wrap"><table class="dash-tab cens-kvt"><thead><tr><th>Concepto</th><th>Valor</th></tr></thead><tbody>${sec('Datos censales')}${base}${extra}</tbody></table></div>`;
}
// Pasa a los campos de la ficha lo que trae la consulta de la AEAT (lo que sea de carga se toma del PDF; lo demás se deja como estaba)
function volcarAeat(e, A) {
  const c = A.censo, s = A.situacion, ob = A.obligaciones, ac = A.actividades;
  if (c) { if (c.delegacion) e.delegacion = c.delegacion; if (c.domicilio_fiscal) e.domFiscal = c.domicilio_fiscal; const st = c.sii_tabla?.situacion; if (st) e.sii = /^alta/i.test(st) ? 'Sí' : 'No'; }
  if (s) { if (s.regimen_iva === 'General') e.regIva = 'General'; if (s.cierre) e.fCierre = s.cierre; if (/40\.3/.test(s.pagos_frac || '')) e.pagoFrac = 'Art. 40.3 (base)'; }
  const iva = (ob || []).find((o) => /VALOR AÑADIDO/.test(o.descripcion)); if (iva) e.periodoIva = iva.periodicidad === 'MENSUAL' ? 'Mensual' : 'Trimestral';
  if (ac?.length) e.iae = ac.map((a) => a.epigrafe).join(', ');
}
const TIT_AEAT = { censo: 'Datos censales', act: 'Relación de actividades', sit: 'Situación tributaria', soc: 'Socios / partícipes', obl: 'Mis obligaciones', rep: 'Mis representantes' };
function vCensoAeat(e, sub = 'censo') {
  const A = e.aeat || {};
  const kv = (tit, filas) => `<h3>${esc(tit)}</h3><div class="fich">${filas.map(([k, v]) => `<label class="fld"><span>${esc(k)}</span><input readonly value="${esc(v ?? '')}"></label>`).join('')}</div>`;
  const tb = (cols, filas, dcha = []) => `<div class="cens-wrap"><table class="dash-tab"><thead><tr>${cols.map((x) => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((v, i) => `<td${dcha.includes(i) ? ' class="n"' : ''}>${esc(v ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const f = (t, v) => `<label class="fld"><span>${esc(t)}</span><input readonly value="${esc(v ?? '')}"></label>`, grupo = (cs) => `<div class="fich cens-item">${cs.join('')}</div>`;
  const sinDatos = '<p class="muted">Sin datos: suelta el PDF correspondiente de la Sede de la AEAT.</p>';
  const dom = (d = {}, rc) => [['Dirección', d.direccion], ['Tipo vía', d.tipoVia], ['Nombre vía', d.nombreVia], ['Tipo de número', d.tipoNumero], ['Número', d.numero], ['Complemento domicilio', d.complemento],
    ...(rc ? [['Referencia catastral', d.refCatastral], ['Indicador de referencia catastral', d.indicadorRc]] : []), ['Código postal', d.cp], ['Municipio', d.municipio], ['Provincia', d.provincia]];
  const c = A.censo, s = A.situacion;
  const cuerpo = {
    censo: () => (c ? kv('Datos censales de la AEAT', [['Administración de su domicilio fiscal', c.delegacion], ['Fecha de constitución', feES(c.constitucion)], ['Obligado a notificaciones electrónicas', c.notificaciones], ['Suscrito voluntariamente a notificaciones electrónicas', c.suscrito]])
      + kv('Suministro Inmediato de Información · situación en el censo', [['Situación', c.sii_tabla?.situacion], ['Fecha de situación', c.sii_tabla?.fecha], ['Obligación mensual IVA', c.sii_tabla?.obligacion], ['Fecha alta efectiva', c.sii_tabla?.alta], ['Fecha baja efectiva', c.sii_tabla?.baja]])
      + kv('Domicilio fiscal', dom(c.fiscal, true)) + kv('Domicilio social', dom(c.social, false)) : sinDatos),
    act: () => (A.actividades ? tb(['Sección', 'Epígrafe', 'Denominación', 'Estado', 'F. inicio'], A.actividades.map((a) => [a.seccion, a.epigrafe, a.denominacion, a.estado, feES(a.desde)])) : sinDatos),
    sit: () => {
      if (A.situacionFull) { let sec = ''; const fs = A.situacionFull.filas.map((r) => { const cab = r.seccion !== sec ? `<tr class="cens-sec"><td colspan="4">${esc((sec = r.seccion))}</td></tr>` : ''; return `${cab}<tr><td class="n">${esc(r.casilla)}</td><td>${esc(r.concepto)}</td><td class="c">${esc(r.marca)}</td><td class="c">${esc(r.fecha)}</td></tr>`; }).join('');
        return `<p>Estado situación tributaria: ${esc(A.situacionFull.estado)}</p><div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Casilla</th><th>Concepto</th><th>Marcado / situación</th><th>Fecha</th></tr></thead><tbody>${fs}</tbody></table></div><p class="muted">Solo las casillas marcadas en la declaración censal.</p>`; }
      return s ? kv('Situación tributaria (resumen)', [['Régimen de IVA', s.regimen_iva], ['% provisional de deducción', s.deduccion], ['Cierre del ejercicio (IS)', s.cierre], ['Pagos fraccionados IS (art. 40.3)', s.pagos_frac], ['Retenciones (modelos)', s.retenciones]]) : sinDatos;
    },
    soc: () => { if (!A.participes) return sinDatos; const alta = A.participes.filter((p) => p.estado === 'Alta').reduce((a, p) => a + p.pct, 0);
      return tb(['NIF', 'Apellidos y nombre / razón social', 'Estado', '% part.', '% atrib.', 'Tipo'], A.participes.map((p) => [p.nif, p.nombre, p.estado, pcES(p.pct), pcES(p.atrib), p.tipo]), [3, 4]) + `<p class="muted">Total % de participación (altas): ${pcES(alta)} %</p>`; },
    obl: () => (A.obligaciones ? tb(['Descripción de la obligación', 'Periodicidad', 'F. alta efec.', 'F. baja efec.', 'F. últ. modif.', 'Estado'], A.obligaciones.map((o) => [o.descripcion, o.periodicidad, feES(o.alta), feES(o.baja), feES(o.modif), o.estado])) : sinDatos),
    rep: () => (A.representantes ? tb(['NIF', 'Apellidos y nombre', 'Situación', 'Tipo de representación', 'Fecha última modificación'], A.representantes.map((x) => [x.nif, x.nombre, x.situacion, x.tipo, `${feES(x.fecha)} ${x.hora || ''}`.trim()])) : sinDatos),
  }[sub]();
  return `<div class="card cens-aeat"><h3 style="margin-top:0">${TIT_AEAT[sub]} · consulta de la AEAT${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3>
    <div class="drop noprint" id="dropAeat">Suelta aquí los <b>PDF de la Sede de la AEAT</b> (uno o varios) o <button class="btn p" id="aeatElegir">Elegir PDF</button><input id="aeatFile" type="file" accept="application/pdf" multiple hidden></div>
    ${cuerpo}</div>`;
}
// Lee los PDF de la Sede, los clasifica por su contenido y guarda cada consulta en la empresa elegida
async function cargarAeat(files) { files = PF(files, 'CENSO_AEAT');
  const e = estado.empresas[S.empresa]; if (!e) return toast('Elige primero una empresa');
  const A = { ...(e.aeat || {}) }, inf = []; let n = 0;
  for (const f of files) {
    try {
      if (!/\.pdf$/i.test(f.name)) { inf.push(`${f.name}: no es PDF`); continue; }
      const doc = await abrirPdfDoc(f), out = [];
      for (let p = 1; p <= doc.numPages; p++) { const tc = await (await doc.getPage(p)).getTextContent(); out.push(`--- página ${p} ---`, ...lineasPagina(tc.items.map((i) => ({ x: i.transform[4], y: i.transform[5], str: i.str })))); }
      const t = out.join('\n'), tipo = clasificar(t), nif = nifDe(t);
      if (!tipo || tipo === 'local') { inf.push(`${f.name}: no es una consulta censal de la AEAT`); continue; }
      if (nif && e.nif && nif !== String(e.nif).trim().toUpperCase()) { inf.push(`${f.name}: es del NIF ${nif}, no de ${e.nif}`); continue; }
      if (tipo === 'censo') A.censo = leerCenso(t);
      else if (tipo === 'actividades') A.actividades = leerActividades(t);
      else if (tipo === 'obligaciones') A.obligaciones = leerObligaciones(t);
      else if (tipo === 'situacion') { A.situacion = leerSituacion(t); A.situacionFull = leerSituacionCompleta(t); }
      else if (tipo === 'representantes') A.representantes = leerRepresentantes(t);
      else if (tipo === 'representados') A.representados = leerRepresentantes(t);
      else if (tipo === 'participes') A.participes = leerParticipes(t);
      n++;
    } catch (err) { inf.push(`${f.name}: ${err.message}`); }
  }
  if (n) { e.aeat = A; volcarAeat(e, A); await guardar(); render(); }
  toast(`${n} consulta${n === 1 ? '' : 's'} de la AEAT leída${n === 1 ? '' : 's'}${inf.length ? ' · ' + inf.join(' · ') : ''}`);
}
// Registro de autoliquidaciones presentadas (por empresa)
const MODELOS_PRES = ['111', '115', '123', '180', '190', '193', '200', '202', '232', '303', '349', '583', '592', 'A22', 'Intrastat'];
function vPresentadas() {
  const e = estado.empresas[S.empresa], lista = (e && e.presentadas) || [];
  const ord = [...lista.keys()].sort((a, b) => String(lista[a].modelo || '').localeCompare(String(lista[b].modelo || ''), 'es', { numeric: true }) || (lista[b].fecha || '').localeCompare(lista[a].fecha || ''));
  return `<div class="drop noprint" id="dropPdf">Arrastra aquí los <b>PDF</b> de las autoliquidaciones presentadas o <button class="btn p" id="pdfElegir">Elegir PDF</button><input id="pdfFile" type="file" accept="application/pdf" multiple hidden>
    <div class="bar" style="justify-content:center"><button class="btn" id="jsonElegir">Importar casillas extraídas (.json)</button><input id="jsonFile" type="file" accept=".json,application/json" multiple hidden></div>
    <div class="muted">Se guardan en este navegador y se abren desde la tabla. Si el nombre del archivo trae el modelo (p. ej. 303) y el periodo, se rellenan solos; lo demás se completa a mano.</div></div>
  <h3>Presentadas${S.empresa ? ' · ' + esc(S.empresa) : ''}</h3>
  ${lista.length ? `<div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Modelo</th><th>Periodo</th><th>Fecha</th><th>Resultado</th><th>Importe</th><th>Justificante / NRC</th><th>PDF</th><th class="noprint"></th></tr></thead><tbody>
   ${ord.map((i) => { const p = lista[i]; return `<tr><td><b>${esc(p.modelo)}</b></td><td>${esc(p.periodo)}</td><td>${fechaES(p.fecha)}</td><td>${esc(p.resultado)}</td><td class="n">${fmt(p.importe || 0)}</td><td class="c">${esc(p.just || '')}</td><td>${p.pdf ? `<a class="lnk" data-pdfabrir="${esc(p.pdf)}">Abrir PDF</a> <span class="muted">${esc(p.pdfNombre || '')}</span>` : '<span class="muted">—</span>'}</td><td class="noprint"><button class="btn" data-pdel="${i}">Quitar</button></td></tr>`; }).join('')}</tbody></table></div>`
   : '<div class="muted">Todavía no hay autoliquidaciones presentadas.</div>'}`;
}
// ---------- Tributos locales (de ContaGestión): recibos de IBI, IAE, IVTM, vados… con su periodo voluntario, domiciliación y pago ----------
const TL_CAMPOS = [['tipo', 'Impuesto'], ['objeto', 'Objeto (ref. catastral / epígrafe / matrícula)'], ['muni', 'Municipio / organismo'], ['ej', 'Ejercicio'], ['imp', 'Importe (€)'], ['ini', 'Inicio voluntario'], ['fin', 'Fin voluntario'], ['dom', 'Domiciliado'], ['cargo', 'Fecha de cargo'], ['cta', 'Cuenta de cargo'], ['pag', 'Pagado'], ['obs', 'Observaciones']];
let tlMsg = '';
function vTribLocales() {
  const e = estado.empresas[S.empresa];
  if (!e) return '<h2>Tributos Locales</h2><div class="warn">Elige o crea una empresa.</div>';
  const todos = e.locales || [], ejs = [...new Set(todos.map((x) => String(x.ej || '')).filter(Boolean))].sort().reverse(), ver = S.tlEj || 'todos', hoy = Date.now();
  const L = todos.map((x, i) => ({ x, i })).filter(({ x }) => ver === 'todos' || !x.ej || String(x.ej) === ver)
    .sort((a, b) => String(b.x.ej || '').localeCompare(String(a.x.ej || '')) || String(a.x.tipo).localeCompare(String(b.x.tipo)) || String(a.x.fin || a.x.cargo || '').localeCompare(String(b.x.fin || b.x.cargo || '')));
  const sel = (i, k, v, ops) => `<select class="presin" data-tl="${i}|${k}">${ops.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
  const celda = ({ x, i }, k) => {
    const v = x[k] ?? '';
    if (k === 'tipo') return `<td>${sel(i, k, v || 'IBI', TIPOS_LOCALES)}</td>`;
    if (k === 'dom' || k === 'pag') return `<td class="c">${sel(i, k, v || 'No', ['No', 'Sí'])}</td>`;
    if (k === 'ini' || k === 'fin' || k === 'cargo') return `<td class="c"><input class="presin" type="date" data-tl="${i}|${k}" value="${esc(v)}"></td>`;
    if (k === 'imp') return `<td class="n"><input class="presin" inputmode="decimal" style="text-align:right;width:11ch" data-tl="${i}|${k}" value="${v === '' ? '' : fmt(+v)}"></td>`;
    return `<td><input class="presin" style="text-align:left;width:${k === 'objeto' ? 30 : k === 'ej' ? 6 : k === 'obs' ? 26 : 16}ch" data-tl="${i}|${k}" value="${esc(v)}"></td>`;
  };
  const situ = (x) => {
    if (x.pag === 'Sí') return `<span class="chip" style="background:#EAF3DE;color:#27500A">✓ pagado${x.cargo ? ' el ' + fechaES(x.cargo) : ''}</span>`;
    const f = x.fin ? Date.parse(x.fin + 'T00:00:00Z') : NaN; if (Number.isNaN(f)) return '';
    const d = Math.round((f - hoy) / 864e5);
    return d < 0 ? '<span class="chip" style="background:#FCEBEB;color:#791F1F">vencido</span>' : d <= 15 ? `<span class="chip" style="background:#FAEEDA;color:#633806">vence en ${d} día(s)</span>` : '<span class="chip">en plazo</span>';
  };
  const imp = (x) => +x.imp || 0, tot = (t) => r2n(L.filter(({ x }) => x.tipo === t).reduce((a, { x }) => a + imp(x), 0));
  const filas = L.map((r) => `<tr class="${r.x.pag === 'Sí' ? 'il-ok' : 'il-ko'}">${TL_CAMPOS.map(([k]) => celda(r, k)).join('')}<td>${situ(r.x)}</td>
    <td>${r.x.pdf ? `<a class="lnk" data-tlpdf="${r.i}">📄 ${esc(r.x.tipo)} ${esc(r.x.ej)}</a>` : '<span class="muted">—</span>'}</td><td class="noprint"><button class="btn" data-tldel="${r.i}">Quitar</button></td></tr>`).join('');
  const pend = r2n(L.filter(({ x }) => x.pag !== 'Sí').reduce((a, { x }) => a + imp(x), 0));
  return `<h2>Tributos Locales${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>
  <div class="drop noprint" id="dropTl">Suelta aquí los <b>PDF de recibos o justificantes de pago</b> (IBI, IAE, IVTM, vados… del Servicio Provincial Tributario u otros) o <button class="btn p" id="tlElegir">Elegir PDF</button><input id="tlFile" type="file" accept="application/pdf" multiple hidden>
    <div class="muted">Se leen el impuesto, objeto, municipio, ejercicio, importe, último día de pago y si constan pagados. Las celdas se pueden corregir a mano.</div></div>
  <div class="card cens-aeat"><h3 style="margin-top:0">Tributos locales · ${esc((e.nombre) || S.empresa)} · <select id="tlEj" class="presin"><option value="todos">Todos los ejercicios</option>${ejs.map((a) => `<option${a === ver ? ' selected' : ''}>${a}</option>`).join('')}</select> <span class="muted">(${L.length} recibo(s))</span></h3>
    ${tlMsg ? `<p class="muted">${esc(tlMsg)}</p>` : ''}
    <div class="cens-wrap" style="overflow:auto"><table class="dash-tab"><thead><tr>${TL_CAMPOS.map((c) => `<th>${c[1]}</th>`).join('')}<th>Situación</th><th>PDF</th><th class="noprint"></th></tr></thead>
      <tbody>${filas || `<tr><td colspan="${TL_CAMPOS.length + 3}" class="c muted">Sin recibos${ver === 'todos' ? '' : ' en ' + esc(ver)}: suelta un PDF o añade una línea</td></tr>`}</tbody></table></div>
    <div class="bar noprint" style="margin-top:8px"><button class="btn" id="tlAdd">+ Añadir recibo</button></div>
    ${L.length ? `<p class="muted">Total ${ver === 'todos' ? 'todos los ejercicios' : esc(ver)}: IBI ${fmt(tot('IBI'))} · IAE ${fmt(tot('IAE'))} · IVTM ${fmt(tot('IVTM'))}${tot('Vado') ? ' · Vados ' + fmt(tot('Vado')) : ''}${tot('Otro') ? ' · Otros ' + fmt(tot('Otro')) : ''} · pendiente de pago ${fmt(pend)}</p>` : ''}</div>`;
}
// Lector OCR (Tesseract), guardado en la propia app (js/vendor/tesseract): para PDF escaneados, sin capa de texto
let _tess = null;
const cargarTesseract = () => (window.Tesseract ? Promise.resolve() : (_tess ||= new Promise((ok, ko) => {
  const s = document.createElement('script'); s.src = new URL('./vendor/tesseract/tesseract.min.js', import.meta.url).href;
  s.onload = ok; s.onerror = () => ko(new Error('No se ha podido cargar el lector de imágenes (OCR)')); document.head.append(s);
})));
async function textoPdfLocal(file, avance) {
  const doc = await abrirPdfDoc(file), out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const c = await (await doc.getPage(p)).getTextContent(), filas = [];
    c.items.filter((i) => i.str && i.str.trim()).forEach((i) => { const y = Math.round(i.transform[5]), x = i.transform[4]; let f = filas.find((q) => Math.abs(q.y - y) <= 3); if (!f) filas.push(f = { y, its: [] }); f.its.push({ x, s: i.str.trim() }); });
    filas.sort((a, b) => b.y - a.y).forEach((f) => out.push(f.its.sort((a, b) => a.x - b.x).map((t) => t.s).join(' ')));
    out.push(`--- página ${p}`);
  }
  if (out.join('').replace(/--- página \d+|\s/g, '').length >= 60 * doc.numPages) return out.join('\n');
  // escaneo: se lee con OCR en español
  await cargarTesseract();
  const base = new URL('./vendor/tesseract/', import.meta.url).href;
  const w = await window.Tesseract.createWorker('spa', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false, cacheMethod: 'none' }), txt = [];
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      if (avance) avance(`${file.name}: leyendo el escaneo (OCR) página ${p} de ${doc.numPages}…`);
      const pg = await doc.getPage(p), vp = pg.getViewport({ scale: 2 }), cv = document.createElement('canvas');
      cv.width = vp.width; cv.height = vp.height;
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
      txt.push((await w.recognize(cv)).data.text);
    }
  } finally { await w.terminate(); }
  return txt.join('\n');
}
async function cargarLocales(files) {
  files = PF(files); const e = estado.empresas[S.empresa]; if (!e) { toast('Primero elige una empresa'); return; }
  let n = 0, act = 0; const otras = new Set(), mal = [];
  for (const f of files) {
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') continue;
    try {
      tlMsg = `Leyendo ${f.name}…`; render();
      const x = leerRecibo(await textoPdfLocal(f));
      if (x.error) { mal.push(`${f.name} (${x.error})`); continue; }
      const { r, nif } = x, destino = Object.keys(estado.empresas).find((k) => nif && (estado.empresas[k].nif || '').toUpperCase().replace(/^ES/, '') === nif) || S.empresa, ed = estado.empresas[destino];
      if (destino !== S.empresa) otras.add(destino);
      const lista = (ed.locales ||= []), prev = lista.find((q) => (r.rid ? q.rid === r.rid : q.tipo === r.tipo && q.objeto === r.objeto && String(q.ej) === String(r.ej) && +q.imp === r.imp));
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await guardarPdf(id, f); copiaDoc({ empresa: destino, ej: r.ej, tipo: 'IMPUESTOS_LOCALES', nombre: f.name }, f);
      if (prev) { const dom = prev.dom === 'Sí' ? 'Sí' : r.dom, cta = prev.cta; Object.assign(prev, r, { dom, cta, pdf: id, pdfNombre: f.name }); act++; } else { lista.push({ ...r, pdf: id, pdfNombre: f.name }); n++; }
    } catch (err) { mal.push(`${f.name} (${err.message})`); }
  }
  tlMsg = `${n} recibo(s) nuevo(s)${act ? ` · ${act} actualizado(s)` : ''}${otras.size ? ` · guardados en ${[...otras].join(', ')}` : ''}${mal.length ? ` · sin leer: ${mal.join(', ')}` : ''}`;
  await guardar(); render();
}
// ---------- IVA diferido › DUA-H1 (de ContaGestión): declaraciones de importación con IVA diferido, por mes de levante ----------
const IVAD_TABS = [['dua', 'DUAS-H1']];
let duaSel = null, duaMes = 'todos', duaAnio = null, duaMsg = '';
const duaVal = (R, k) => (R.man && R.man[k] !== undefined ? R.man[k] : R[k] || '');
function vIvaDiferido() {
  const tab = S.ivadTab || 'dua';
  return `<h2>IVA Diferido${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('ivad', IVAD_TABS, tab, 'data-ivadtab')}${vDuas()}`;
}
function vDuas() {
  const e = estado.empresas[S.empresa]; if (!e) return '<div class="warn">Elige o crea una empresa.</div>';
  const regs = e.duas || [], MESN = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const mesDe = (R) => { const f = duaFecha(R.levante || R.grab); return f ? `${f.y}-${String(f.m).padStart(2, '0')}` : 'sin fecha'; };
  const mesesTodos = [...new Set(regs.map(mesDe))].sort(), anios = [...new Set(mesesTodos.map((k) => k.slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))].sort().reverse();
  const anioSel = duaAnio && (anios.includes(duaAnio) || duaAnio === 'todos') ? duaAnio : (anios.includes(String(ejSel())) ? String(ejSel()) : 'todos');
  const meses = anioSel === 'todos' ? mesesTodos : mesesTodos.filter((k) => k.startsWith(anioSel));
  const mesSel = duaMes && (meses.includes(duaMes) || duaMes === 'todos') ? duaMes : 'todos';
  const nomM = (k) => { const m = /^(\d{4})-(\d\d)$/.exec(k); return m ? `${MESN[+m[2] - 1][0].toUpperCase()}${MESN[+m[2] - 1].slice(1)} ${m[1]}` : k; };
  const tr = (R, c) => (R.declarados || {})[c] || (R.calculados || {})[c] || null;
  const ORD = ['B00', 'A00', '1PL', 'A30'], ordenar = (a, b) => { const x = ORD.indexOf(a), y = ORD.indexOf(b); return (x < 0 ? 99 : x) - (y < 0 ? 99 : y) || a.localeCompare(b); };
  const celdas = (R, c) => { const t = tr(R, c); return t ? `<td class="n">${t.base === null ? '—' : t.ud === 'kg' ? `${t.base.toLocaleString('es-ES', { maximumFractionDigits: 3 })} kg` : fmt(t.base)}</td><td class="c">${esc(duaTipo(t.tipo))}</td><td class="n">${fmt(t.imp)}</td>` : '<td class="n">—</td><td class="c">—</td><td class="n">—</td>'; };
  const neta = (R) => { const v = duaVal(R, 'neta'); return v && !Number.isNaN(duaNum(v)) ? duaNum(v).toLocaleString('es-ES', { maximumFractionDigits: 3 }) : esc(v); };
  const tabla = (lista, tit) => {
    const cods = [...new Set(['B00', 'A00', '1PL'].concat(...regs.map((R) => Object.keys(R.declarados || {}).concat(Object.keys(R.calculados || {})))))].sort(ordenar), tot = {};
    cods.forEach((c) => { tot[c] = [0, 0, false]; });
    lista.forEach((R) => cods.forEach((c) => { const t = tr(R, c); if (t) { if (t.ud !== 'kg') tot[c][0] += t.base || 0; else tot[c][2] = true; tot[c][1] += t.imp || 0; } }));
    return `<h3>${esc(tit)} · ${lista.length} DUA</h3><div class="cens-wrap" style="overflow:auto"><table class="dash-tab"><thead><tr>${['Nº DUA', 'Importador', 'Exportador', 'País', 'TARIC', 'Masa neta (kg)', 'Lugar precisado', 'Medio transporte llegada'].map((h) => `<th rowspan="2">${h}</th>`).join('')}${cods.map((c) => `<th colspan="3" title="${esc(DUA_GLOBO[c] || 'Tributo ' + c)}">${esc(c)}${DUA_TRIB[c] ? ' · ' + DUA_TRIB[c] : ''}</th>`).join('')}<th rowspan="2" class="noprint"></th></tr>
      <tr>${'<th>Base imponible</th><th>Tipo</th><th>Importe</th>'.repeat(cods.length)}</tr></thead><tbody>
      ${lista.map((R) => `<tr data-duasel="${esc(R.num)}" style="cursor:pointer${R.num === duaSel ? ';background:#fff6d6' : ''}"><td>${esc(R.num)}</td><td>${esc(duaVal(R, 'importador').replace(/^ES[A-Z0-9]+\s*-\s*/, ''))}</td><td>${esc(duaVal(R, 'expedidor'))}</td><td>${esc(duaVal(R, 'paisExp'))}</td>
        <td>${esc((String(duaVal(R, 'taric')).replace(/\s/g, '').match(/\d{8,10}/g) || []).join(' · '))}</td><td class="n">${neta(R)}</td><td>${esc(duaVal(R, 'lugar'))}</td><td>${esc(duaVal(R, 'transporte'))}</td>${cods.map((c) => celdas(R, c)).join('')}<td class="noprint">${R.pdf ? `<a class="lnk" data-duapdf="${esc(R.num)}">📄 PDF</a>` : ''}</td></tr>`).join('')}
      <tr class="cens-tot"><td colspan="8"><b>Total ${esc(tit)}</b></td>${cods.map((c) => `<td class="n">${tot[c][2] && !tot[c][0] ? '' : fmt(r2n(tot[c][0]))}</td><td></td><td class="n"><b>${fmt(r2n(tot[c][1]))}</b></td>`).join('')}<td class="noprint"></td></tr></tbody></table></div>`;
  };
  const porMes = mesSel === 'todos' ? meses : [mesSel];
  const tablas = regs.length ? porMes.map((k) => tabla(regs.filter((R) => mesDe(R) === k).sort((a, b) => (a.levante || '').localeCompare(b.levante || '')), nomM(k))).join('') : '<p class="muted">Todavía no hay DUA cargados para esta empresa.</p>';
  const lstSel = regs.filter((R) => porMes.includes(mesDe(R)));
  const codsR = [...new Set(lstSel.flatMap((R) => Object.keys(R.declarados || {}).concat(Object.keys(R.calculados || {}))))].sort(ordenar);
  const resumen = porMes.length > 1 && lstSel.length ? `<h3>Total ${anioSel === 'todos' ? 'de todos los ejercicios' : 'del ejercicio ' + esc(anioSel)} · ${lstSel.length} DUA</h3><div class="cens-wrap"><table class="dash-tab" style="width:auto"><thead><tr><th>Tributo</th><th>Base imponible</th><th>Importe</th></tr></thead><tbody>${codsR.map((c) => {
    let b = 0, i = 0, kg = false; lstSel.forEach((R) => { const t = tr(R, c); if (t) { if (t.ud === 'kg') kg = true; else b += t.base || 0; i += t.imp || 0; } });
    return `<tr><td><b>${esc(c)}</b>${DUA_TRIB[c] ? ' · ' + DUA_TRIB[c] : ''}</td><td class="n">${kg && !b ? '' : fmt(r2n(b))}</td><td class="n">${fmt(r2n(i))}</td></tr>`;
  }).join('')}</tbody></table></div>` : '';
  const Sel = regs.find((R) => R.num === duaSel) || null;
  const tribT = (o, t) => { const xs = Object.values(o || {}); return xs.length ? `<h3>${t}</h3><div class="cens-wrap"><table class="dash-tab" style="width:auto"><thead><tr><th>Tributo</th><th>Base</th><th>Tipo</th><th>Importe</th></tr></thead><tbody>${xs.map((x) => `<tr><td><b>${esc(x.cod)}</b>${DUA_TRIB[x.cod] ? ' · ' + DUA_TRIB[x.cod] : ''}</td><td class="n">${x.base === null ? '—' : x.ud === 'kg' ? `${x.base.toLocaleString('es-ES', { maximumFractionDigits: 3 })} kg` : fmt(x.base)}</td><td class="c">${esc(duaTipo(x.tipo))}</td><td class="n">${fmt(x.imp)}</td></tr>`).join('')}</tbody></table></div>` : ''; };
  const ficha = Sel ? `<div class="card cens-aeat"><h3 style="margin-top:0">DUA ${esc(Sel.num)} <button class="btn noprint" data-duadel="${esc(Sel.num)}">Eliminar</button></h3><p class="muted">Leído de ${esc(Sel.archivo || '')}. Los campos se pueden corregir.</p>
    <div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap"><div class="cens-wrap"><table class="dash-tab" style="width:auto"><tbody>${DUA_CAMPOS.map(([k, t]) => `<tr><td class="enun">${esc(t)}</td><td><input class="presin" style="text-align:left" data-duacampo="${esc(Sel.num)}|${k}" value="${esc(duaVal(Sel, k))}" size="${Math.max(8, String(duaVal(Sel, k)).length + 1)}"></td></tr>`).join('')}</tbody></table></div>
    <div>${tribT(Sel.calculados, 'Tributos calculados')}${tribT(Sel.declarados, 'Tributos declarados')}${Sel.ivaDif ? `<p><b>Importe IVA diferido: ${fmt(duaNum(Sel.ivaDif))}</b></p>` : ''}</div></div></div>` : '';
  return `<div class="drop noprint" id="dropDua">Suelta aquí los <b>PDF de los DUA (H1)</b> o <button class="btn p" id="duaElegir">Elegir PDF</button><input id="duaFile" type="file" accept="application/pdf" multiple hidden>
    <div class="muted">Puedes soltar varios a la vez; se ordenan por el mes de la fecha de levante. También se leen los escaneados (OCR en la propia app: tarda unos segundos por página).</div></div>
  <div class="card cens-aeat"><h3 style="margin-top:0">DUA-H1 · ${esc(e.nombre || S.empresa)}</h3>${duaMsg ? `<p class="muted">${esc(duaMsg)}</p>` : ''}
    <div class="bar noprint">Ejercicio <select id="duaAnio" class="presin"><option value="todos"${anioSel === 'todos' ? ' selected' : ''}>Todos los ejercicios</option>${anios.map((y) => `<option value="${y}"${y === anioSel ? ' selected' : ''}>${y}</option>`).join('')}</select>
    Mes <select id="duaMes" class="presin"><option value="todos">Todos los meses</option>${meses.map((k) => `<option value="${k}"${k === mesSel ? ' selected' : ''}>${esc(nomM(k))}</option>`).join('')}</select>
    <span class="muted">Pulsa una fila para ver su detalle.</span></div>${tablas}${resumen}</div>${ficha}`;
}
async function cargarDuas(files) {
  files = PF(files); const e = estado.empresas[S.empresa]; if (!e) { toast('Primero elige una empresa'); return; }
  let n = 0; const mal = [], otras = [];
  for (const f of files) {
    if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') continue;
    try {
      duaMsg = `Leyendo ${f.name}…`; render();
      const R = duaDeTexto(await textoPdfLocal(f, (m) => { duaMsg = m; render(); }));
      const fm = /\d\dES\d{6}[A-Z0-9]{8}/i.exec(String(f.name).replace(/\s/g, '')), fn = fm ? fm[0].toUpperCase() : '';
      if (fn && (!R.num || [...fn].filter((ch, i) => ch !== R.num[i]).length <= 2)) R.num = fn;
      if (!R.num) { mal.push(`${f.name} (no parece un DUA de importación con texto; si es un escaneo no se puede leer)`); continue; }
      const lista = (e.duas ||= []), prev = lista.find((q) => q.num === R.num), id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, fe = duaFecha(R.levante || R.grab);
      await guardarPdf(id, f); copiaDoc({ empresa: S.empresa, ej: fe ? fe.y : ejSel(), tipo: 'DUA', nombre: f.name }, f);
      const nuevo = { ...R, archivo: f.name, pdf: id, man: (prev && prev.man) || {} };
      if (prev) Object.assign(prev, nuevo); else lista.push(nuevo);
      n++; duaSel = R.num; if (fe) { duaMes = `${fe.y}-${String(fe.m).padStart(2, '0')}`; duaAnio = String(fe.y); }
      const nifImp = (/^ES([A-Z0-9]+)/.exec(R.importador) || [])[1];
      if (nifImp && e.nif && nifImp !== String(e.nif).toUpperCase().replace(/^ES/, '')) otras.push(`${R.num}: el importador (${nifImp}) no es la empresa seleccionada`);
    } catch (err) { mal.push(`${f.name} (${err.message})`); }
  }
  duaMsg = `${n} DUA leído(s)${otras.length ? ` · ojo: ${otras.join('; ')}` : ''}${mal.length ? ` · sin leer: ${mal.join(', ')}` : ''}`;
  await guardar(); render();
}async function textoArchivoRm(f, avance) {
  if (/^image\//.test(f.type) || /\.(png|jpe?g|webp|bmp)$/i.test(f.name)) { // captura de pantalla: se amplía y se lee con OCR
    await cargarTesseract(); if (avance) avance(`${f.name}: leyendo la imagen (OCR)…`);
    const img = await createImageBitmap(f), k = Math.min(3, Math.max(1, 2200 / Math.max(img.width, 1))), cv = document.createElement('canvas');
    cv.width = img.width * k; cv.height = img.height * k;
    const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, cv.width, cv.height); cx.imageSmoothingQuality = 'high'; cx.drawImage(img, 0, 0, cv.width, cv.height);
    const base = new URL('./vendor/tesseract/', import.meta.url).href, w = await window.Tesseract.createWorker('spa', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false, cacheMethod: 'none' });
    try { await w.setParameters({ preserve_interword_spaces: '1' }); return (await w.recognize(cv)).data.text; } finally { await w.terminate(); }
  }
  if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') return textoPdfLocal(f, avance);
  throw new Error('formato no admitido: usa PDF o imagen');
}

// ---------- Registro Mercantil: copia de ContaGestión (registral-cg.js) con la capa de datos de esta app ----------
const rmGuardarPronto = () => { clearTimeout(rmGuardarPronto.t); rmGuardarPronto.t = setTimeout(() => guardar(), 300); };
const rmRegs = () => (estado.rmRegistros ||= []);
const SRM = { get sel() { return S.empresa; }, get ejercicio() { return ejSel(); }, get registros() { return rmRegs(); }, get empresas() { return S.empresa ? [{ id: S.empresa }] : []; } };
function rmEmpresa() {
  const e = estado.empresas[S.empresa]; if (!e) return undefined;
  if (!e.rmDatos) { // lo que había en la versión anterior de la pestaña
    const r = e.rm || {}, d = {}; if (r.dreg) { d.dreg = { ...r.dreg, _o: { ...(r.orig || {}) }, _arch: [] }; if (r.admins && r.admins.length) d.dreg.admins = r.admins.map((a) => ({ nombre: a.nombre, cargo: a.cargo, origen: 'a mano' })); e.rmDatos = d; }
  }
  return { id: S.empresa, siglas: S.empresa, nombre: e.nombre || S.empresa, cif: String(e.nif || '').toUpperCase().replace(/^ES/, ''), tipo: e.tipo || '',
    get datos() { const c = e.aeat && e.aeat.censo && e.aeat.censo.constitucion; return { ...(e.rmDatos || {}), aeat: { censo: { constitucion: c ? feES(c) : '' } } }; },
    set datos(v) { const { aeat, ...r } = v || {}; e.rmDatos = r; } };
}
async function rmLeerArch(path) {
  let b = await leerPdf(path); if (!b) { try { b = await pdfLocal(path); } catch { /* sigue */ } }
  const m = (estado.rmArch || {})[path];
  if (!b && m && AL.activo()) { try { b = await AL.leerDoc(AL.rutaDoc({ empresa: m.empresa, ej: m.ej, tipo: 'REGISTRO_MERCANTIL', nombre: m.nombre })); } catch { /* sigue */ } }
  return b ? new Blob([b]) : null;
}
const dbRM = {
  from: (t) => ({
    update: (v) => ({ eq: async (c, id) => { if (t === 'empresas') { const e = estado.empresas[id]; if (e) e.rmDatos = (({ aeat, ...r }) => r)(v.datos || {}); } else { const r = rmRegs().find((x) => x.id === id); if (r) Object.assign(r, v); } rmGuardarPronto(); return {}; } }),
    insert: async () => { rmGuardarPronto(); return {}; },
    delete: () => ({ eq: async () => { rmGuardarPronto(); return {}; } }),
  }),
  storage: { from: () => ({
    download: async (path) => { const b = await rmLeerArch(path); return b ? { data: b } : { error: { message: 'no se encuentra el archivo en el destino ni en este navegador' } }; },
    remove: async (paths) => { for (const p of paths) { await borrarPdf(p); delete (estado.rmArch || {})[p]; } rmGuardarPronto(); return {}; },
  }) },
};
async function subirRM(emp, grupo, idReg, clave, file) {
  const limpio = file.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '_'), path = `${emp}/${grupo}/${idReg}/${clave}-${limpio}`, ej = (/(\d{4})/.exec(grupo) || [])[1] || String(ejSel());
  try { await guardarPdf(path, file); (estado.rmArch ||= {})[path] = { empresa: emp, nombre: file.name, ej }; copiaDoc({ empresa: emp, ej, tipo: 'REGISTRO_MERCANTIL', nombre: file.name }, file); return { val: { nombre: file.name, path } }; } catch (err) { return { error: err.message }; }
}
async function pdfjsLib() { await abrirPdfDocInit(); return _pdfjs; }
async function leerPdfCG(file) {
  const doc = await abrirPdfDoc(file), pags = [], out = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const c = await (await doc.getPage(p)).getTextContent(), its = c.items.map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5] }));
    pags.push(its);
    const filas = []; its.filter((i) => i.str && i.str.trim()).forEach((i) => { const y = Math.round(i.y); let f = filas.find((q) => Math.abs(q.y - y) <= 3); if (!f) filas.push(f = { y, its: [] }); f.its.push({ x: i.x, s: i.str.trim() }); });
    filas.sort((a, b) => b.y - a.y).forEach((f) => out.push(f.its.sort((a, b) => a.x - b.x).map((t) => t.s).join(' ')));
    out.push(`--- página ${p} ---`);
  }
  return { texto: out.join('\n'), pags };
}
async function ocrPdfCG(file, avance) {
  if (/^image\//.test(file.type) || /\.(png|jpe?g|webp|bmp)$/i.test(file.name)) return [await textoArchivoRm(file, avance)];
  const doc = await abrirPdfDoc(file); await cargarTesseract();
  const base = new URL('./vendor/tesseract/', import.meta.url).href, w = await window.Tesseract.createWorker('spa', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, workerBlobURL: false, cacheMethod: 'none' }), txt = [];
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      if (avance) avance(`leyendo el escaneo (OCR) página ${p} de ${doc.numPages}…`);
      const pg = await doc.getPage(p), vp = pg.getViewport({ scale: 2 }), cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
      await pg.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise; txt.push((await w.recognize(cv)).data.text);
    }
  } finally { await w.terminate(); }
  return txt;
}
async function filasExcelCG(f) { if (/\.csv$/i.test(f.name)) { let t = new TextDecoder('utf-8').decode(await f.arrayBuffer()); if (t.includes('�')) t = new TextDecoder('windows-1252').decode(await f.arrayBuffer()); return leerCsv(t); } return leerXlsx(await f.arrayBuffer()); }
const COMUNES_RM = [['instancia', 'Instancia'], ['acuse', 'Acuse de entrada'], ['nota', 'Nota de despacho'], ['asiento', 'Asiento']];
const DOCS_RM = {
  rmca: [['cuentas', 'Cuentas anuales depositadas'], ['acuse', 'Acuse de entrada'], ['nota', 'Nota de despacho']], rmcert: [['cert', 'Certificación del acta de la junta'], ['acta', 'Acta de aprobación de cuentas']],
  rmaud: [['informe', 'Informe de auditoría (auditor y opinión en referencia)']], rmig: [['informe', 'Informe de gestión']], rmmem: [['memoria', 'Memoria']], rmacu: [['acuse', 'Acuse de entrada de la presentación']], rmnota: [['nota', 'Nota de despacho del depósito de cuentas']],
  rmactas: [['libro', 'Libro de actas'], ...COMUNES_RM], rmsocios: [['libro', 'Libro registro de socios'], ['escritura', 'Escritura o contrato de compraventa'], ['titular', 'Titularidad real'], ...COMUNES_RM.slice(0, 3)],
  rmlibros: [['diario', 'Libro diario'], ['mayor', 'Libro mayor'], ['sys', 'Balance de sumas y saldos'], ['bsit', 'Balance de situación'], ...COMUNES_RM],
};
const RMCG = crearRegistralCG({ db: dbRM, S: SRM, esc, render, cargar: async () => {}, empresa: rmEmpresa, puede: () => AL.puedeEscribir(), leerPdf: leerPdfCG, filasExcel: filasExcelCG, ocrPdf: ocrPdfCG, eur: (v) => `${fmt(v)} €`, subir: subirRM, docs: DOCS_RM, pdfjs: pdfjsLib, zip: zipLite, hojasXlsx: leerXlsxHojas });
const RM_TABS_CG = [['dreg', 'Datos Registrales'], ['trl', 'Titularidad Real'], ['acc', 'Organigrama'], ['rmca', 'Cuentas Anuales Presentadas'], ['rmesc', 'Escrituras'], ['rmactas', 'Actas'], ['rmsocios', 'Socios'], ['rmlibros', 'Libros'], ['rmobl', 'Plazos registrales']];
function vObligacionesRm(e) {
  const ej = ejSel(), reg = (tipo, y) => rmRegs().find((r) => r.tipo === tipo && r.empresa_id === S.empresa && r.ejercicio === y);
  const dep = reg('rmdoc', ej)?.datos?.ca?.archivo || reg('doc-rmca', ej)?.datos?.cuentas?.archivo, lib = reg('doc-rmlibros', ej)?.datos?.diario?.archivo;
  const fila = (t, f, hecho, nota) => { const d = Math.round((Date.parse(f + 'T00:00:00Z') - Date.now()) / 864e5); return `<tr><td class="enun">${esc(t)}</td><td class="c">${fechaES(f)}</td><td>${hecho ? '<span class="chip" style="background:#EAF3DE;color:#27500A">✓ hecho</span>' : d < 0 ? '<span class="chip" style="background:#FCEBEB;color:#791F1F">vencido</span>' : d <= 30 ? `<span class="chip" style="background:#FAEEDA;color:#633806">en ${d} día(s)</span>` : '<span class="chip">en plazo</span>'}</td><td class="muted">${esc(nota)}</td></tr>`; };
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Plazos registrales · ejercicio ${ej} · ${esc(e.nombre || S.empresa)}</h3><p class="muted">Ejercicio natural (cierre a 31 de diciembre). Se marcan como hechos al adjuntar los documentos en sus pestañas.</p>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Obligación</th><th>Fecha límite</th><th>Estado</th><th>Referencia</th></tr></thead><tbody>
    ${fila('Legalización de libros contables (diario y actas)', `${ej + 1}-04-30`, !!lib, 'Cuatro meses desde el cierre del ejercicio')}
    ${fila('Aprobación de las cuentas anuales por la junta general', `${ej + 1}-06-30`, false, 'Seis meses desde el cierre')}
    ${fila('Depósito de las cuentas anuales en el Registro Mercantil', `${ej + 1}-07-30`, !!dep, 'Un mes desde la aprobación de las cuentas')}</tbody></table></div></div>`;
}
const RM = {
  vistaRegistral() {
    const e = estado.empresas[S.empresa]; if (!e) return '<h2>Registro Mercantil</h2><div class="warn">Elige o crea una empresa.</div>';
    const tab = RM_TABS_CG.some((t) => t[0] === S.rmTab) ? S.rmTab : 'dreg';
    const cuerpo = tab === 'rmobl' ? vObligacionesRm(e) : RMCG.tabs[tab][2]();
    return `<h2>Registro Mercantil · ${esc(S.empresa)}</h2>${pestañas('rm', RM_TABS_CG, tab, 'data-rmtab')}<div class="rmv rmcg">${cuerpo}</div>`;
  },
  enlazar() {
    document.querySelectorAll('[data-rmtab]').forEach((a) => (a.onclick = () => { S.rmTab = a.dataset.rmtab; render(); }));
  },
};
document.addEventListener('click', (ev) => {
  if (S.vista !== 'rmer') return;
  const dz = ev.target.closest('.rmcg .dropzone'); if (dz && ev.target.tagName !== 'INPUT') { dz.querySelector('input')?.click(); return; }
  const el = ev.target.closest('.rmcg [data-act]'); if (!el) return;
  const f = RMCG.acciones[el.dataset.act] || (el.dataset.act === 'm-abrir' ? rmAbrir : null); if (!f) return;
  if (el.tagName === 'TR' && ev.target.closest('button,input,select,textarea,a')) return;
  f(el.dataset);
});
document.addEventListener('change', async (ev) => {
  const k = ev.target?.dataset?.dzkind; if (!k || !RMCG.kinds[k]) return;
  const fs = [...ev.target.files]; ev.target.value = ''; await RMCG.kinds[k](fs);
});
document.addEventListener('dragover', (ev) => { const dz = ev.target.closest?.('.rmcg .dropzone'); if (dz) { ev.preventDefault(); dz.classList.add('over'); } });
document.addEventListener('dragleave', (ev) => ev.target.closest?.('.rmcg .dropzone')?.classList.remove('over'));
document.addEventListener('drop', async (ev) => {
  const dz = ev.target.closest?.('.rmcg .dropzone'); if (!dz) return; ev.preventDefault(); dz.classList.remove('over');
  const k = dz.dataset.kind; if (k && RMCG.kinds[k]) await RMCG.kinds[k]([...ev.dataTransfer.files]);
});
async function rmAbrir(d) {
  const w = window.open('', '_blank'), nombre = ((estado.rmArch || {})[d.path] || {}).nombre || String(d.path).split('/').pop(), b = await rmLeerArch(d.path);
  if (!b) { if (w) w.close(); toast('No se encuentra el archivo en el destino ni en este navegador.'); return; }
  const t = /\.pdf$/i.test(nombre) ? 'application/pdf' : /\.(png|jpe?g)$/i.test(nombre) ? 'image/' + nombre.split('.').pop().toLowerCase().replace('jpg', 'jpeg') : '', url = URL.createObjectURL(new Blob([b], { type: t }));
  if (/pdf|image/.test(t)) { if (w) w.location = url; else window.open(url, '_blank'); } else { if (w) w.close(); const l = document.createElement('a'); l.href = url; l.download = nombre; l.click(); }
}
// ---------- Administración › Información: todos los archivos (Excel, PDF, CSV…) que ha cargado la app, por tipo y por periodo, con botón para quitarlos ----------
const ARCH_TABS = [['LIBROS_IVA', 'Libros de IVA'], ['SII', 'Libros SII'], ['PRESENTADAS', 'PDF presentados'], ['NOMINAS', 'Nóminas'], ['CUENTAS', 'Mayor contable'], ['BALANCES_IS', 'Balances de sumas y saldos'], ['CENSO_AEAT', 'Información tributaria AEAT'], ['CALENDARIO', 'Calendario del contribuyente'],
  ['MODELO_200', 'Modelo 200 presentado'], ['MODELO_592', 'Modelo 592'], ['MODELO_A22', 'Modelo A22'], ['INTRASTAT', 'Intrastat'], ['FUNDAE', 'Cursos FUNDAE'], ['IMPUESTOS_LOCALES', 'Tributos locales'], ['DUA', 'DUA-H1'], ['REGISTRO_MERCANTIL', 'Registro Mercantil'], ['OTROS', 'Otros documentos']];
const MESN_A = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
function vArchivos() {
  if (!S.empresa) return '<h2>Información</h2><div class="warn">Elige o crea una empresa.</div>';
  const todos = (estado.archivos || []).filter((a) => a.empresa === S.empresa), tab = S.archTab || 'LIBROS_IVA', nT = (t) => todos.filter((a) => a.tipo === t).length;
  const items = ARCH_TABS.map(([k, l]) => [k, nT(k) ? `${l} (${nT(k)})` : l]);
  const L = todos.filter((a) => a.tipo === tab), clave = (a) => a.per || a.ej || '';
  const grupos = [...new Set(L.map(clave))].sort().reverse();
  const nomP = (k) => { const m = /^(\d{4})-(\d{2})$/.exec(k); return m ? `${MESN_A[+m[2] - 1][0].toUpperCase()}${MESN_A[+m[2] - 1].slice(1)} ${m[1]}` : k ? `Ejercicio ${k}` : 'Sin periodo'; };
  const kb = (n) => (n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');
  const filas = grupos.map((g) => `<tr class="cens-sec"><td colspan="5"><b>${esc(nomP(g))}</b> · ${L.filter((a) => clave(a) === g).length} archivo(s)</td></tr>`
    + L.filter((a) => clave(a) === g).sort((a, b) => a.nombre.localeCompare(b.nombre)).map((a) => `<tr><td><a class="lnk" data-archabrir="${esc(a.id)}">${esc(a.nombre)}</a></td><td class="c">${esc(a.ej || '')}</td><td class="n">${kb(a.tam)}</td><td class="c">${esc(String(a.fecha || '').slice(0, 10).split('-').reverse().join('/'))}</td><td class="c noprint"><button class="btn" data-archdel="${esc(a.id)}">Quitar</button></td></tr>`).join('')).join('');
  return `<h2>Información · ${esc(S.empresa)}</h2>${pestañas('arch', items, tab, 'data-itab')}
  <div class="drop noprint" id="dropArch">Suelta aquí archivos de <b>${esc(ARCH_TABS.find((t) => t[0] === tab)[1])}</b> (Excel, PDF, CSV…) para guardarlos o <button class="btn p" id="archElegir">Elegir archivo</button><input id="archFile" type="file" multiple hidden>
    <div class="muted">Aquí se guardan también, solos, los archivos que cargas en el resto de la aplicación. Se ordenan por periodo (el del nombre del archivo o el ejercicio). «Quitar» borra el archivo guardado; los datos ya leídos en la aplicación no cambian.</div></div>
  <div class="card cens-aeat"><h3 style="margin-top:0">${esc(ARCH_TABS.find((t) => t[0] === tab)[1])} · ${L.length} archivo(s)</h3>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Archivo</th><th>Ejercicio</th><th>Tamaño</th><th>Guardado</th><th class="noprint"></th></tr></thead><tbody>${filas || '<tr><td colspan="5" class="c muted">Todavía no hay archivos de este tipo.</td></tr>'}</tbody></table></div></div>`;
}
// ---------- Administración › Pagos Domiciliados (de ContaGestión): todas las empresas × banco × fecha de cargo, de lo que se presenta con domiciliación ----------
const BANCOS_ES = { 2085: 'IBERCAJA', '0049': 'SANTANDER', '0182': 'BBVA', 2100: 'CAIXABANK', '0081': 'SABADELL', 3058: 'CAJAMAR', 2103: 'UNICAJA', '0128': 'BANKINTER', '0075': 'POPULAR', '0030': 'BANCO ESPAÑOL DE CRÉDITO', '0073': 'OPENBANK', 1465: 'ING', '0487': 'GLOBALCAJA', 3023: 'CAJA RURAL DE GRANADA' };
const bancoDe = (iban) => BANCOS_ES[String(iban || '').replace(/\s/g, '').slice(4, 8)] || '';
const MODS_PAGO = ['111', '115', '123', '303', '200', '202', '583', '592'];
const MES_LP = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
function calcPagos() {
  const ej = ejSel(), m = S.pgMes || (/^\d{4}-(\d{2})$/.test(S.sel) ? +S.sel.slice(5) : /^\d{4}-T(\d)$/.test(S.sel) ? +S.sel.slice(6) * 3 : Math.max(1, new Date().getMonth()));
  const y2 = m === 12 ? ej + 1 : ej, m2 = m === 12 ? 1 : m + 1, claveP = `${ej}-${String(m).padStart(2, '0')}`, f2 = (n) => String(n).padStart(2, '0');
  const est = (estado.pagosEst ||= {}), man = ((estado.pagosMan ||= {})[claveP] ||= {});
  const todas = Object.keys(estado.empresas).sort().map((emp) => {
    const e = estado.empresas[emp];
    const its = presentacionesDe(emp, y2).filter((x) => MODS_PAGO.includes(x.m) && x.f.slice(0, 7) === `${y2}-${f2(m2)}`).map((x) => ({ ...x, emp, imp: importeItem(emp, x) })).filter((x) => x.imp !== null && x.imp > 0.005)
      .map((x) => { const iban = (((e.pago || {})[x.m] || {}).iban) || e.iban || '', k = `${emp}|${x.m}|${x.per}`; return { ...x, k, banco: bancoDe(iban) || (iban ? iban.replace(/\s/g, '').slice(0, 8) : 'Sin banco'), estado: est[k] || 'dom' }; });
    return { emp, e, its };
  });
  const items = todas.flatMap((t) => t.its), bancos = [...new Set(items.filter((i) => i.estado === 'dom').map((i) => i.banco))].sort((a, b) => (a === 'Sin banco') - (b === 'Sin banco') || a.localeCompare(b));
  const fechas = [...new Set(items.filter((i) => i.estado === 'dom').map((i) => i.f))].sort();
  const filas = todas.map(({ emp, e, its }) => {
    const c = {}; let pagAuto = 0, pendAuto = 0;
    its.forEach((i) => { if (i.estado === 'pag') pagAuto = r2n(pagAuto + i.imp); else if (i.estado === 'pend') pendAuto = r2n(pendAuto + i.imp); else { const k = `${i.banco}|${i.f}`; c[k] = r2n((c[k] || 0) + i.imp); } });
    const mm = man[emp] || {}, pagadoMan = +mm.pagado || 0, pendMan = +mm.pend || 0, pagado = r2n(pagAuto + pagadoMan), pend = r2n(pendAuto + pendMan);
    return { emp, e, c, pagado, pend, pagadoMan, pendMan, pagAuto, pendAuto, tot: r2n(Object.values(c).reduce((s, v) => s + v, 0) + pagado + pend), n: its.length };
  });
  return { ej, m, y2, m2, claveP, bancos, fechas, filas, items, titulo: `${MES_LP[m - 1].toUpperCase()} ${ej} - ${Math.ceil(m / 3)}º TRIMESTRE ${String(ej).slice(2)}` };
}
function vPagosDom() {
  if (!Object.keys(estado.empresas).length) return '<h2>Pagos Domiciliados</h2><div class="warn">Todavía no hay empresas.</div>';
  const P = calcPagos(), nF = Math.max(1, P.fechas.length), fd = (f) => f.split('-').reverse().join('/');
  const celdas = (fr) => P.bancos.map((b) => P.fechas.map((t) => { const v = fr.c[`${b}|${t}`]; return `<td class="n">${v ? fmt(v) : '-'}</td>`; }).join('') || '<td class="n">-</td>').join('');
  const inp = (fr, k, v) => `<input class="presin" inputmode="decimal" style="text-align:right;width:10ch" data-pgman="${P.claveP}|${esc(fr.emp)}|${k}" value="${v ? fmt(v) : ''}" placeholder="-">`;
  const mcel = (fr, k, auto, man) => `<td class="n">${auto ? `<span class="muted">${fmt(auto)} + </span>` : ''}${inp(fr, k, man)}</td>`;
  const totCol = (b, t) => r2n(P.filas.reduce((s, fr) => s + (fr.c[`${b}|${t}`] || 0), 0));
  const filas = P.filas.map((fr) => `<tr><td class="enun"><b>${esc(fr.emp)}</b> <span class="muted">${esc(fr.e.nombre || '')}</span></td>${celdas(fr)}${mcel(fr, 'pagado', fr.pagAuto, fr.pagadoMan)}${mcel(fr, 'pend', fr.pendAuto, fr.pendMan)}<td class="n"><b>${fmt(fr.tot)}</b></td></tr>`).join('');
  const det = P.items.sort((a, b) => a.emp.localeCompare(b.emp) || a.m.localeCompare(b.m)).map((i) => `<tr><td>${esc(i.emp)}</td><td class="c">Modelo ${esc(i.m)}</td><td class="c">${esc(i.per)}</td><td class="c">${fd(i.f)}</td><td class="n">${fmt(i.imp)}</td><td>${esc(i.banco)}</td>
    <td class="c"><select class="presin" data-pgest="${esc(i.k)}">${[['dom', 'Domiciliado'], ['pag', 'Pagado'], ['pend', 'Pendiente de pago']].map(([v, t]) => `<option value="${v}"${i.estado === v ? ' selected' : ''}>${t}</option>`).join('')}</select></td></tr>`).join('');
  return `<h2>Pagos Domiciliados</h2>
  <div class="card cens-aeat"><h3 style="margin-top:0">PAGOS DOMICILIADOS <span class="muted">· ${esc(P.titulo)}</span></h3>
    <div class="bar noprint">Periodo <select id="pgMes" class="presin">${MES_LP.map((n, i) => `<option value="${i + 1}"${P.m === i + 1 ? ' selected' : ''}>${n} ${P.ej}</option>`).join('')}</select> <span class="muted">se cargan en ${MES_LP[P.m2 - 1].toLowerCase()} de ${P.y2}</span></div>
    <p class="muted">Importes de los impuestos que se presentan con domiciliación el mes siguiente, calculados con los libros, las nóminas y el balance de cada empresa. Fecha de cargo: último día de presentación de cada impuesto; banco: el de la cuenta del modelo (Empresa › Datos o Pendiente de presentación). Cada impuesto va a una sola columna según su estado (Domiciliado → su banco y fecha · Pagado · Pendiente de pago), que eliges en el detalle de abajo; en Pagado y Pendiente también puedes añadir un importe a mano.</p>
    <div class="cens-wrap" style="overflow:auto"><table class="dash-tab"><thead><tr><th rowspan="2">Empresa</th>${P.bancos.map((b) => `<th colspan="${nF}">${esc(b.toUpperCase())}</th>`).join('')}<th rowspan="2">PAGADO</th><th rowspan="2">PENDIENTE DE PAGO</th><th rowspan="2">TOTALES</th></tr>
      <tr>${P.bancos.map(() => P.fechas.map((t) => `<th>${fd(t)}</th>`).join('') || '<th>-</th>').join('')}</tr></thead><tbody>${filas}
      <tr class="cens-tot"><td><b>TOTALES</b></td>${P.bancos.map((b) => P.fechas.map((t) => `<td class="n"><b>${fmt(totCol(b, t))}</b></td>`).join('') || '<td></td>').join('')}<td class="n"><b>${fmt(r2n(P.filas.reduce((s, f) => s + f.pagado, 0)))}</b></td><td class="n"><b>${fmt(r2n(P.filas.reduce((s, f) => s + f.pend, 0)))}</b></td><td class="n"><b>${fmt(r2n(P.filas.reduce((s, f) => s + f.tot, 0)))}</b></td></tr></tbody></table></div></div>
  <div class="card cens-aeat"><h3 style="margin-top:0">Detalle del mes · ${P.items.length} impuesto(s)</h3>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Empresa</th><th>Modelo</th><th>Periodo</th><th>Fecha de cargo</th><th>Importe</th><th>Banco</th><th>Estado</th></tr></thead><tbody>${det || '<tr><td colspan="7" class="c muted">No hay impuestos con importe a pagar que se carguen en este mes.</td></tr>'}</tbody></table></div></div>`;
}
// ---------- Empresa › Tipo Empresa y Umbrales (de ContaGestión): gran empresa / pyme por ejercicio y otros límites que cambian las obligaciones ----------
const LIM_VOL = 6010121.04, LIM_INCN = 10000000, LIM_583 = 500000, LIM_347 = 3005.06, TIPOS_EMP = { 'Gran empresa': 'Gran empresa (mensual)', PYME: 'Pyme (trimestral)' };
const tipoEmpEj = (e, y) => ((e && e.tipoEj) || {})[y] || (e && e.tipo) || '';
function umbData(e) {
  const emp = S.empresa, ej = ejSel(), pers = periodosDe(emp), L = pers.length ? procesar(lineasDe(emp, pers)).lineas : [];
  const fuera = (c) => /^(R\.)?I\./.test(c || '');
  const volLibro = (y) => { let v = 0, n = 0; for (const l of L) { if (l.libro !== 'S' || String(l.fecha || '').slice(0, 4) !== String(y) || fuera(l.cod)) continue; v += +l.base || 0; n++; } return n ? r2n(v) : null; };
  const incn = (y) => { const s = (e.sys || {})[y], b = s && (s.FIN || s['3P'] || s['2P'] || s['1P']); if (!b || !b.cuentas || !b.cuentas.length) return null; const v = r2n(-b.cuentas.filter((c) => String(c.cuenta).startsWith('70')).reduce((a, c) => a + (+c.previo || 0), 0)); return v > 0 ? v : null; };
  const vol = (y) => { const l = volLibro(y); if (l !== null) return { v: l, f: 'libro' }; const b = incn(y); return b !== null ? { v: b, f: 'balance' } : { v: null, f: '' }; };
  const terceros347 = (libro) => { const M = new Map(); for (const l of L) { if (l.libro !== libro || String(l.fecha || '').slice(0, 4) !== String(ej) || fuera(l.cod) || /\.UE\.|^(R|S)\.UE/.test(l.cod || '')) continue; const k = String(l.nif || '').toUpperCase() || `SIN-NIF|${l.nombre || ''}`; M.set(k, (M.get(k) || 0) + (+l.base || 0) + (+l.cuota || 0)); } return [...M.values()].map(r2n); };
  const p583 = (() => { const y = ej - 1, d = (e.m583 || {})[y]; try { return d && d.inst ? r2n(d.inst.reduce((s, i) => s + (i.q || []).reduce((a, x) => a + (+x || 0), 0), 0)) : null; } catch { return null; } })();
  return { ej, vol, incn, terceros347, p583, hayLibros: L.length > 0 };
}
function vTipoEmpresa() {
  const e = estado.empresas[S.empresa]; if (!e) return '<div class="warn">Elige o crea una empresa.</div>';
  const D = umbData(e), ej = D.ej, money = (v) => fmt(v);
  const filas = [ej + 1, ej, ej - 1, ej - 2, ej - 3].map((y) => {
    const ref = D.vol(y - 1), prev = y === ej + 1, prop = ref.v === null ? null : ref.v > LIM_VOL ? 'Gran empresa' : 'PYME', puesto = (e.tipoEj || {})[y] || '', efec = puesto || e.tipo || '';
    const est = !prop ? ['', 'Sin datos'] : !efec ? ['a', 'Sin tipo'] : prop === efec ? ['v', 'Coincide'] : ['a', `Debería ser ${prop}`];
    const sel = `<select class="presin" data-umbtipo="${y}"><option value="">Como en Datos generales${e.tipo ? ` (${esc(e.tipo)})` : ''}</option>${Object.entries(TIPOS_EMP).map(([k, t]) => `<option value="${k}"${k === puesto ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
    const col = { v: 'background:#EAF3DE;color:#27500A', a: 'background:#FAEEDA;color:#633806', '': 'background:#eee;color:#555' }[est[0]];
    return `<tr${y === ej ? ' style="background:#fff6d6"' : ''}><td class="c"><b>${y}</b>${prev ? ' <span class="muted">previsión</span>' : y === ej ? ' <span class="muted">abierto</span>' : ''}</td>
      <td class="n">${ref.v === null ? '—' : money(ref.v)}<div class="muted">${ref.f === 'libro' ? `facturas emitidas ${y - 1}${prev ? ' (hasta ahora)' : ''}` : ref.f === 'balance' ? `cifra de negocios ${y - 1} (aprox.)` : `sin libro ni balance de ${y - 1}`}</div></td>
      <td>${prop ? `<b>${esc(TIPOS_EMP[prop])}</b>` : '—'}</td><td class="in">${sel}</td><td class="c"><span class="chip" style="${col}">${est[1]}</span>${prop && prop !== efec ? ` <button class="btn p" data-umbaplicar="${y}|${prop}">Aplicar ${esc(prop)}</button>` : ''}</td></tr>`;
  }).join('');
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Tipo de empresa por ejercicio · ${esc(e.nombre || S.empresa)}</h3>
    <p class="muted">Cada ejercicio la empresa es gran empresa (periodos mensuales) o pyme (trimestrales) según el volumen de operaciones del año anterior: más de ${money(LIM_VOL)} € = gran empresa. La app propone el tipo y tú lo confirmas con el botón; puedes fijarlo a mano en cualquier ejercicio. El tipo de Datos generales vale para los ejercicios en los que no fijes ninguno aquí.</p>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Ejercicio</th><th>Volumen de operaciones del año anterior</th><th>Corresponde</th><th>Aplicado</th><th>Estado</th></tr></thead><tbody>${filas}</tbody></table></div>
    <p class="muted">Volumen de operaciones: base imponible de las facturas emitidas del año (con exentas y rectificativas), sin retenciones; si no hay libro de ese año se usa la cifra de negocios del balance, de forma aproximada. En la fila de previsión solo cuentan las facturas hasta ahora.</p></div>`;
}
function vUmbrales() {
  const e = estado.empresas[S.empresa]; if (!e) return '<div class="warn">Elige o crea una empresa.</div>';
  const D = umbData(e), ej = D.ej, money = (v) => fmt(v), color = (p) => (p > 100 ? 'r' : p >= 80 ? 'a' : 'v');
  const fila = (tit, sub, valor, pct, etiqueta, detalle = '') => { const c = color(pct), col = { r: '#c0392b', a: '#e0a31a', v: '#2e8b57' }[c];
    return `<tr><td><b>${tit}</b><div class="muted">${sub}</div></td><td style="width:220px"><div style="background:#e8eef4;border-radius:8px;height:10px"><i style="display:block;height:10px;border-radius:8px;background:${col};width:${Math.min(100, Math.max(2, pct))}%"></i></div></td><td class="n"><b>${valor}</b>${detalle ? `<div class="muted">${detalle}</div>` : ''}</td><td class="c"><span class="chip" style="background:${col};color:#fff">${etiqueta}</span></td></tr>`; };
  const al = [], v0 = D.vol(ej);
  if (v0.v !== null) { const p = v0.v / LIM_VOL * 100; al.push(fila(`Volumen de operaciones ${ej}`, `${money(LIM_VOL)} € → el año siguiente pasa a gran empresa (mensual)`, `${money(v0.v)} €`, p, p > 100 ? 'Superado' : `${Math.round(p)} %`, v0.f === 'balance' ? 'cifra de negocios (aprox.)' : 'facturas emitidas hasta ahora')); }
  const i1 = D.incn(ej - 1); if (i1 !== null) { const p = i1 / LIM_INCN * 100; al.push(fila(`Cifra de negocios ${ej - 1}`, `${money(LIM_INCN)} € → deja de ser empresa de reducida dimensión y el 202 va al 24 %`, `${money(i1)} €`, p, p > 100 ? 'Superado' : `${Math.round(p)} %`)); }
  if (D.p583 !== null) { const p = D.p583 / LIM_583 * 100; al.push(fila(`Producción eléctrica ${ej - 1} (modelo 583)`, `${money(LIM_583)} € → cuatro pagos fraccionados en vez de pago único`, `${money(D.p583)} €`, p, p > 100 ? 'Superado' : `${Math.round(p)} %`)); }
  const t347 = [...D.terceros347('S'), ...D.terceros347('R')], sobre = t347.filter((v) => Math.abs(v) > LIM_347).length, cerca = t347.filter((v) => Math.abs(v) >= LIM_347 * 0.8 && Math.abs(v) <= LIM_347).length;
  if (t347.length) al.push(fila(`Modelo 347 · ${ej}`, `${money(LIM_347)} € por tercero y año`, `${sobre} declarables`, sobre ? 100 : cerca ? 85 : 10, cerca ? `${cerca} cerca` : sobre ? 'Revisar' : 'Sin riesgo', `${cerca} terceros entre el 80 y el 100 % del límite`));
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Límites que cambian las obligaciones · ${esc(e.nombre || S.empresa)}</h3>${al.length ? `<div class="cens-wrap"><table class="dash-tab"><tbody>${al.join('')}</tbody></table></div>` : '<p class="muted">Sin datos: carga los libros de IVA, el balance de sumas y saldos o el modelo 583.</p>'}
    <p class="muted">Verde: por debajo del 80 % del límite · ámbar: entre el 80 y el 100 % · rojo: superado.</p></div>`;
}
// ---------- Modelos 347 y 390 (de ContaGestión) ----------
function lineasAnio(emp, ej) { const pers = periodosDe(emp).filter((p) => p.startsWith(String(ej))); return pers.length ? procesar(lineasDe(emp, pers)).lineas : []; }
function v347() {
  const e = estado.empresas[S.empresa]; if (!e) return '<div class="warn">Elige o crea una empresa.</div>';
  const ej = ejSel(), L = lineasAnio(S.empresa, ej); if (!L.length) return '<div class="warn">Sin datos: carga los libros de IVA (emitidas y recibidas).</div>';
  const fuera = (c) => /^(R\.)?I\./.test(c || '') || /\.UE\.|^(R|S)\.UE/.test(c || ''), sinAc = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const calcular = (libro, clave) => { const M = new Map(); for (const l of L) { if (l.libro !== libro || fuera(l.cod)) continue; const k = String(l.nif || '').toUpperCase() || `SIN-NIF|${l.nombre || ''}`, t = Math.ceil(+String(l.fecha).slice(5, 7) / 3) - 1; let o = M.get(k); if (!o) M.set(k, (o = { nif: l.nif || '', nombre: l.nombre || '', clave, q: [0, 0, 0, 0], n: 0 })); o.q[t] += (+l.base || 0) + (+l.cuota || 0); o.n++; if (!o.nombre && l.nombre) o.nombre = l.nombre; } return [...M.values()].map((o) => ({ ...o, q: o.q.map(r2n), total: r2n(o.q.reduce((a, b) => a + b, 0)) })).sort((a, b) => Math.abs(b.total) - Math.abs(a.total)); };
  const B = calcular('S', 'B'), A = calcular('R', 'A'), ver = S.m347Ver || 'sobre', q = sinAc(S.m347Q || '').trim(), sobre = (o) => Math.abs(o.total) > LIM_347;
  const tabla = (lista, tit, cab) => { const sup = lista.filter(sobre), tot = r2n(sup.reduce((a, o) => a + o.total, 0)), vis = ver === 'sobre' ? sup : lista;
    return `<div class="card cens-aeat"><h3 style="margin-top:0">${tit}</h3><p class="muted">${sup.length} declarables de ${lista.length} terceros · total declarable <b>${fmt(tot)}</b></p>
      <div class="cens-wrap" style="max-height:62vh;overflow:auto"><table class="dash-tab"><thead><tr><th>NIF</th><th>${cab}</th><th>1T</th><th>2T</th><th>3T</th><th>4T</th><th>Total año</th></tr></thead><tbody>
      ${vis.map((o) => `<tr data-b="${esc(sinAc(o.nif + ' ' + o.nombre))}"${q && !sinAc(o.nif + ' ' + o.nombre).includes(q) ? ' style="display:none"' : ''} title="${o.n} factura(s)${sobre(o) ? '' : ' · no llega al límite'}"><td>${esc(o.nif || '—')}${o.nif ? '' : ' <span class="d-ko">sin NIF</span>'}</td><td>${esc(o.nombre)}</td>${o.q.map((v) => `<td class="n">${Math.abs(v) < 0.005 ? '-' : fmt(v)}</td>`).join('')}<td class="n"><b>${fmt(o.total)}</b></td></tr>`).join('') || '<tr><td colspan="7" class="c muted">Ninguno.</td></tr>'}</tbody></table></div></div>`; };
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Modelo 347 · Operaciones con terceros · ${esc(e.nombre || S.empresa)} · ${ej}</h3>
    <div class="bar noprint"><select id="m347Ver" class="presin"><option value="sobre"${ver === 'sobre' ? ' selected' : ''}>Solo los que superan ${fmt(LIM_347)} €</option><option value="todos"${ver === 'todos' ? ' selected' : ''}>Todos los terceros</option></select>
      <input id="m347Q" class="presin" type="search" style="text-align:left;width:34ch" placeholder="🔍 Buscar por NIF o nombre…" value="${esc(S.m347Q || '')}" autocomplete="off"></div>
    <p class="muted">Importes con IVA incluido (base + cuota), por tercero y trimestre. A la izquierda clientes (clave B, emitidas) y a la derecha proveedores (clave A, recibidas).</p></div>
    <div class="m349wrap" id="m347Cols"><div class="m349izq">${tabla(B, 'Clientes · clave B', 'Cliente')}</div><div class="m349izq">${tabla(A, 'Proveedores · clave A', 'Proveedor')}</div></div>
    <p class="muted">Cálculo desde los libros de IVA cargados del ejercicio: se suman base y cuota de cada NIF (con rectificativas en negativo) y se declara el tercero cuyo total anual supera ${fmt(LIM_347)} €. Quedan fuera las retenciones y las operaciones intracomunitarias (van en el 349). No se incluyen los cobros en efectivo superiores a 6.000 € ni los arrendamientos de locales (que piden la referencia catastral), ni se descuentan las operaciones de Hacienda o Seguridad Social: revísalo antes de presentar.</p>`;
}
function v390() {
  const e = estado.empresas[S.empresa]; if (!e) return '<div class="warn">Elige o crea una empresa.</div>';
  const ej = ejSel(), trim = tipoEmpEj(e, ej) === 'PYME' || !tipoEmpEj(e, ej), f2 = (n) => String(n).padStart(2, '0');
  if (!periodosDe(S.empresa).some((p) => p.startsWith(String(ej)))) return '<div class="warn">Sin datos: carga los libros de IVA con los botones EMITIDAS y RECIBIDAS.</div>';
  const MES_U = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const CAT = [
    { sec: 'IVA DEVENGADO' },
    { grp: 'NACIONAL · Régimen General', codes: [['R.NC.NR', 21], ['R.NC.RD', 10], ['R.NC.RDN', 5], ['R.NC.SR', 4], ['R.NC.SRN', 2]] },
    { grp: 'NACIONAL · Recargo de Equivalencia', codes: [['R.RC.NR', 5.2], ['R.RC.RD', 1.4], ['R.RC.SR', 0.5]] },
    { sub: 'TOTAL VENTAS SUJETAS Y NO EXENTAS', id: 'VSNE' },
    { grp: 'NACIONAL EXENTO · Artículo 20 LIVA', codes: [['R.NC.EX', 0]] }, { grp: 'EXPORTACIONES · Artículo 21 LIVA', codes: [['R.EX', 0]] }, { grp: 'ENTREGAS INTRACOM. · Artículo 25 LIVA', codes: [['R.UE', 0]] }, { grp: 'ISP · Artículo 84. Uno. 2º', codes: [['R.ISP', 0]] },
    { sub: 'TOTAL VENTAS SUJETAS Y EXENTAS', id: 'VSE' },
    { grp: 'NO SUJETAS · Artículos 7º - 14º', codes: [['R.NAC.NS', 0]] }, { grp: 'NO SUJETAS · N.S.R.L.', codes: [['R.UE.S', 0]] },
    { sub: 'TOTAL VENTAS NO SUJETAS', id: 'VNS' },
    { grp: 'AUTOREPERCUTIDO · Intracomunitarias Bienes', codes: [['R.UE.NR', 21], ['R.UE.RD', 10], ['R.UE.SR', 4]] }, { grp: 'AUTOREPERCUTIDO · Intracomunitarias Servicios', codes: [['R.UE.NR.SR', 21], ['R.UE.RD.SR', 10], ['R.UE.SR.SR', 4]] },
    { grp: 'AUTOREPERCUTIDO · Inversión Sujeto Pasivo', codes: [['S.NC.ISP.A', 21], ['R.ISP.NR', 21], ['R.ISP.RD', 10]] },
    { sub: 'TOTAL IVA AUTOREPERCUTIDO - CARGO REVERTIDO', id: 'AUTO' },
    { otros: 'rep' },
    { verde: 'TOTAL IVA DEVENGADO', id: 'DEV', de: ['VSNE', 'AUTO', 'OTROS_rep'] },
    { sec: 'IVA SOPORTADO' },
    { grp: 'NACIONAL · Régimen General', codes: [['S.NC.NR', 21], ['S.NC.RD', 10], ['S.NC.RDN', 5], ['S.NC.SR', 4], ['S.NC.SRN', 2]] }, { grp: 'NACIONAL · Inversión Sujeto Pasivo', codes: [['S.NC.ISP', 21], ['S.ISP.NR', 21], ['S.ISP.RD', 10]] }, { grp: 'NACIONAL · Bienes Inversión', codes: [['IN.NR', 21], ['IN.RD', 10], ['IN.SR', 4]] },
    { sub: 'TOTAL COMPRAS SUJETAS Y NO EXENTAS', id: 'CSNE' },
    { grp: 'ADQUISICIONES INTRACOMUNITARIAS · Bienes', codes: [['S.UE.NR', 21], ['S.UE.RD', 10], ['S.UE.SR', 4]] }, { grp: 'ADQUISICIONES INTRACOMUNITARIAS · Servicios', codes: [['S.UE.NR.SR', 21], ['S.UE.RD.SR', 10], ['S.UE.SR.SR', 4]] },
    { grp: 'NACIONAL EXENTO · Artículo 20 LIVA', codes: [['S.NC.EX', 0]] }, { grp: 'IMPORTACIONES · Artículo 21 LIVA', codes: [['S.EX.NR', 0], ['S.EX.RD', 0], ['S.EX.SR', 0]] },
    { sub: 'TOTAL COMPRAS SUJETAS Y EXENTAS', id: 'CSE' },
    { grp: 'NO SUJETO · N.S.R.L.', codes: [['S.NAC.NS', 0]] },
    { sub: 'TOTAL COMPRAS NO SUJETAS', id: 'CNS' },
    { grp: 'IVA DIFERIDO · H1', codes: [['DUA', 21], ['DUARED', 10]] }, { grp: 'IVA DIFERIDO · Complementarias H1', codes: [['DUALCNR', 21], ['DUALCRED', 10]] },
    { sub: 'TOTAL IVA DIFERIDO DUAS - H1', id: 'DUA' },
    { otros: 'sop' },
    { verde: 'TOTAL IVA DEDUCIBLE', id: 'DED', de: ['CSNE', 'CSE', 'CNS', 'DUA', 'OTROS_sop'] },
    { verde: 'DIFERENCIA IVA DEVENGADO − IVA DEDUCIBLE', id: 'DIF', resta: ['DEV', 'DED'] },
    { cmp: 'Comprobación: resultado del 303 del periodo (casilla 46)' },
  ];
  const COD = new Set(CAT.flatMap((x) => (x.codes ? x.codes.map((k) => k[0]) : [])));
  const pers = trim ? ['1T', '2T', '3T', '4T'] : Array.from({ length: 12 }, (_, i) => f2(i + 1));
  const T = pers.map((p) => {
    const ms = /T$/.test(p) ? [0, 1, 2].map((i) => `${ej}-${f2((+p[0] - 1) * 3 + i + 1)}`) : [`${ej}-${p}`], L = procesar(lineasDe(S.empresa, ms.filter((m) => periodosDe(S.empresa).includes(m)))).lineas;
    const K = {}, O = { rep: { base: 0, cuota: 0 }, sop: { base: 0, cuota: 0 } };
    L.forEach((l) => {
      let k = String(l.cod || '').trim().toUpperCase(); if (!COD.has(k) && /\.SR$/.test(k) && COD.has(k.slice(0, -3))) k = k.slice(0, -3); if (/^(R\.)?I\./.test(k)) return;
      if (COD.has(k)) { const o = (K[k] ||= { base: 0, cuota: 0 }); o.base = r2n(o.base + (+l.base || 0)); o.cuota = r2n(o.cuota + (+l.cuota || 0)); } else { const o = O[l.libro === 'S' ? 'rep' : 'sop']; o.base = r2n(o.base + (+l.base || 0)); o.cuota = r2n(o.cuota + (+l.cuota || 0)); }
    });
    let c = {}; try { c = L.length ? calcular303(L).c : {}; } catch { c = {}; }
    return { n: L.length, K, O, c };
  });
  const hayOtros = (s) => T.some((x) => Math.abs(x.O[s].base) > 0.004 || Math.abs(x.O[s].cuota) > 0.004);
  const F = [], tot = {}; let blq = [];
  CAT.forEach((it) => {
    if (it.sec) { F.push({ sec: it.sec }); return; }
    if (it.grp) { it.codes.forEach(([k, t], i) => { const r = { txt: i === 0 ? it.grp : '', cod: k, tipo: t, g: (x) => x.K[k] || { base: 0, cuota: 0 } }; F.push(r); blq.push(r); }); return; }
    if (it.otros) { const s = it.otros; if (!hayOtros(s)) { tot[`OTROS_${s}`] = null; return; } const r = { txt: 'OTROS CÓDIGOS (fuera del catálogo)', cod: '…', tipo: null, g: (x) => x.O[s] }; F.push(r); tot[`OTROS_${s}`] = [r]; return; }
    if (it.sub) { const rs = blq; blq = []; tot[it.id] = rs; F.push({ txt: it.sub, sub: true, g: (x) => ({ base: r2n(rs.reduce((a, r) => a + r.g(x).base, 0)), cuota: r2n(rs.reduce((a, r) => a + r.g(x).cuota, 0)) }) }); return; }
    if (it.verde && it.de) { const rs = it.de.flatMap((k) => tot[k] || []); tot[it.id] = rs; F.push({ txt: it.verde, verde: true, g: (x) => ({ base: null, cuota: r2n(rs.reduce((s, r) => s + r.g(x).cuota, 0)) }) }); return; }
    if (it.verde && it.resta) { const [a, b] = it.resta.map((k) => tot[k] || []); F.push({ txt: it.verde, verde: true, dif: true, g: (x) => ({ base: null, cuota: r2n(a.reduce((s, r) => s + r.g(x).cuota, 0) - b.reduce((s, r) => s + r.g(x).cuota, 0)) }) }); return; }
    if (it.cmp) F.push({ txt: it.cmp, cmp: true, g: (x) => ({ base: null, cuota: +x.c['46'] || 0 }) });
  });
  F.push({ sec: 'LIQUIDACIÓN (casillas del 303 de cada periodo)' });
  [['66', 'Atribuible a la Administración del Estado'], ['77', 'IVA a la importación liquidado por la Aduana pendiente de ingreso'], ['110', 'Cuotas a compensar pendientes de periodos previos', 'ini'], ['78', 'Cuotas a compensar de periodos previos aplicadas en este periodo'], ['87', 'Cuotas a compensar de periodos previos pendientes para periodos posteriores', 'fin'], ['69', 'Resultado']].forEach(([n, t, saldo]) => F.push({ txt: t, cod: `Casilla ${n}`, saldo, sub: n === '69', g: (x) => ({ base: null, cuota: r2n(+x.c[n] || 0) }) }));
  const ver = S.v390 || (trim ? 'trim' : 'mes'), todos = pers.map((_, i) => i);
  const grupos = ver === 'mes' && !trim ? pers.map((p, i) => ({ t: MES_U[i], idx: [i] })) : ver === 'trim' ? ['1T', '2T', '3T', '4T'].map((q, k) => ({ t: q, idx: trim ? [k] : [k * 3, k * 3 + 1, k * 3 + 2] })) : [];
  const cols = grupos.concat([{ t: `Año ${ej}`, idx: todos, ano: true }]);
  const val = (r, idx) => { const L = idx.filter((i) => T[i].n); if (!L.length) return null; if (r.saldo) return r.g(T[r.saldo === 'ini' ? L[0] : L[L.length - 1]]); let b = null, q = 0; L.forEach((i) => { const v = r.g(T[i]); if (v.base !== null && v.base !== undefined) b = (b || 0) + (v.base || 0); q += v.cuota || 0; }); return { base: b === null ? null : r2n(b), cuota: r2n(q) }; };
  const nz = (v) => (v === null || v === undefined || Math.abs(v) < 0.005 ? '<span class="muted">-</span>' : fmt(v)), dif = F.find((r) => r.dif);
  const celdas = (r) => cols.map((g) => {
    const v = val(r, g.idx), st = g.ano ? ' style="background:#f3f8fc"' : '';
    if (r.cmp) { const d = v === null ? null : r2n((val(dif, g.idx) || { cuota: 0 }).cuota - v.cuota); return `<td${st}></td><td class="n"${st}>${v === null ? nz(null) : Math.abs(d) <= 0.01 ? `<span class="d-ok">✓ ${fmt(v.cuota)}</span>` : `<span class="d-ko" title="Diferencia con el cálculo por códigos: ${fmt(d)}">✖ ${fmt(v.cuota)}</span>`}</td>`; }
    return `<td class="n"${st}>${v === null ? nz(null) : v.base === null ? '' : nz(v.base)}</td><td class="n"${st}>${v === null ? nz(null) : nz(v.cuota)}</td>`;
  }).join('');
  const NC = 3 + cols.length * 2;
  const cuerpo = F.map((r) => {
    if (r.sec) return `<tr class="cens-sec"><td colspan="${NC}"><b>${esc(r.sec)}</b></td></tr>`;
    const b = r.verde || r.sub ? ' style="font-weight:700"' : '';
    return `<tr class="${r.verde ? 'cens-tot' : ''}"${b}><td>${esc(r.txt)}</td><td class="c">${esc(r.cod || '')}</td><td class="n">${r.tipo === null || r.tipo === undefined ? '' : fmt(r.tipo)}</td>${celdas(r)}</tr>`;
  }).join('');
  const anual = (txt) => { const r = F.find((x) => x.txt === txt); return r ? r2n(T.reduce((s, x) => s + (x.n ? r.g(x).cuota : 0), 0)) : 0; };
  const kk = (t, v) => `<span class="chip" style="font-size:13px;padding:6px 12px">${t}: <b>${fmt(v)}</b></span>`;
  const desc = pers.filter((p, i) => T[i].n && Math.abs(dif.g(T[i]).cuota - (+T[i].c['46'] || 0)) > 0.01).map((p) => (/T$/.test(p) ? p : MES_U[+p - 1].toLowerCase()));
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Modelo 390 · resumen anual del IVA · ${esc(e.nombre || S.empresa)}${e.nif ? ' · ' + esc(e.nif) : ''} · ejercicio ${ej}</h3>
    <p class="muted">${T.filter((x) => x.n).length} de ${pers.length} ${trim ? 'trimestres' : 'meses'} con datos</p>
    <div class="bar noprint">${[['ano', 'Año'], ['trim', 'Trimestres'], ...(trim ? [] : [['mes', 'Meses']])].map(([k, t]) => `<button class="btn${k === ver ? ' p' : ''}" data-ver390="${k}">${t}</button>`).join(' ')}</div>
    <div class="bar">${kk('IVA devengado', anual('TOTAL IVA DEVENGADO'))} ${kk('IVA deducible', anual('TOTAL IVA DEDUCIBLE'))} ${kk('Resultado (devengado − deducible)', anual('DIFERENCIA IVA DEVENGADO − IVA DEDUCIBLE'))}</div>
    ${desc.length ? `<div class="warn">La diferencia por códigos no cuadra con el resultado del 303 (casilla 46) en: ${esc(desc.join(', '))}. Suele deberse a reclasificaciones hechas a mano o a códigos fuera del catálogo.</div>` : ''}
    <div class="cens-wrap" style="overflow:auto"><table class="dash-tab"><thead><tr><th rowspan="2">Concepto</th><th rowspan="2">Código</th><th rowspan="2">%</th>${cols.map((g) => `<th colspan="2">${esc(g.t)}</th>`).join('')}</tr><tr>${cols.map(() => `<th>${grupos.length ? 'Base' : 'Base imponible'}</th><th>Cuota</th>`).join('')}</tr></thead><tbody>${cuerpo}</tbody></table></div>
    <p class="muted">Listado del ejercicio por los códigos de impuestos de tu catálogo, con los mismos grupos y totales. La última fila de la liquidación y la de comprobación vienen de los 303 de cada ${trim ? 'trimestre' : 'mes'}: ✓ indica que el 303 coincide con el cálculo por códigos.</p></div>`;
}
// ---------- Administración › Plazos SII (de ContaGestión): ¿se envió cada factura al SII dentro de 4 días naturales? ----------
function vPlazosSii() {
  const e = estado.empresas[S.empresa]; if (!e) return '<h2>Plazos SII</h2><div class="warn">Elige o crea una empresa.</div>';
  const DIAS = 4, ej = ejSel(), mm = S.psMes || String(Math.max(1, new Date().getMonth() + (new Date().getDate() > 15 ? 1 : 0))).padStart(2, '0'), solo = S.psVer || 'tarde';
  const dia = (v) => { if (typeof v === 'number') return v > 20000 ? Math.floor(v - 25569) : null; const t = String(v ?? '').trim(); let m = t.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/), a, mo, d; if (m) { d = +m[1]; mo = +m[2]; a = +m[3]; } else { m = t.match(/^(\d{4})-(\d{2})-(\d{2})/); if (!m) return null; a = +m[1]; mo = +m[2]; d = +m[3]; } return Date.UTC(a, mo - 1, d) / 864e5; };
  const iso = (n) => (n === null || n === undefined ? '' : new Date(n * 864e5).toISOString().slice(0, 10).split('-').reverse().join('/'));
  const envio = (raw) => { for (const v of Object.values(raw || {})) { const s = String(v ?? ''); if (/^\d{1,2}[-/]\d{1,2}[-/]\d{4}[ T]\d{2}:\d{2}:\d{2}/.test(s) || /^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}/.test(s)) return v; } return null; };
  const refRec = (r) => { const k = Object.keys(r.raw || {}).find((n) => /fecha.*(registro|contab)/i.test(n)); return k ? r.raw[k] : r.fecha; };
  const bloque = (s, tit, regla) => {
    const regs = siiDe(S.empresa, s).flatMap(([, x]) => x.registros).filter((r) => vigente(r) && Number(r.ej) === ej && String(r.per).padStart(2, '0') === mm);
    if (!regs.length) return `<div class="card cens-aeat"><h3 style="margin-top:0">${tit}</h3><p class="muted">Sin envíos cargados de ${MES_ES[+mm - 1]} ${ej}. Se cargan en Libros agregados SII.</p></div>`;
    const filas = regs.map((r) => { const ref = dia(s === 'E' ? r.fecha : refRec(r)), env = dia(envio(r.raw)); return { fac: r.factura, nombre: r.nombre || '', ref, env, dias: ref !== null && env !== null ? env - ref : null }; });
    const con = filas.filter((x) => x.dias !== null), tarde = con.filter((x) => x.dias > DIAS), sin = filas.length - con.length, peor = tarde.reduce((a, x) => Math.max(a, x.dias - DIAS), 0);
    const lista = (solo === 'todas' ? con : tarde).sort((a, b) => (b.dias ?? 0) - (a.dias ?? 0));
    return `<div class="card cens-aeat"><h3 style="margin-top:0">${tit}</h3>
      <p>${tarde.length ? `<span class="d-ko">✖ ${tarde.length} fuera de plazo</span>` : '<span class="d-ok">✓ Todas dentro de plazo</span>'} · ${con.length - tarde.length} en plazo de ${filas.length}${sin ? ` · ${sin} sin fecha` : ''}${peor ? ` · mayor retraso ${peor} día(s)` : ''}</p><p class="muted">${regla}</p>
      ${lista.length ? `<div class="cens-wrap" style="max-height:60vh;overflow:auto"><table class="dash-tab"><thead><tr><th>Factura</th><th>Tercero</th><th>${s === 'E' ? 'Fecha factura' : 'Contabilización'}</th><th>Enviada al SII</th><th>Días</th><th>Estado</th></tr></thead><tbody>${lista.slice(0, 500).map((x) => `<tr><td>${esc(x.fac)}</td><td>${esc(x.nombre)}</td><td class="c">${iso(x.ref)}</td><td class="c">${iso(x.env)}</td><td class="n">${x.dias}</td><td class="c">${x.dias > DIAS ? `<span class="d-ko">✖ ${x.dias - DIAS} día(s) tarde</span>` : '<span class="d-ok">✓ En plazo</span>'}</td></tr>`).join('')}</tbody></table></div>${lista.length > 500 ? `<p class="muted">Se enseñan las 500 primeras de ${lista.length}.</p>` : ''}` : ''}</div>`;
  };
  return `<h2>Plazos SII · ${esc(S.empresa)}</h2><div class="card cens-aeat"><h3 style="margin-top:0">Plazo de envío al SII · ${esc(e.nombre || S.empresa)}</h3>
    <div class="bar noprint">Mes <select id="psMes" class="presin">${MES_ES.map((n, i) => { const v = String(i + 1).padStart(2, '0'); return `<option value="${v}"${v === mm ? ' selected' : ''}>${n[0].toUpperCase() + n.slice(1)}</option>`; }).join('')}</select> de ${ej}
      <select id="psVer" class="presin"><option value="tarde"${solo === 'tarde' ? ' selected' : ''}>Solo las fuera de plazo</option><option value="todas"${solo === 'todas' ? ' selected' : ''}>Todas</option></select></div>
    <p class="muted">Plazo: ${DIAS} días naturales. Se cuenta desde la fecha de la factura (emitidas) y desde su contabilización (recibidas) hasta el día del envío al SII.</p></div>
    ${bloque('E', 'Facturas emitidas', 'Días entre la fecha de la factura y el envío al SII.')}${bloque('R', 'Facturas recibidas', 'Días entre la contabilización (fecha de registro) y el envío al SII.')}`;
}
// ---------- Conciliaciones › Contables › Cuentas 472 / 477 (de ContaGestión): cuota de los libros de IVA frente a lo contabilizado, asiento a asiento ----------
const COD_4720 = ['S.NC.NR', 'S.NC.RD', 'S.NC.RDN', 'S.NC.SR', 'S.NC.SRN', 'S.NC.ISP', 'S.ISP.NR', 'S.ISP.RD', 'IN.NR', 'IN.RD'], COD_4722 = ['S.UE.NR', 'S.UE.NR.SR', 'S.UE.RD', 'S.UE.RD.SR', 'S.UE.SR'], COD_47221 = ['DUA', 'DUARED', 'DUALCNR', 'DUALCRED'], COD_4770 = ['R.NC.NR', 'R.NC.RD', 'R.NC.RDN', 'R.NC.SR', 'R.NC.SRN'];
const LADOS_IVA = {
  4720: { corto: '4720.0', nom: 'Soportado nacional e ISP', libro: 'R', nomLibro: 'Libro de IVA soportado', es: (d) => /^4720/.test(d), cod: (c) => COD_4720.includes(c) },
  4722: { corto: '4722.0', nom: 'Soportado intracomunitario', libro: 'R', nomLibro: 'Libro de IVA soportado', es: (d) => /^4722/.test(d) && !/^47220?1/.test(d), cod: (c) => COD_4722.includes(c) },
  47221: { corto: '4722.1', nom: 'Soportado DUA importaciones', libro: 'R', nomLibro: 'Libro de IVA soportado', es: (d) => /^47220?1/.test(d), cod: (c) => COD_47221.includes(c) },
  477: { corto: '4770.0', nom: 'Repercutido nacional', libro: 'S', nomLibro: 'Libro de IVA repercutido', es: (d) => /^4770/.test(d), cod: (c) => COD_4770.includes(c) },
};
const claveAsiento = (a) => { const t = String(a ?? '').trim().toUpperCase(); return ((/(\d+)$/.exec(t) || [])[1] || t).replace(/^0+(?=.)/, ''); };
function conciliarIva(lado, mayor, libro, ej, desde, hasta) {
  const L = LADOS_IVA[lado], MARGEN = 0.02, delEj = (f) => String(f ?? '').slice(0, 4) === String(ej), APERTURA = /^(C\d{4}|C-?\d{2}\b|CIERRE|APERTURA)/i, RET = /^(R\.)?I\./;
  const importe = (l) => (lado === '477' ? (+l.haber || 0) - (+l.debe || 0) : (+l.debe || 0) - (+l.haber || 0));
  const otras = new Map(); for (const l of mayor) { if (/^47[27]/.test(l.dg) && delEj(l.fecha)) { const k = claveAsiento(l.asiento); (otras.get(k) || otras.set(k, new Set()).get(k)).add(l.cuenta); } }
  const deLiq = new Set(mayor.filter((l) => delEj(l.fecha) && /^(4700|47500)/.test(l.dg) && !/^4750010/.test(l.dg)).map((l) => claveAsiento(l.asiento)));
  const G = new Map(), grupo = (k) => G.get(k) || G.set(k, { k, lib: null, cta: null }).get(k);
  let n = 0, min = '', max = ''; const aper = { n: 0, imp: 0 };
  for (const l of mayor) {
    if (!L.es(l.dg) || !delEj(l.fecha)) continue; n++; if (!min || l.fecha < min) min = l.fecha; if (l.fecha > max) max = l.fecha;
    const asi = String(l.asiento ?? '').trim();
    if (APERTURA.test(asi)) { if (l.fecha >= desde && l.fecha <= hasta) { aper.n++; aper.imp = r2n(aper.imp + importe(l)); } continue; }
    const g = grupo(claveAsiento(asi) || `m:${n}`), c = (g.cta ||= { imp: 0, fecha: l.fecha, asiento: asi, desc: l.desc || '', cuentas: new Set() }); c.imp = r2n(c.imp + importe(l)); c.cuentas.add(l.cuenta);
  }
  libro.forEach((l, i) => {
    const cod = String(l.cod || ''); if (!delEj(l.fecha) || RET.test(cod) || !L.cod(cod)) return;
    const g = grupo(claveAsiento(l.asiento) || `l:${i}`), b = (g.lib ||= { cuota: 0, base: 0, fecha: l.fecha, asiento: String(l.asiento || ''), facturas: new Set(), nombres: new Set(), codigos: new Set() });
    b.cuota = r2n(b.cuota + (+l.cuota || 0)); b.base = r2n(b.base + (+l.base || 0)); if (l.doc) b.facturas.add(l.doc); if (l.nombre) b.nombres.add(l.nombre); b.codigos.add(cod);
  });
  const filas = [], liq = { n: 0, imp: 0 };
  for (const g of G.values()) {
    const { lib: b, cta: c } = g, fecha = (b || c).fecha; if (fecha < desde || fecha > hasta) continue;
    const cuota = b ? b.cuota : 0, imp = c ? c.imp : 0; let est;
    if (b && c) est = Math.abs(imp - cuota) <= MARGEN ? 'ok' : 'dif';
    else if (b) { if (Math.abs(cuota) < 0.005) continue; est = 'libro'; }
    else { const a = c.asiento.toUpperCase(); if (deLiq.has(g.k) || /^RS|^[A-Z]{2,4}-\d{1,6}$/.test(a) || /LIQ|RECLASIF|MOD\.?\s*303/i.test(c.desc)) { liq.n++; liq.imp = r2n(liq.imp + imp); continue; } if (Math.abs(imp) < 0.005) continue; est = 'cta'; }
    filas.push({ est, fecha, asiento: (b && b.asiento) || c.asiento, cuota, imp, dif: r2n(imp - cuota), facturas: b ? [...b.facturas].join(', ') : '', nombre: (b ? [...b.nombres].join(', ') : '') || (c && c.desc) || '', codigos: b ? [...b.codigos].join(', ') : '', cuentas: c ? [...c.cuentas].join(', ') : '', otra: est === 'libro' || est === 'dif' ? [...(otras.get(g.k) || [])].filter((d) => !L.es(String(d).replace(/\D/g, ''))).join(', ') : '' });
  }
  filas.sort((a, b) => a.fecha.localeCompare(b.fecha) || a.asiento.localeCompare(b.asiento));
  const suma = (f, X = filas) => r2n(X.reduce((s, x) => s + x[f], 0)), cuenta = (e) => { const x = filas.filter((f) => f.est === e); return { n: x.length, cuota: suma('cuota', x), imp: suma('imp', x), dif: suma('dif', x) }; };
  const meses = [...new Set(filas.map((f) => f.fecha.slice(0, 7)))].sort().map((m) => { const x = filas.filter((f) => f.fecha.startsWith(m)); return { mes: m, cuota: suma('cuota', x), imp: suma('imp', x), dif: suma('dif', x), mal: x.filter((f) => f.est !== 'ok').length }; });
  return { filas, meses, liq, aper, apuntes: n, min, max, tot: { cuota: suma('cuota'), imp: suma('imp'), dif: suma('dif') }, est: { ok: cuenta('ok'), dif: cuenta('dif'), libro: cuenta('libro'), cta: cuenta('cta') } };
}
function vConcIva() {
  const e = estado.empresas[S.empresa]; if (!e) return '<div class="warn">Elige o crea una empresa.</div>';
  const ej = ejSel(), pers = periodosDe(S.empresa).filter((p) => p.startsWith(String(ej))), mesesSel = S.sel && S.sel !== String(ej) ? mesesDeSel(S.empresa, S.sel).filter((m) => /^\d{4}-\d{2}$/.test(m)) : [];
  const desde = mesesSel.length ? `${mesesSel[0]}-01` : `${ej}-01-01`, ult = mesesSel.length ? mesesSel[mesesSel.length - 1] : `${ej}-12`, hasta = `${ult}-31`;
  const todas = []; for (const [, m] of Object.entries((estado.mayor || {})[S.empresa] || {})) if (/^47[27]/.test(String(m.c).replace(/\D/g, ''))) todas.push({ fecha: m.f, cuenta: m.c, dg: String(m.c).replace(/\D/g, ''), debe: m.d, haber: m.h, asiento: m.a, desc: m.t });
  if (!todas.length) return '<div class="warn">Esta empresa no tiene movimientos de las cuentas 472 / 477: carga el mayor en Cuentas contables.</div>';
  const Ls = pers.length ? procesar(lineasDe(S.empresa, pers)).lineas : [], lib = { R: Ls.filter((l) => l.libro === 'R'), S: Ls.filter((l) => l.libro === 'S') };
  const D = Object.fromEntries(Object.entries(LADOS_IVA).map(([k, L]) => [k, conciliarIva(k, todas, lib[L.libro], ej, desde, hasta)]));
  const k = S.ivaLado || '4720', L = LADOS_IVA[k], X = D[k], n = L.corto, num = (v) => fmt(v), TXT = { ok: 'Cuadra', dif: 'Cuota distinta', libro: 'En el libro y no en la cuenta', cta: 'En la cuenta y no en el libro' }, fe = (f) => String(f || '').split('-').reverse().join('/');
  const vis = S.ivaTodos ? X.filas : X.filas.filter((f) => f.est !== 'ok'), mas = S.ivaMas || 300, rojo = ' style="color:#a4161a;font-weight:700"';
  const tarjeta = (c) => { const x = D[c], cuadra = x.apuntes && Math.abs(x.tot.dif) <= 0.02 && !x.est.dif.n && !x.est.libro.n && !x.est.cta.n; return `<button class="btn${c === k ? ' p' : ''}" data-ivalado="${c}">${LADOS_IVA[c].corto} · ${LADOS_IVA[c].nom} ${!x.apuntes && !x.filas.length ? '⚪' : cuadra ? '🟢' : '🔴'}</button>`; };
  const fila = (t, a, b, c, d) => `<tr><td class="enun">${t}</td><td class="n">${a}</td><td class="n">${b}</td><td class="n">${c}</td><td class="n"${Math.abs(d) > 0.02 ? rojo : ''}>${num(d)}</td></tr>`;
  const codsTxt = { 4720: COD_4720, 4722: COD_4722, 47221: COD_47221, 477: COD_4770 }[k].join(', ');
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación cuentas 472 / 477 con los libros de IVA · ${esc(e.nombre || S.empresa)}</h3>
    <p class="muted">Del ${fe(desde)} al ${fe(hasta)} (ejercicio y periodo elegidos arriba). Se compara, por número de asiento, la cuota del libro con el importe contabilizado en la cuenta. Las retenciones del libro no cuentan; las liquidaciones del IVA y los asientos de apertura se apartan.</p>
    <div class="bar noprint">${['4720', '4722', '47221', '477'].map(tarjeta).join(' ')}</div>
    <p class="muted">Códigos del libro que se comparan con la ${n}: ${codsTxt}.</p>
    ${!X.apuntes ? `<div class="warn">El extracto contable no tiene movimientos de ${ej} de la cuenta ${n}. Cárgalo en Cuentas contables.</div>` : ''}
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Situación</th><th>Asientos</th><th>Cuota ${esc(L.nomLibro.toLowerCase())}</th><th>Cuenta ${n}</th><th>Diferencia (cuenta − libro)</th></tr></thead><tbody>
      ${fila('🟢 Cuadran', X.est.ok.n, num(X.est.ok.cuota), num(X.est.ok.imp), X.est.ok.dif)}${['dif', 'libro', 'cta'].map((s) => fila(`${X.est[s].n ? '🔴' : '⚪'} ${TXT[s]}`, X.est[s].n, num(X.est[s].cuota), num(X.est[s].imp), X.est[s].dif)).join('')}
      <tr class="cens-tot"><td><b>Total</b></td><td class="n"><b>${X.filas.length}</b></td><td class="n"><b>${num(X.tot.cuota)}</b></td><td class="n"><b>${num(X.tot.imp)}</b></td><td class="n"><b>${num(X.tot.dif)}</b></td></tr></tbody></table></div>
    ${X.liq.n || X.aper.n ? `<p class="muted">Apartados de la comparación: ${X.liq.n} asiento(s) de liquidación del IVA (${num(X.liq.imp)}) y ${X.aper.n} apunte(s) de apertura o cierre (${num(X.aper.imp)}).</p>` : ''}</div>
  ${X.meses.length > 1 ? `<div class="card cens-aeat"><h3 style="margin-top:0">Por meses · cuenta ${n}</h3><div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Mes</th><th>Cuota libro</th><th>Cuenta ${n}</th><th>Diferencia</th><th>Asientos a revisar</th></tr></thead><tbody>${X.meses.map((m) => `<tr><td class="c">${m.mes.slice(5)}/${m.mes.slice(0, 4)}</td><td class="n">${num(m.cuota)}</td><td class="n">${num(m.imp)}</td><td class="n"${Math.abs(m.dif) > 0.02 ? rojo : ''}>${num(m.dif)}</td><td class="n">${m.mal}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
  <div class="card cens-aeat"><h3 style="margin-top:0">${S.ivaTodos ? 'Todos los asientos' : 'Asientos que no cuadran'} (${vis.length})</h3>
    <div class="bar noprint"><label><input type="checkbox" id="ivaTodos"${S.ivaTodos ? ' checked' : ''}> Ver también los que cuadran</label></div>
    <div class="cens-wrap" style="max-height:60vh;overflow:auto"><table class="dash-tab"><thead><tr><th>Fecha</th><th>Asiento</th><th>Factura</th><th>Nombre / concepto</th><th>Código</th><th>Cuenta</th><th>Cuota libro</th><th>Contabilizado</th><th>Diferencia</th><th>Situación</th></tr></thead><tbody>
    ${vis.slice(0, mas).map((f) => `<tr><td class="c">${fe(f.fecha)}</td><td>${esc(f.asiento)}</td><td>${esc(f.facturas)}</td><td>${esc(f.nombre)}</td><td>${esc(f.codigos)}</td><td>${esc(f.cuentas)}</td><td class="n">${f.est === 'cta' ? '-' : num(f.cuota)}</td><td class="n">${f.est === 'libro' ? '-' : num(f.imp)}</td><td class="n"${f.est === 'ok' ? '' : rojo}>${num(f.dif)}</td><td>${TXT[f.est]}${f.otra ? ` · también en la ${esc(f.otra)}` : ''}</td></tr>`).join('') || '<tr><td colspan="10" class="c muted">Nada que revisar.</td></tr>'}</tbody></table></div>
    ${vis.length > mas ? `<div class="bar noprint"><button class="btn" id="ivaMas">Ver más (${mas} de ${vis.length})</button></div>` : ''}</div>`;
}
// ---------- Estados financieros (portado de ContaGestión) ----------
const EF_TABS = [['sys', 'Sumas y saldos'], ['bsit', 'Balance de situación'], ['pyg', 'Pérdidas y ganancias'], ['tef', 'Tipo efectivo y carga fiscal']];
const efLin = (cuentas) => (cuentas || []).map((x) => ({ digitos: x.cuenta, cuenta: x.cuenta, nombre: x.nombre, ap: x.apertura, debe: x.debe, haber: x.haber, cierre: x.previo }));
const efBal = (e, y, per) => { const b = ((e.sys || {})[y] || {})[per]; return b && b.cuentas && b.cuentas.length ? b : null; };
const efPers = (e, y) => PER_IS.filter(([k]) => efBal(e, y, k));
function efPer(e, y) { const p = efPers(e, y).map((x) => x[0]); return p.includes(S.efPer) ? S.efPer : p.includes('FIN') ? 'FIN' : p[0] || 'FIN'; }
const efGuion = (v) => (v === null || v === undefined || Math.abs(v) < 0.005 ? '-' : fmt(v));
function efSelPer(e, y, per) {
  const P = efPers(e, y); if (!P.length) return '';
  return `<div class="bar noprint"><label class="fld" style="max-width:300px"><span>Balance de sumas y saldos</span><select id="efPer">${P.map(([k, t]) => `<option value="${k}" ${k === per ? 'selected' : ''}>${esc(t)} · ${esc(e.sys[y][k].nombre)}</option>`).join('')}</select></label></div>`;
}
function vEstFin() {
  const tab = EF_TABS.some((t) => t[0] === S.efTab) ? S.efTab : 'sys', e = estado.empresas[S.empresa], y = ejSel();
  const cab = `<h2>Contabilidad · Estados financieros${S.empresa && tab !== 'tef' ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('estf', EF_TABS, tab, 'data-eft')}`;
  if (tab === 'tef') return cab + vTef(y);
  if (!e) return cab + '<p class="muted">Elige primero una empresa.</p>';
  const per = efPer(e, y), B = efBal(e, y, per);
  if (!B) return cab + `<div class="card cens-aeat"><p class="muted">No hay balance de sumas y saldos del ejercicio ${y}. Cárgalo en <b>Información Tributaria › Autoliquidaciones › Modelo 200</b> (cierre del ejercicio) o en el 202 (periodos 1P, 2P, 3P): de ahí salen estos estados.</p></div>`;
  const L = efLin(B.cuentas), sel = efSelPer(e, y, per);
  if (tab === 'sys') return cab + sel + efSumas(L, y, per);
  return cab + sel + efBalPyg(e, y, per, L, tab);
}
function efSumas(L, y, per) {
  L = L.slice().sort((a, b) => String(a.digitos).localeCompare(String(b.digitos)));
  const O = { g: true, s: true, c: true, ...(S.efO || {}) }, q = S.efQ || '';
  const sm = (A, k) => r2n(A.reduce((s, l) => s + (+l[k] || 0), 0)), num = (v) => `<td class="n">${efGuion(v)}</td>`, tots = (A) => num(sm(A, 'ap')) + num(sm(A, 'debe')) + num(sm(A, 'haber')) + num(sm(A, 'cierre'));
  const d = (l) => String(l.digitos);
  const fil = (l) => `<tr data-bss="${esc((d(l) + ' ' + (l.nombre || '')).toUpperCase())}"><td>${esc(d(l))}</td><td>${esc(l.nombre || '')}</td>${num(l.ap)}${num(l.debe)}${num(l.haber)}${num(l.cierre)}</tr>`;
  const cuerpo = [...new Set(L.map((l) => d(l).charAt(0)))].map((g) => { const G = L.filter((l) => d(l).charAt(0) === g);
    return (O.g ? `<tr class="ef1 bss-g"><td>${g}</td><td>${esc(PGC_GR[g] || 'Grupo ' + g)}</td>${tots(G)}</tr>` : '')
      + [...new Set(G.map((l) => d(l).slice(0, 2)))].map((sg) => { const Sg = G.filter((l) => d(l).slice(0, 2) === sg);
        return (O.s ? `<tr class="ef2 bss-s"><td>${sg}</td><td>${esc(PGC_SUB[sg] || 'Subgrupo ' + sg)}</td>${tots(Sg)}</tr>` : '') + (O.c ? Sg.map(fil).join('') : ''); }).join(''); }).join('');
  const tD = sm(L, 'debe'), tH = sm(L, 'haber'), tA = sm(L, 'ap'), tC = sm(L, 'cierre'), cuadra = Math.abs(tD - tH) < 0.01 && Math.abs(tC) < 0.01;
  const chk = (k, t) => `<label style="margin-right:12px"><input type="checkbox" data-bssopt="${k}" ${O[k] ? 'checked' : ''}> ${t}</label>`;
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Balance de sumas y saldos · ${esc(PER_IS.find(([k]) => k === per)[1])} · ${y} · ${L.length} cuentas</h3>
    <div class="bar noprint">Mostrar: ${chk('g', 'Grupos')}${chk('s', 'Subgrupos')}${chk('c', 'Cuentas')} <label>Buscar cuenta o nombre <input id="bssQ" value="${esc(q)}" size="28"></label> <span class="muted" id="bssN"></span></div>
    ${cuadra ? '<div class="ok">✓ Cuadra: total debe = total haber y saldos a cero</div>' : `<div class="warn">✖ No cuadra · debe − haber ${fmt(r2n(tD - tH))} · suma de saldos ${fmt(tC)}</div>`}
    <div class="cens-wrap"><table class="dash-tab cens-liq"><thead><tr><th>Cuenta</th><th>Nombre</th><th>Saldo de apertura</th><th>Debe</th><th>Haber</th><th>Saldo de cierre</th></tr></thead>
    <tbody>${cuerpo}<tr class="ef1"><td>TOTAL</td><td></td>${num(tA)}${num(tD)}${num(tH)}${num(tC)}</tr></tbody></table></div>
    <p class="muted">Grupos y subgrupos con los nombres del Plan General de Contabilidad (RD 1514/2007). Saldo deudor en positivo y acreedor en negativo.</p></div>`;
}
function efBalPyg(e, y, per, L, tab) {
  const X = efCtx(L), desc = r2n(X.val('D', 107) - (X.val('D', 110) + X.val('D', 135) + X.val('D', 150)));
  const LA = per === 'FIN' && efBal(e, y - 1, 'FIN') ? efLin(efBal(e, y - 1, 'FIN').cuentas) : null, XA = LA ? efCtx(LA) : null;
  const vAnt = (r) => (XA ? XA.val('D', r) : X.val('E', r)), descAnt = r2n(vAnt(107) - (vAnt(110) + vAnt(135) + vAnt(150)));
  const ant = (c, r) => (XA ? efGuion(XA.val(c, r)) : '<span class="muted">-</span>');
  const av = [];
  if (tab === 'bsit') {
    av.push(`Ejercicio ${y} = saldo de cierre del balance de sumas y saldos; ejercicio ${y - 1} = ${XA ? 'su propio balance de cierre cargado' : 'saldo de apertura'}.`);
    if (Math.abs(desc) > 0.01) av.push(`El balance de ${y} descuadra en ${fmt(desc)}.`);
  } else if (!XA) av.push(`Columna ${y - 1}: carga el balance de cierre de ${y - 1} para tener su cuenta de pérdidas y ganancias.`);
  if (X.sinPartida && X.sinPartida.length) av.push('Cuentas sin línea propia en el modelo, sumadas en la partida de su subgrupo del PGC (revisa si deben ir en otra): ' + X.sinPartida.map((x) => `${x.d} ${x.n || ''} (${fmt(x.v)})`).join(' · '));
  const avH = av.length ? `<div class="warn">${av.map(esc).join('<br>')}</div>` : '';
  const tabla = (fs, tit, pyg, colA) => `<div class="cens-wrap"><table class="dash-tab cens-liq"><thead><tr><th>${tit}</th><th>Cuentas PGC</th><th>${y}</th><th>${y - 1}</th></tr></thead><tbody>${fs.map((f) => {
    const n = pyg ? (/^[A-D]\) /.test(f[1]) ? 1 : /^\d+\.\s/.test(f[1]) ? 2 : 3) : nivelEF(f[1]), c = pyg ? 'I' : 'D';
    return `<tr class="ef${n}"><td>${esc(f[1])}</td><td class="c">${esc(f[2] || '')}</td><td class="n">${efGuion(X.val(c, f[0]))}</td><td class="n">${pyg ? ant(c, f[0]) : efGuion(vAnt(f[0]))}</td></tr>`; }).join('')}</tbody></table></div>`;
  if (tab === 'pyg') {
    const nd = `<div class="cens-wrap"><table class="dash-tab cens-liq"><thead><tr><th>Gastos no deducibles</th><th>Cuenta</th><th>${y}</th><th>${y - 1}</th></tr></thead><tbody>${EF_ND.map((f) => `<tr class="${/^TOTAL/.test(f[1]) ? 'ef1' : 'ef3'}"><td>${esc(f[1])}</td><td class="c">${esc(f[2] || '')}</td><td class="n">${f[3] ? efGuion(X.val('D', f[0])) : '<span class="muted">a mano en el modelo 200</span>'}</td><td class="n">${f[3] ? ant('D', f[0]) : ''}</td></tr>`).join('')}</tbody></table></div>`;
    return `${avH}<div class="card cens-aeat"><h3 style="margin-top:0">Cuenta de pérdidas y ganancias · ${y}</h3>${tabla(EF_PYG, 'Partida', true)}</div><div class="card cens-aeat">${nd}</div>`;
  }
  return `${avH}<div class="card cens-aeat"><h3 style="margin-top:0">Balance de situación · descuadre ${y}: ${fmt(desc)} · ${y - 1}: ${fmt(descAnt)}</h3>${tabla(EF_BAL.filter((f) => f[0] <= 107), 'ACTIVO')}${tabla(EF_BAL.filter((f) => f[0] >= 110), 'PATRIMONIO NETO Y PASIVO')}</div>`;
}
function tefDatos(e, y) {
  const B = efBal(e, y, 'FIN'), is = (e.is || {})[y] || {}, cas = (is.p200 && is.p200.cas) || {}, nz = (v) => (v === undefined || v === null || v === '' || isNaN(+v) ? null : +v);
  const sumP = (m) => { const P = (e.presentadas || []).filter((p) => String(p.modelo) === m && ejPer(p).ej === String(y)); return P.length ? r2n(P.reduce((a, p) => a + (+p.importe || 0), 0)) : null; };
  const L = (e.locales || []).filter((x) => String(x.ej) === String(y)), loc = L.length ? r2n(L.reduce((a, x) => a + (+x.imp || 0), 0)) : null;
  let cifra = null, rai = null, gis = null, trib = null;
  if (B) { const rc = resultadoContable(B.cuentas); cifra = rc.cifra; rai = rc.antesImp; gis = rc.impuesto; trib = saldo(B.cuentas, ['63'], 'previo', ['630', '633', '638']); }
  const ci = nz(cas['562']), cl = nz(cas['592']), p583 = sumP('583'), p592 = sumP('592'), isPag = cl !== null ? cl : ci;
  const carga = (isPag !== null || gis !== null) ? r2n((isPag !== null ? isPag : gis || 0) + Math.abs(trib || 0) + (p592 || 0)) : null;
  return { cifra, rai, gis, trib, ci, cl, p583, p592, loc, carga, tefC: rai > 0 && gis !== null ? gis / rai : null, tefF: rai > 0 && isPag !== null ? isPag / rai : null, sobreCifra: cifra && carga !== null ? carga / cifra : null };
}
function vTef(ejAct) {
  const y = +S.tefEj || ejAct - 1, n = (v) => (v === null || v === undefined || isNaN(v) ? '—' : fmt(r2n(v))), pc = (v) => (v === null || v === undefined || !isFinite(v) ? '—' : (v * 100).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' %');
  const grupo = Object.keys(estado.empresas).map((id) => ({ id, T: tefDatos(estado.empresas[id], y) })).filter((x) => x.T.cifra !== null || x.T.rai !== null || x.T.ci !== null);
  const e = estado.empresas[S.empresa], anios = [y - 3, y - 2, y - 1, y], H = e ? anios.map((a) => tefDatos(e, a)) : [];
  const filasG = grupo.map(({ id, T }) => `<tr><td class="enun">${esc(id)}</td><td class="n">${n(T.cifra)}</td><td class="n">${n(T.rai)}</td><td class="n">${n(T.gis)}</td><td class="n"><b>${pc(T.tefC)}</b></td><td class="n">${n(T.cl !== null ? T.cl : T.ci)}</td><td class="n"><b>${pc(T.tefF)}</b></td><td class="n">${n(T.trib === null ? null : Math.abs(T.trib))}</td><td class="n">${n(T.p592)}</td><td class="n"><b>${n(T.carga)}</b></td><td class="n">${pc(T.sobreCifra)}</td></tr>`).join('');
  const fila = (t, f, tot) => `<tr${tot ? ' class="ef1"' : ''}><td>${t}</td>${H.map((h, i) => { const v = f(h), p = i ? f(H[i - 1]) : null, esP = t.includes('%') || t.startsWith('Tipo'), dv = typeof v === 'number' && typeof p === 'number' && p ? (v - p) / Math.abs(p) : null;
    return `<td class="n">${esP ? pc(v) : n(v)}${dv !== null && !esP ? ` <small style="color:${dv > 0 ? '#b42318' : '#1a7f37'}">${dv > 0 ? '▲' : '▼'}${Math.abs(dv * 100).toFixed(0)}%</small>` : ''}</td>`; }).join('')}</tr>`;
  const evo = e ? `<div class="card cens-aeat"><h3 style="margin-top:0">Evolución · ${esc(S.empresa)} · ${anios[0]}–${y}</h3><div class="cens-wrap"><table class="dash-tab cens-liq"><thead><tr><th></th>${anios.map((a) => `<th>${a}</th>`).join('')}</tr></thead><tbody>
    ${fila('Cifra de negocios', (h) => h.cifra)}${fila('Resultado antes de impuestos', (h) => h.rai)}${fila('Gasto por impuesto sobre beneficios', (h) => h.gis)}${fila('Tipo efectivo contable', (h) => h.tefC, 1)}
    ${fila('Cuota íntegra IS [00562]', (h) => h.ci)}${fila('Cuota líquida IS [00592]', (h) => h.cl)}${fila('Tipo efectivo fiscal', (h) => h.tefF, 1)}
    ${fila('Otros tributos (cuenta 63)', (h) => (h.trib === null ? null : Math.abs(h.trib)))}${fila('IVPEE 583 (anual)', (h) => h.p583)}${fila('Impuesto envases plástico 592', (h) => h.p592)}${fila('Impuestos locales (app)', (h) => h.loc)}
    ${fila('Carga fiscal total', (h) => h.carga, 1)}${fila('Carga fiscal % s/ cifra de negocios', (h) => h.sobreCifra)}</tbody></table></div>
    <p class="muted">▲▼ variación frente al año anterior. Sin balance de cierre o modelo 200 de un año, sus casillas salen con «—».</p></div>` : '';
  return `<div class="warn">Datos del balance de sumas y saldos de cierre (cifra de negocios = cuentas 70, gasto por IS = 630, 633 y 638, otros tributos = resto del 63) y del modelo 200 presentado (cuota íntegra 562, cuota líquida 592), más 583, 592 y tributos locales. Tipo efectivo contable = gasto por IS / resultado antes de impuestos; tipo efectivo fiscal = cuota del 200 / resultado antes de impuestos. Carga fiscal = IS + otros tributos + envases de plástico.</div>
  <div class="card cens-aeat"><h3 style="margin-top:0">Tipo efectivo y carga fiscal del grupo · ejercicio <select id="tefEj">${[ejAct - 1, ejAct - 2, ejAct - 3, ejAct - 4, ejAct].map((a) => `<option ${a === y ? 'selected' : ''}>${a}</option>`).join('')}</select></h3>
  <div class="cens-wrap"><table class="dash-tab cens-liq"><thead><tr><th>Empresa</th><th>Cifra de negocios</th><th>Resultado antes de impuestos</th><th>Gasto por IS</th><th>Tipo efectivo contable</th><th>Cuota IS (200)</th><th>Tipo efectivo fiscal</th><th>Otros tributos</th><th>Plástico 592</th><th>Carga fiscal</th><th>% s/ cifra</th></tr></thead><tbody>${filasG || `<tr><td colspan="11" class="muted">Sin balance de cierre ni modelo 200 de ${y} en ninguna empresa</td></tr>`}</tbody></table></div></div>${evo}`;
}
// ---------- Administración (constantes) ----------
const ADM_TABS = [['cal', 'Calendario fiscal']];
const irM = (m) => (/^SII/.test(m) ? 'sii|siiTab|P' : 'autoliq|modelo|' + esc(m)); // a dónde lleva pulsar un modelo
const MES_ES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
// ---------- Pendiente presentación: todo lo que la empresa debe presentar (según Liquidaciones) hasta el periodo elegido y todavía no consta como presentado ----------
function vPendiente() {
  const emp = S.empresa, e = estado.empresas[emp];
  if (!emp || !e) return '<div class="warn">Elige o crea una empresa.</div>';
  const meses = S.sel ? mesesDeSel(emp, S.sel).filter((m) => /^\d{4}-\d{2}$/.test(m)) : [];
  if (!meses.length) return '<div class="warn">Todavía no hay periodos: importa los libros de IVA y esta pantalla se rellenará.</div>';
  const ym = meses[meses.length - 1], ej = +ym.slice(0, 4), mm = +ym.slice(5), hoy = new Date().toISOString().slice(0, 10);
  const lim = new Date(Date.UTC(ej, mm + 1, 0)).toISOString().slice(0, 10); // último día del mes siguiente al periodo elegido
  const todas = [...presentacionesDe(emp, ej - 1), ...presentacionesDe(emp, ej)].filter((x) => x.f <= lim);
  const filas = todas.filter((x) => !x.hecho).map((x) => ({ ...x, pz: { txt: diaLargo(x.f), f: x.f }, imp: importeItem(emp, x) })).sort((a, b) => a.f.localeCompare(b.f) || a.m.localeCompare(b.m));
  const total = todas.length, hechas = total - filas.length;
  const estado0 = (f) => (f.f < hoy ? '<span class="d-ko">✕ Vencido</span>' : '<span class="d-nd">• Pendiente</span>');
  const pago = (m) => (e.pago || {})[m] || {}, FORMAS = ['Domiciliación', 'Transferencia NRC'];
  const fp = (m) => `<select data-pend="${esc(m)}|forma">${FORMAS.map((x) => `<option ${(pago(m).forma || FORMAS[0]) === x ? 'selected' : ''}>${x}</option>`).join('')}</select>`;
  const cb = (m) => `<input data-pend="${esc(m)}|iban" value="${esc(pago(m).iban ?? e.iban ?? '')}" placeholder="ES00 0000 0000 00 0000000000">`;
  const gi = (v) => (v === null || v === undefined || Number.isNaN(v) ? '—' : fmt(v));
  // acción a tomar con la autoliquidación: sale del importe, y se puede cambiar a mano
  const ACCIONES = ['A pagar', 'A compensar', 'Negativa', 'Sin datos', 'Informativa'];
  const INFORMATIVOS = ['349', 'Intrastat', '190', '180', '193', '232', 'SII emitidas', 'SII recibidas'];
  const auto = (imp, m) => (imp === null || imp === undefined || Number.isNaN(imp) ? (/^SII/.test(m) ? 'Informativa' : 'Sin datos') : INFORMATIVOS.includes(m) ? (Math.abs(imp) > 0.005 ? 'Informativa' : 'Negativa') : imp > 0.005 ? 'A pagar' : imp < -0.005 ? 'A compensar' : 'Negativa');
  const ac = (f) => { const k = `${f.m}@${f.per}`, v = (e.accion || {})[k] || auto(f.imp, f.m); return `<select class="acc acc-${ACCIONES.indexOf(v)}" data-accion="${esc(k)}">${ACCIONES.map((x) => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select>`; };
  const tabla = filas.length ? `<div class="cens-wrap"><table class="dash-tab cens-pend"><thead><tr><th>Modelo</th><th>Concepto</th><th>Periodo</th><th>Plazo de presentación</th><th>Importe calculado</th><th>Acción</th><th>Forma de pago</th><th>Cuenta bancaria</th><th>Estado</th></tr></thead><tbody>${filas.map((f) => `<tr><td class="c" data-go="${irM(f.m)}">Modelo ${esc(f.m)}</td><td data-go="${irM(f.m)}">${esc(f.nom)}</td><td class="c">${esc(f.per)}</td><td class="c">${esc(f.pz.txt)}</td><td class="n">${gi(f.imp)}</td><td class="in">${ac(f)}</td><td class="in">${fp(f.m)}</td><td class="in">${cb(f.m)}</td><td class="c">${estado0(f)}</td></tr>`).join('')}</tbody></table></div><p class="muted">La forma de pago y la cuenta se guardan por modelo y se usan para todos sus periodos. El importe sale de los libros de IVA, las nóminas y el balance; si es negativo, es a compensar o a devolver.</p>`
    : total ? '<p><span class="d-ok">✓ Todo lo que toca presentar hasta este periodo ya consta como presentado</span></p>' : '<p class="muted">Todavía no has indicado qué modelos presenta esta empresa: márcalo en Empresa › Liquidaciones.</p>';
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Pendiente de presentación · hasta ${esc(MES_ES[mm - 1])} de ${ej} · ${esc(emp)}${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3>
    <p class="muted">Se mira lo que marcaste en Empresa › Liquidaciones frente a lo que consta en Presentadas: ${hechas} presentada(s) de ${total} que tocaban. ${filas.length ? `Pendientes: ${filas.length}.` : ''}${(estado.calAeat || {})[ej] ? ' Las fechas son las del calendario de la AEAT cargado.' : ''}</p>${tabla}</div>`;
}
const diaLargo = (f) => { const [y, m, d] = f.split('-').map(Number); return `${d} de ${MES_ES[m - 1]} de ${y}`; };

// ---------- Avisos de vencimiento: antes de que venza una presentación, un aviso con el modelo, el día y el importe ----------
// Todo lo que la empresa debe presentar según Empresa › Liquidaciones y cuyo plazo cae en el año ej (los periodos de diciembre y el cuarto trimestre vencen en enero)
const ANUAL_PLAZO = { '200': [7, 25], '190': [1, 31], '180': [1, 31], '193': [1, 31], '232': [11, 30] };
function presentacionesDe(emp, ej) {
  const e = estado.empresas[emp]; if (!e) return [];
  const idx = crearIndice(e.presentadas || []), items = [], f2 = (n) => String(n).padStart(2, '0'), evA = (((estado.calAeat || {})[ej]) || { eventos: [] }).eventos;
  const reg = (m, y, per) => (e.presentadas || []).some((p) => String(p.modelo).toUpperCase() === m.toUpperCase() && ejPer(p).ej === String(y) && ejPer(p).per.toUpperCase() === String(per).toUpperCase());
  const pres = (m, y, mo) => !!(casillasMes(idx, m, y, mo) || casillasMes(idx, m.toUpperCase(), y, mo) || reg(m, y, f2(mo)) || (mo % 3 === 0 && reg(m, y, `${mo / 3}T`)) || (m === '202' && reg(m, y, { 4: '1P', 10: '2P', 12: '3P' }[mo] || '')));
  const habil = (y, mm, dd) => { const d = new Date(Date.UTC(y, mm - 1, dd)), w = d.getUTCDay(); if (w === 6) d.setUTCDate(d.getUTCDate() + 2); else if (w === 0) d.setUTCDate(d.getUTCDate() + 1); return d; };
  const add = (m, nom, per, y, mes, dia, hecho, ms, ejOrigen, pick = 'max') => {
    const yy = mes > 12 ? y + 1 : y, mm = mes > 12 ? 1 : mes; if (yy !== ej) return;
    // si hay calendario de la AEAT cargado, manda su fecha límite para ese modelo y mes
    const c = evA.filter((x) => x.modelos.includes(String(m).toUpperCase()) && x.f.slice(0, 7) === `${yy}-${f2(mm)}`).map((x) => x.f).sort(), ya = pick === 'min' ? c[0] : c[c.length - 1];
    const d = ya ? new Date(`${ya}T00:00:00Z`) : habil(yy, mm, dia);
    items.push({ m, nom, per, f: d.toISOString().slice(0, 10), hecho, ms, ejOrigen: ejOrigen ?? y, mov: !ya && d.getUTCDate() !== dia, aeat: !!ya });
  };
  [ej - 1, ej].forEach((y) => {
    LIQ_PERIODICAS.forEach(([m, nom]) => {
      const modo = e['liq_' + m]; if (!modo || modo === 'No presenta' || modo === 'Solo si hay datos') return;
      if (/^SII/.test(m)) { // el SII se envía, como tarde, el día 16 del mes siguiente a la operación
        const regs = siiDe(emp, m === 'SII emitidas' ? 'E' : 'R').flatMap(([, x]) => x.registros);
        for (let mo = 1; mo <= 12; mo++) add(m, nom, `${f2(mo)}/${y}`, y, mo + 1, 16, regs.some((r) => Number(r.ej) === y && mesesDePre(r.per).includes(mo)), null, y);
        return;
      }
      for (let mo = 1; mo <= 12; mo++) { if (modo === 'Trimestral' && mo % 3) continue; add(m, nom, modo === 'Trimestral' ? `${mo / 3}T/${y}` : `${f2(mo)}/${y}`, y, mo + 1, m === '303' && mo === 12 ? 30 : 20, pres(m, y, mo), (modo === 'Trimestral' ? [mo - 2, mo - 1, mo] : [mo]).map((q) => `${y}-${f2(q)}`), y); }
    });
    [['1P', 4], ['2P', 10], ['3P', 12]].forEach(([k, mes]) => { if (e['liq_202_' + k] === 'Presenta') add('202', 'Pagos fraccionados del Impuesto sobre Sociedades', `${k}/${y}`, y, mes, 20, pres('202', y, mes), null, y); });
    LIQ_ANUALES.forEach(([m, nom]) => { if (e['liq_' + m] !== 'Anual') return; const [mes, dia] = ANUAL_PLAZO[m] || [1, 31]; add(m, nom, `0A/${y}`, y + 1, mes, dia, (e.presentadas || []).some((p) => p.modelo === m && ejPer(p).ej === String(y)), null, y); });
    // 583: el tercer trimestre del año y el resumen anual del año anterior, en noviembre
    if (e['liq_583_3T'] === 'Presenta') add('583', 'Impuesto sobre el valor de la producción de energía eléctrica', `3T/${y}`, y, 11, 20, reg('583', y, '3T'), null, y, 'min');
    if (e['liq_583_0A'] === 'Presenta') add('583', 'Impuesto sobre el valor de la producción de energía eléctrica', `0A/${y}`, y + 1, 11, 30, reg('583', y, '0A'), null, y, 'max');
  });
  return items;
}
// importe calculado de una presentación (libros de IVA, nóminas y balance); null si no se puede calcular
function importeItem(emp, it) {
  const e = estado.empresas[emp]; if (!e) return null;
  try {
    if (it.ms) {
      const L = procesar(lineasDe(emp, it.ms)).lineas, nomR = it.ms.map((x) => (estado.nominas || {})[`${emp}|${x}`]).filter(Boolean);
      if (it.m === '111') return r2n(nomR.reduce((s, r) => s + (tot(r, 'irpf') || 0), 0) + calcular111(L).ret);
      if (it.m === '115') return calcular115(L).ret; if (it.m === '123') return calcular123(L).ret; if (it.m === '303') return calcular303(L).c['46']; if (it.m === '349') return calcular349(L, estado.terceros || {}).importe;
    } else if (it.m === '200') {
      const y = it.ejOrigen, bal = ((e.sys || {})[y] || {}).FIN; if (!bal) return null; const is0 = ((e.is ||= {})[y] ||= {});
      return calcular200Cg(bal.cuentas, is0, is0.p200 || null, { ej: y, pagos: (e.presentadas || []).filter((p) => p.modelo === '202' && String(p.periodo).includes(String(y))).map((p) => p.importe || 0) }).D[52];
    }
  } catch { /* sin datos suficientes */ }
  return null;
}
function avisoVencimientos() {
  const emp = S.empresa; if (!emp || !estado.empresas[emp]) return '';
  const hoy = new Date(), hoyS = hoy.toISOString().slice(0, 10), dias = +(estado.empresas[emp].avisoDias) || 7, lim = new Date(hoy.getTime() + dias * 864e5).toISOString().slice(0, 10), atras = new Date(hoy.getTime() - 30 * 864e5).toISOString().slice(0, 10);
  const lista = [...presentacionesDe(emp, hoy.getFullYear()), ...(hoy.getMonth() === 11 ? presentacionesDe(emp, hoy.getFullYear() + 1) : [])].filter((x) => !x.hecho && x.f >= atras && x.f <= lim).sort((a, b) => a.f.localeCompare(b.f) || a.m.localeCompare(b.m));
  if (!lista.length) return '';
  const diaES = (f) => { const [y, m, d] = f.split('-').map(Number); return `${d} de ${MES_ES[m - 1]}`; };
  const fila = (x) => { const n = Math.round((new Date(x.f) - new Date(hoyS)) / 864e5), imp = importeItem(emp, x), cuando = n < 0 ? `venció hace ${-n} día${n === -1 ? '' : 's'}` : n === 0 ? 'vence hoy' : `vence en ${n} día${n === 1 ? '' : 's'}`;
    return `<li class="${n < 0 ? 'venc' : ''}" data-go="${irM(x.m)}"><b>Modelo ${esc(x.m)}</b> · ${esc(x.per)} · ${esc(diaES(x.f))} (${cuando}) · importe ${imp === null || Number.isNaN(imp) ? 'sin calcular' : fmt(imp) + ' €'}${imp !== null && !Number.isNaN(imp) ? (imp > 0.005 ? ' · a pagar' : imp < -0.005 ? ' · a compensar' : ' · negativa') : ''}</li>`; };
  return `<div class="aviso-venc noprint"><b>⚠ Vencimientos próximos · ${esc(emp)}</b><ul>${lista.slice(0, 8).map(fila).join('')}</ul>${lista.length > 8 ? `<div>y ${lista.length - 8} más: ábrelos en Administración › Calendario Fiscal.</div>` : ''}</div>`;
}
// Aviso emergente en el centro de la pantalla: una vez al día por empresa, antes de que venza algo
function avisoEmergente() {
  if (document.getElementById('avisoPop')) return;
  const emp = S.empresa; if (!emp || !estado.empresas[emp]) return;
  const hoyS = new Date().toISOString().slice(0, 10), clave = `avisoVenc|${emp}|${hoyS}`;
  try { if (localStorage.getItem(clave)) return; } catch { /* sin almacenamiento local: se avisa siempre */ }
  const h = avisoVencimientos(); if (!h) return;
  const ov = document.createElement('div'); ov.id = 'avisoPop'; ov.className = 'pop-ov noprint'; ov.setAttribute('role', 'alertdialog');
  ov.innerHTML = `<div class="pop-c">${h}<div class="pop-b"><button class="btn" id="avisoVer">Ver el calendario fiscal</button><button class="btn p" id="avisoOk">Entendido</button></div></div>`;
  const cerrar = (marcar) => { if (marcar) { try { localStorage.setItem(clave, '1'); } catch { /* nada */ } } ov.remove(); document.removeEventListener('keydown', esc1); };
  const esc1 = (ev) => { if (ev.key === 'Escape') cerrar(true); };
  document.addEventListener('keydown', esc1);
  document.body.appendChild(ov);
  ov.querySelector('#avisoOk').onclick = () => cerrar(true);
  ov.querySelector('#avisoVer').onclick = () => { cerrar(true); S.vista = 'admin'; S.admTab = 'cal'; render(); };
  ov.querySelectorAll('li[data-go]').forEach((li) => (li.onclick = () => { cerrar(true); const [v, , m] = li.dataset.go.split('|'); S.vista = v; S.modelo = m; render(); }));
}
// Calendario fiscal del año en formato calendario: un mes grande a la vez, con cada presentación en su día (lo que cae en fin de semana pasa al lunes)
function vCalendario() {
  const emp = S.empresa, e = estado.empresas[emp];
  if (!emp || !e) return '<div class="warn">Elige o crea una empresa.</div>';
  const ej = ejSel(), hoy = new Date().toISOString().slice(0, 10), f2 = (n) => String(n).padStart(2, '0');
  const calA = ((estado.calAeat || {})[ej] || null), evA = calA ? calA.eventos : [];
  const items = presentacionesDe(emp, ej).map((x) => ({ ...x, mes: +x.f.slice(5, 7), dia: +x.f.slice(8) }));
  items.sort((a, b) => a.f.localeCompare(b.f) || a.m.localeCompare(b.m));
  const estado1 = (x) => (x.hecho ? 'ok' : x.f < hoy ? 'ko' : 'pe');
  const hoyD = new Date(), mesDef = hoyD.getFullYear() === ej ? hoyD.getMonth() + 1 : (S.sel && /^\d{4}-(\d{2})/.test(S.sel) ? +S.sel.slice(5, 7) : 1);
  const mes = Math.min(12, Math.max(1, S.calMes || mesDef)), hechas = items.filter((x) => x.hecho).length, venc = items.filter((x) => !x.hecho && x.f < hoy).length;
  const pills = MES_ES.map((n, i) => { const its = items.filter((x) => x.mes === i + 1), k = its.some((x) => !x.hecho && x.f < hoy) ? 'ko' : its.some((x) => !x.hecho) ? 'pe' : its.length ? 'ok' : '';
    return `<button class="cal-pill ${i + 1 === mes ? 'on' : ''} ${k}" data-calmes="${i + 1}">${n.slice(0, 3)}${its.length ? ` <span class="cal-n">${its.length}</span>` : ''}</button>`; }).join('');
  const primero = new Date(Date.UTC(ej, mes - 1, 1)), desfase = (primero.getUTCDay() + 6) % 7, dias = new Date(Date.UTC(ej, mes, 0)).getUTCDate(), celdas = [];
  for (let i = 0; i < desfase; i++) celdas.push('<div class="cal-d vacio"></div>');
  for (let d = 1; d <= dias; d++) {
    const w = (desfase + d - 1) % 7, f = `${ej}-${f2(mes)}-${f2(d)}`, del = items.filter((x) => x.f === f);
    celdas.push(`<div class="cal-d ${w > 4 ? 'fin' : ''} ${f === hoy ? 'hoy' : ''}"><div class="cal-num">${d}</div>${del.map((x) => `<a class="cal-ch ${estado1(x)}" data-go="${irM(x.m)}" title="${esc(x.nom)} · ${esc(x.per)}${x.mov ? ' · el plazo caía en fin de semana' : ''}">${esc(x.m)} · ${esc(x.per)}</a>`).join('')}</div>`);
  }
  const delMes = items.filter((x) => x.mes === mes);
  const lista = delMes.length ? `<div class="cens-wrap"><table class="dash-tab cens-pend"><thead><tr><th>Día</th><th>Modelo</th><th>Concepto</th><th>Periodo</th><th>Estado</th></tr></thead><tbody>${delMes.map((x) => `<tr data-go="${irM(x.m)}"><td class="c">${x.dia}</td><td class="c">Modelo ${esc(x.m)}</td><td>${esc(x.nom)}</td><td class="c">${esc(x.per)}</td><td class="c">${x.hecho ? '<span class="d-ok">✓ Presentado</span>' : x.f < hoy ? '<span class="d-ko">✕ Vencido</span>' : '<span class="d-nd">• Pendiente</span>'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No hay presentaciones con plazo este mes.</p>';
  const propios = new Set(items.map((x) => String(x.m).toUpperCase())), evMes = evA.filter((x) => +x.f.slice(5, 7) === mes && x.f.slice(0, 4) === String(ej));
  const dropC = `<div class="drop noprint" id="dropCal">Suelta aquí el <b>PDF del calendario del contribuyente de la Agencia Tributaria</b> de ${ej} o <button class="btn p" id="calElegir">Elegir PDF</button><input id="calFile" type="file" accept="application/pdf" hidden></div>${calA ? `<div style="margin-top:6px"><span class="chip">${esc(calA.nombre)} · ${calA.eventos.length} plazos leídos <a class="lnk noprint" data-caldel="1">Quitar</a></span></div>` : ''}`;
  const aeatMes = calA ? (evMes.length ? `<h3>Calendario de la AEAT · ${esc(MES_ES[mes - 1])}</h3><div class="cens-wrap"><table class="dash-tab cens-pend"><thead><tr><th>Hasta el</th><th>Modelos</th><th>Qué se presenta</th></tr></thead><tbody>${evMes.map((x) => `<tr><td class="c">${+x.f.slice(8)}${x.ini ? ` <span class="muted">(desde el ${+x.ini.slice(8)})</span>` : ''}</td><td class="c">${x.modelos.map((q) => (propios.has(q) ? `<b>${esc(q)}</b>` : esc(q))).join(', ')}</td><td>${esc(x.texto)}</td></tr>`).join('')}</tbody></table></div><p class="muted">En negrita, los modelos que presenta esta empresa.</p>` : `<p class="muted">El calendario de la AEAT cargado no trae plazos en ${esc(MES_ES[mes - 1])}.</p>`) : '';
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Calendario fiscal ${ej} · ${esc(emp)}${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3>${dropC}
    <p class="muted">Presentaciones con plazo en ${ej} según Empresa › Liquidaciones: ${items.length} en total, ${hechas} presentadas${venc ? `, ${venc} vencidas sin presentar` : ''}. El año es el del periodo elegido arriba. Los plazos que caen en sábado o domingo pasan al lunes.</p>
    <div class="cal-pills">${pills}</div>
    <div class="cal-tit"><button class="cal-nav" data-calmes="${mes > 1 ? mes - 1 : 1}">‹</button><b>${esc(MES_ES[mes - 1].charAt(0).toUpperCase() + MES_ES[mes - 1].slice(1))} de ${ej}</b><button class="cal-nav" data-calmes="${mes < 12 ? mes + 1 : 12}">›</button></div>
    <div class="cal-grid">${['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'].map((n) => `<div class="cal-h">${n}</div>`).join('')}${celdas.join('')}</div>
    <div class="cal-leyenda"><span class="cal-ch ok">Presentado</span> <span class="cal-ch pe">Pendiente</span> <span class="cal-ch ko">Vencido</span></div>${lista}${aeatMes}</div>`;
}// Calendario del contribuyente de la AEAT: se lee el PDF y se guardan sus plazos (valen para todas las empresas)
async function cargarCalAeat(files) { files = PF(files, 'CALENDARIO');
  const f = files[0]; if (!f) return;
  try {
    const doc = await abrirPdfDoc(f), out = [];
    for (let p = 1; p <= doc.numPages; p++) { const tc = await (await doc.getPage(p)).getTextContent(); out.push(...lineasPagina(tc.items.map((i) => ({ x: i.transform[4], y: i.transform[5], str: i.str })))); }
    const r = leerCalendarioAeat(out.join('\n'), ejSel());
    if (!r.eventos.length) { toast(`${f.name}: no he encontrado plazos con modelos; ¿es el calendario del contribuyente?`); return; }
    (estado.calAeat ||= {})[r.ej] = { nombre: f.name, eventos: r.eventos, cargado: new Date().toISOString().slice(0, 10) };
    await guardar(); render(); toast(`${f.name}: ${r.eventos.length} plazos leídos del calendario de ${r.ej}`);
  } catch (err) { toast(`${f.name}: ${err.message}`); }
}
function vAdmin() {
  const emp = S.empresa, tab = S.admTab || 'cal';
  return `<h2>Calendario Fiscal${emp ? ' · ' + esc(emp) : ''}</h2>${pestañas('admin', ADM_TABS, tab, 'data-adm')}${tab === 'cal' ? vCalendario() : ''}`;
}
// ---------- Retenciones: las que soporta la empresa (R.I.ALQ y R.I.INT) y las que practica (modelos 111, 115 y 123) ----------
const RET_TABS = [['sop', 'Soportadas'], ['prac', 'Practicadas'], ['lis', 'Listado retenciones']];
// Emite el certificado de retenciones de un perceptor en PDF (profesionales: plantilla oficial del 111; capital mobiliario: estilo del 193)
async function emitirCertificado(tipo, nifP) {
  const emp = S.empresa, e = estado.empresas[emp]; if (!e) return;
  const ej = ejSel(), ms = mesesDeSel(emp, String(ej)).filter((m) => /^\d{4}-\d{2}$/.test(m)), cods = tipo === 'prof' ? ['I.PR.GN', 'I.PR.PRA', 'I.PR.SR'] : ['I.DV', 'I.DV.E', 'I.INT'];
  const L = procesar(lineasDe(emp, ms)).lineas.filter((l) => l.nif === nifP && cods.includes(l.cod)).map((l) => ({ nif: l.nif, nombre: l.nombre, codigo: l.cod, base: l.base, ret: Math.abs(l.cuota || 0), factura: l.doc, fechaTxt: fechaES(l.fecha) }));
  if (!L.length) return toast('No hay líneas de ese perceptor en el ejercicio');
  const cen = (e.aeat && e.aeat.censo) || {}; let razon = String(cen.razon || e.nombre || '').toUpperCase().trim();
  if (!/\bS\.?\s?[AL]\.?U?\.?$/.test(razon)) razon += /^A/.test(e.nif || '') ? ' S.A.' : /^B/.test(e.nif || '') ? ' S.L.' : '';
  const pagador = { nif: String(e.nif || ''), razon, muni: String((cen.fiscal && cen.fiscal.municipio) || (cen.social && cen.social.municipio) || 'GRANADA').toUpperCase(), hoy: new Date() };
  try { await (tipo === 'prof' ? certificadoProfesional : certificadoCapital)({ nifP, ej: String(ej), L, pagador, fmt }); } catch (err) { toast(err.message); }
}
// Informe imprimible (PDF) de todas las retenciones practicadas del periodo: mensual en gran empresa; en el resto, el trimestre completo
function periodoRetenciones(e) {
  const meses = S.sel ? mesesDeSel(S.empresa, S.sel).filter((m) => /^\d{4}-\d{2}$/.test(m)) : []; if (!meses.length) return null;
  const ym = meses[meses.length - 1], y = +ym.slice(0, 4), mm = +ym.slice(5), gran = e.grande === 'Sí';
  if (gran) return { gran, ms: [ym], txt: `${MES_ES[mm - 1]} ${y}` };
  const q = Math.ceil(mm / 3), ms = [0, 1, 2].map((i) => `${y}-${String(q * 3 - 2 + i).padStart(2, '0')}`);
  return { gran, ms, txt: `${q}.º trimestre de ${y} (${MES_ES[q * 3 - 3]} a ${MES_ES[q * 3 - 1]})` };
}
function imprimirRetenciones() {
  // PDF con la estructura del modelo 111 y el estilo de la aplicación: I. rendimientos del trabajo (mes a mes, con base y retención), II. actividades profesionales (factura a factura) y resultado
  const emp = S.empresa, e = estado.empresas[emp]; if (!e) return toast('Elige una empresa');
  const P = periodoRetenciones(e); if (!P) return toast('Todavía no hay periodos');
  const L = procesar(lineasDe(emp, P.ms)).lineas, nomMes = P.ms.map((m) => [m, (estado.nominas || {})[`${emp}|${m}`]]);
  const nomR = nomMes.map(([, r]) => r).filter(Boolean), nom = r2n(nomR.reduce((s, r) => s + (tot(r, 'irpf') || 0), 0)), nomDev = r2n(nomR.reduce((s, r) => s + (tot(r, 'dev') || 0), 0));
  const c = calcular111(L), g = (v) => fmt(v || 0), cero = (v) => (Math.abs(v || 0) < 0.005 ? '' : g(v));
  const porc = (l) => { const p = Math.abs(Number(l.pct)); if (p && !Number.isNaN(p)) return p; return l.base ? Math.abs((l.cuota || 0) / l.base) * 100 : 0; };
  const ls = L.filter((l) => ['I.PR.GN', 'I.PR.PRA'].includes(l.cod)).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
  const total = r2n(nom + c.ret), ejP = P.ms[0].slice(0, 4), perP = P.gran ? String(+P.ms[0].slice(5)).padStart(2, '0') : `${Math.ceil(+P.ms[0].slice(5) / 3)}T`;
  const cs = (n, v) => `<span class="cs"><i>${n}</i><b>${v}</b></span>`;
  const filaNom = nomMes.map(([m, r]) => `<tr><td>${esc(MES_ES[+m.slice(5) - 1])} ${m.slice(0, 4)}</td><td class="n">${r ? g(tot(r, 'dev')) : '—'}</td><td class="n">${r ? g(tot(r, 'irpf')) : '—'}</td></tr>`).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Modelo 111 · ${esc(emp)} · ${esc(P.txt)}</title><link rel="stylesheet" href="fuentes/fuentes.css"><link rel="stylesheet" href="style.css"><style>
    body{margin:0;padding:18px 22px;background:#fff;color:#153e66;font-family:'KG Numeros','Pathway','Segoe UI',sans-serif;font-size:14px}
    .cab{display:flex;justify-content:space-between;align-items:center;background:#153e66;color:#fff;border-radius:14px;padding:10px 18px}.cab b{font-size:18px;font-weight:400;display:block}.cab span{font-size:13px}.cab .mn{font-size:34px}
    h3{margin:16px 0 6px;font-size:15px;font-style:normal;font-weight:400;color:#153e66;border-left:4px solid #153e66;padding-left:8px}
    .box{border:1px solid #a9d3ee;border-radius:14px;padding:8px 12px;display:flex;gap:16px;flex-wrap:wrap}.box div{display:flex;flex-direction:column}.box small{font-size:11px;color:#4b6788}.box span{border:1px solid #a9d3ee;border-radius:50px;padding:3px 14px;min-width:80px}
    table{border-collapse:separate;border-spacing:0;width:100%;border:1px solid #9AA6C4;border-radius:10px;overflow:hidden}th,td{border-right:1px solid #9AA6C4;border-bottom:1px solid #9AA6C4;padding:4px 8px;font-size:13px;text-align:left}th{background:#FFFFCC;text-align:center;font-weight:400}th:last-child,td:last-child{border-right:0}tr:last-child td{border-bottom:0}td.n{text-align:right}tr.tot td{background:#e6f3fc}
    .res{display:flex;justify-content:space-between;align-items:center;border:1px solid #a9d3ee;border-radius:50px;padding:5px 16px;margin:6px 0}.cs{display:inline-flex;border:1px solid #153e66;border-radius:50px;overflow:hidden}.cs i{background:#FFFFCC;border-right:1px solid #153e66;padding:2px 10px;font-style:normal;font-size:12px}.cs b{padding:2px 14px;font-weight:400;min-width:110px;text-align:right}
    section{page-break-inside:avoid}@media print{.noprint{display:none}body{padding:8px}}</style></head><body>
    <div class="cab"><div><b>Retenciones e ingresos a cuenta del IRPF</b><span>Modelo 111 · Autoliquidación · ${esc(P.txt)}${P.gran ? ' · gran empresa, mensual' : ' · trimestral'}</span></div><div class="mn">111</div></div>
    <h3>Declarante (1)</h3><div class="box"><div><small>NIF</small><span>${esc(e.nif || '')}</span></div><div style="flex:1"><small>Apellidos y nombre o razón social</small><span>${esc(e.nombre || emp)}</span></div></div>
    <h3>Devengo (2)</h3><div class="box"><div><small>Ejercicio</small><span>${esc(ejP)}</span></div><div><small>Período</small><span>${esc(perP)}</span></div></div>
    <section><h3>I. Rendimientos del trabajo · casillas 02 y 03</h3><table><thead><tr><th>Mes</th><th>Base (total devengado)</th><th>Retenciones (IRPF)</th></tr></thead><tbody>${filaNom}<tr class="tot"><td>Total</td><td class="n">${g(nomDev)}</td><td class="n">${g(nom)}</td></tr></tbody></table></section>
    <section><h3>II. Rendimientos de actividades profesionales · casillas 07, 08 y 09 · ${c.n} perceptor${c.n === 1 ? '' : 'es'}</h3><table><thead><tr><th>Fecha</th><th>NIF</th><th>Factura</th><th>Perceptor</th><th>Base</th><th>% retención</th><th>Retención</th></tr></thead><tbody>${ls.map((l) => `<tr><td>${esc(fechaES(l.fecha))}</td><td>${esc(l.nif)}</td><td>${esc(l.doc)}</td><td>${esc(l.nombre)}</td><td class="n">${g(l.base)}</td><td class="n">${fmt(porc(l))} %</td><td class="n">${g(Math.abs(l.cuota || 0))}</td></tr>`).join('') || '<tr><td colspan="7">Sin retenciones de actividades profesionales en el periodo.</td></tr>'}<tr class="tot"><td colspan="4">Total</td><td class="n">${g(c.base)}</td><td></td><td class="n">${g(c.ret)}</td></tr></tbody></table></section>
    <section><h3>Resultado</h3><div class="res"><span>Total liquidación · retenciones del trabajo y de actividades profesionales</span>${cs('28', g(total))}</div><div class="res"><span>Resultado a ingresar (28 − 29)</span>${cs('30', g(total))}</div></section>
    <p class="noprint" style="margin-top:12px"><button onclick="window.print()">Imprimir / Guardar como PDF</button></p></body></html>`;
  const w = window.open('', '_blank'); if (!w) return toast('El navegador ha bloqueado la ventana de impresión: permite las ventanas emergentes de esta página');
  w.document.open(); w.document.write(html); w.document.close(); w.focus(); setTimeout(() => { try { w.print(); } catch { /* el usuario puede imprimir con el botón */ } }, 900);
}
function vRetenciones() {
  const tab = S.retTab || 'sop', emp = S.empresa, e = estado.empresas[emp];
  const cab = `<h2>Retenciones${emp ? ' · ' + esc(emp) : ''}</h2>${pestañas('ret', RET_TABS, tab, 'data-rtab')}`;
  if (!emp || !e) return cab + '<div class="warn">Elige o crea una empresa.</div>';
  let d = null; try { d = datos(); } catch { /* sin libros */ }
  if (!d || !d.lineas || !d.lineas.length) return cab + '<div class="warn">Todavía no hay libros de IVA de este periodo: importa los libros y esta pantalla se rellenará.</div>';
  const per = esc(periodoES(S.sel)), g = (v) => fmt(v || 0);
  if (tab === 'lis') {
    // Listado de retenciones del ejercicio entero por perceptor, como lo declara la AEAT en los resúmenes anuales 190, 180 y 193 (nóminas aparte)
    const ejr = ejSel(), ms = mesesDeSel(emp, String(ejr)).filter((m) => /^\d{4}-\d{2}$/.test(m)), L = procesar(lineasDe(emp, ms)).lineas;
    const agr = (cods, porCod) => { const m = new Map(); for (const l of L.filter((x) => cods.includes(x.cod))) { const k = l.nif + '|' + (porCod ? l.cod : ''), p = m.get(k) || { nif: l.nif, nombre: l.nombre, cod: l.cod, base: 0, ret: 0 }; p.base = r2n(p.base + (l.base || 0)); p.ret = r2n(p.ret + Math.abs(l.cuota || 0)); m.set(k, p); } return [...m.values()].sort((a, b) => String(a.nombre).localeCompare(String(b.nombre))); };
    const tipoP = (x) => (x.base ? fmt((x.ret / x.base) * 100) + ' %' : '—'), sum = (a, k) => r2n(a.reduce((s, x) => s + x[k], 0));
    const tabla = (cols, filas, tb, tr, ncol) => `<div class="cens-wrap"><table class="dash-tab"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas}<tr class="tot200"><td colspan="${ncol}">Total</td><td class="n">${g(tb)}</td><td></td><td class="n">${g(tr)}</td></tr></tbody></table></div>`;
    const globo = (tit, cuerpo) => `<section class="gret"><h4>${tit}</h4>${cuerpo}</section>`;
    const prof = agr(['I.PR.GN', 'I.PR.PRA']), alq = agr(['I.ALQ']), cap = agr(['I.DV', 'I.DV.E', 'I.INT'], true), exe = cap.filter((x) => x.cod === 'I.DV.E'), con = cap.filter((x) => x.cod !== 'I.DV.E');
    const lk = (tipo, x) => `<a class="lnk" data-cert="${tipo}|${esc(x.nif)}" title="Emitir el certificado de retenciones de ${ejr} en PDF">${esc(x.nombre)}</a>`;
    const fp = (x, tipo) => `<tr><td>${tipo ? lk(tipo, x) : esc(x.nombre)}</td><td>${esc(x.nif)}</td><td class="n">${g(x.base)}</td><td class="n">${tipoP(x)}</td><td class="n">${g(x.ret)}</td></tr>`;
    const fc = (x) => `<tr><td>${lk('cap', x)}</td><td>${esc(x.nif)}</td><td>${x.cod === 'I.INT' ? 'Intereses' : x.cod === 'I.DV.E' ? 'Dividendos exentos' : 'Dividendos'}</td><td class="n">${g(x.base)}</td><td class="n">${tipoP(x)}</td><td class="n">${g(x.ret)}</td></tr>`;
    const vacio = '<p class="muted">Sin operaciones en el ejercicio.</p>';
    return `${cab}<div class="card cens-aeat"><h3 style="margin-top:0">Listado de retenciones · ejercicio ${ejr}</h3><p class="muted">Retenciones del ejercicio entero por perceptor, tal como se declaran en los resúmenes anuales de la AEAT (190, 180 y 193). Las nóminas no entran: van en la pestaña de retenciones practicadas.</p>
      ${globo('Profesionales · modelos 111 y 190', prof.length ? tabla(['Profesional', 'NIF', 'Base ejercicio', 'Tipo', 'Retención ejercicio'], prof.map((x) => fp(x, 'prof')).join(''), sum(prof, 'base'), sum(prof, 'ret'), 2) : vacio)}
      ${globo('Arrendamientos · modelos 115 y 180', alq.length ? tabla(['Arrendador', 'NIF', 'Base ejercicio', 'Tipo', 'Retención ejercicio'], alq.map((x) => fp(x)).join(''), sum(alq, 'base'), sum(alq, 'ret'), 2) : vacio)}
      ${globo('Capital mobiliario · modelos 123 y 193', cap.length ? tabla(['Perceptor', 'NIF', 'Concepto', 'Base ejercicio', 'Tipo', 'Retención ejercicio'], con.map(fc).join('') + exe.map(fc).join(''), sum(cap, 'base'), sum(cap, 'ret'), 3) : vacio)}</div>`;
  }
  if (tab === 'sop') {
    // un globo para los alquileres (R.I.ALQ) y otro para los intereses (R.I.INT)
    const GRUPOS = [['R.I.ALQ', 'Alquileres · R.I.ALQ'], ['R.I.INT', 'Intereses · R.I.INT']];
    const globo = ([cod, tit]) => {
      const ls = d.lineas.filter((l) => l.cod === cod).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)));
      const base = r2n(ls.reduce((s, l) => s + (l.base || 0), 0)), ret = r2n(ls.reduce((s, l) => s + Math.abs(l.cuota || 0), 0)); // las retenciones soportadas se enseñan en positivo
      return `<section class="gret"><h4>${tit}</h4>${ls.length ? `<div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Asiento</th><th>Documento</th><th>Fecha</th><th>NIF</th><th>Nombre</th><th>Base</th><th>%</th><th>Retención</th></tr></thead><tbody>${ls.map((l) => `<tr><td>${esc(l.asiento)}</td><td>${esc(l.doc)}</td><td class="c">${esc(fechaES(l.fecha))}</td><td>${esc(l.nif)}</td><td>${esc(l.nombre)}</td><td class="n">${g(l.base)}</td><td class="n">${esc(Number.isNaN(Math.abs(Number(l.pct))) ? l.pct : Math.abs(Number(l.pct)))}</td><td class="n">${g(Math.abs(l.cuota))}</td></tr>`).join('')}<tr class="tot200"><td colspan="5">Total</td><td class="n">${g(base)}</td><td></td><td class="n">${g(ret)}</td></tr></tbody></table></div>` : `<p class="muted">No hay líneas ${cod} en este periodo.</p>`}</section>`;
    };
    const total = r2n(d.lineas.filter((l) => ['R.I.ALQ', 'R.I.INT'].includes(l.cod)).reduce((s, l) => s + Math.abs(l.cuota || 0), 0));
    return `${cab}<div class="card cens-aeat"><h3 style="margin-top:0">Retenciones soportadas · ${per}</h3>${GRUPOS.map(globo).join('')}<p class="muted">Total retenciones soportadas: ${g(total)}</p></div>`;
  }  const meses = S.sel ? mesesDeSel(emp, S.sel).filter((m) => /^\d{4}-\d{2}$/.test(m)) : [];
  const nom = r2n(meses.map((m) => (estado.nominas || {})[`${emp}|${m}`]).filter(Boolean).reduce((s, r) => s + (tot(r, 'irpf') || 0), 0));
  const nomDev = r2n(meses.map((m) => (estado.nominas || {})[`${emp}|${m}`]).filter(Boolean).reduce((s, r) => s + (tot(r, 'dev') || 0), 0)); // base de las nóminas: el total devengado de la nómina del mes
  const c111 = calcular111(d.lineas), c115 = calcular115(d.lineas), c123 = calcular123(d.lineas);
  // un globo por cada retención (111, 115 y 123), cada uno con su resumen y el detalle de sus perceptores
  const tabla = (cols, filas) => `<div class="cens-wrap"><table class="dash-tab"><thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${filas}</tbody></table></div>`;
  const porc = (l) => { const p = Math.abs(Number(l.pct)); if (p && !Number.isNaN(p)) return p; return l.base ? Math.abs((l.cuota || 0) / l.base) * 100 : 0; };
  const percepL = (cods) => { const ls = d.lineas.filter((l) => cods.includes(l.cod)).sort((a, b) => String(a.fecha).localeCompare(String(b.fecha))); return ls.length ? `<h5>Facturas</h5>${tabla(['Fecha', 'NIF', 'Factura', 'Perceptor', 'Base', '% retención', 'Retención'], ls.map((l) => `<tr><td class="c">${esc(fechaES(l.fecha))}</td><td>${esc(l.nif)}</td><td>${esc(l.doc)}</td><td>${esc(l.nombre)}</td><td class="n">${g(l.base)}</td><td class="n">${fmt(porc(l))} %</td><td class="n">${g(Math.abs(l.cuota || 0))}</td></tr>`).join(''))}` : ''; };
  const percep = (c) => (c.perceptores.length ? `<h5>Perceptores</h5>${tabla(['NIF', 'Perceptor', 'Base', 'Retención'], c.perceptores.map((q) => `<tr><td>${esc(q.nif)}</td><td>${esc(q.nombre)}</td><td class="n">${g(q.base)}</td><td class="n">${g(q.ret)}</td></tr>`).join(''))}` : '');
  const fila = (t, n, b, r) => `<tr><td>${esc(t)}</td><td class="n">${n}</td><td class="n">${b === null ? '' : g(b)}</td><td class="n">${g(r)}</td></tr>`;
  const globo = (m, tit, filas, total, cods) => `<section class="gret"><h4>Modelo ${m} · ${esc(tit)}</h4>${tabla(['Concepto', 'Perceptores', 'Base', 'Retención'], filas + `<tr class="tot200"><td colspan="3">Total modelo ${m}</td><td class="n">${g(total)}</td></tr>`)}${percepL(cods)}</section>`;
  return `${cab}<div class="card cens-aeat"><h3 style="margin-top:0">Retenciones practicadas · ${per}</h3><div class="bar noprint"><button class="btn p" id="retImprimir">Imprimir / PDF de las retenciones del periodo</button><span class="muted">${e.grande === 'Sí' ? 'Gran empresa: sale el mes elegido.' : 'Sale el trimestre completo.'}</span></div>
    ${globo('111', 'Trabajo y actividades profesionales', fila('Rendimientos del trabajo (nóminas)', '', nomDev, nom) + fila('Actividades profesionales (I.PR.GN, I.PR.PRA)', c111.n, c111.base, c111.ret), nom + c111.ret, ['I.PR.GN', 'I.PR.PRA'])}
    ${globo('115', 'Arrendamientos', fila('Arrendamientos de inmuebles urbanos (I.ALQ)', c115.n, c115.base, c115.ret), c115.ret, ['I.ALQ'])}
    ${globo('123', 'Capital mobiliario', fila('Capital mobiliario (I.DV, I.DV.E, I.INT)', c123.n, c123.base, c123.ret), c123.ret, ['I.DV', 'I.DV.E', 'I.INT'])}
    <p class="muted">Total retenciones practicadas: ${g(nom + c111.ret + c115.ret + c123.ret)}</p></div>`;
}
// ---------- Presentaciones: resúmenes, lo presentado y lo pendiente de presentar ----------
const PRES_TABS = [['RES', 'Resúmenes'], ['PRES', 'Presentadas'], ['PEND', 'Pendiente presentación']];
// Informativas: resúmenes anuales 190 (trabajo y profesionales), 180 (alquileres) y 193 (capital mobiliario), por perceptor y mes a mes
const INF_MODS = { 190: ['Modelo 190 · resumen anual de retenciones del trabajo y de actividades profesionales', '111'], 180: ['Modelo 180 · resumen anual de retenciones por arrendamientos de inmuebles urbanos', '115'], 193: ['Modelo 193 · resumen anual de retenciones del capital mobiliario', '123'] };
// ---------- Intrastat (portado de ContaGestión): líneas de Dynamics, avisos, fichero .txt de la AEAT y conciliación con el 349 ----------
const intraDatos = (e) => { const d = (e.intra ||= { rows: [], cfg: {}, exp: {} }); d.rows ||= []; d.cfg = { ...INTRA_CFG0, ...(d.cfg || {}) }; d.exp = { per: String(new Date().getMonth() + 1).padStart(2, '0'), flujo: 'ambos', ...(d.exp || {}) }; return d; };
let intraFich = [];
const esEnt = (l) => l.cod === 'R.UE', esAdq = (l) => /^S\.UE\.(NR|RD|SR)$/.test(l.cod || '');
function intraLibros(emp, ej, existentes) {
  const ent = [], adq = [], porMes = {};
  for (let m = 1; m <= 12; m++) { const ym = `${ej}-${String(m).padStart(2, '0')}`; if (!existentes.has(ym)) { porMes[m] = { ent: [], adq: [] }; continue; } const L = procesar(lineasDe(emp, [ym])).lineas; porMes[m] = { ent: L.filter(esEnt), adq: L.filter(esAdq) }; ent.push(...porMes[m].ent); adq.push(...porMes[m].adq); }
  return { ent, adq, porMes };
}
function vIntrastat(emp, e, ej, soloConc) {
  const D = intraDatos(e), C = D.cfg, existentes = new Set(mesesDeSel(emp, String(ej)).filter((m) => /^\d{4}-\d{2}$/.test(m))), LB = intraLibros(emp, ej, existentes);
  const O = calcIntra(D.rows, C, LB.ent, LB.adq), nf2 = (v) => fmt(v || 0), gu = (v) => (Math.abs(v || 0) < 0.005 ? '<span class="cero">-</span>' : nf2(v));
  const idx0 = O.map((o, i) => [o, i]).filter(([o]) => o.anio === ej || o.anio === ''), mSel = S.intraMes || 0, idx = mSel ? idx0.filter(([o]) => o.mes === mSel) : idx0;
  const nMes = (m) => idx0.filter(([o]) => o.mes === m).length;
  const cfgIn = (k, t, w) => `<label class="it-l">${t} <input class="facin" data-intracfg="${k}" value="${esc(C[k])}" size="${w || 8}"></label>`;
  const cfg = `<div class="it-cfg">${cfgIn('tol', 'Tolerancia (€):', 5)}${cfgIn('incoterm', 'Incoterm:', 5)}${cfgIn('regimen', 'Régimen estadístico:', 3)}${cfgIn('ncDef', 'NC sin código:', 10)}${cfgIn('txtServ', 'Texto de servicios en Categoría:', 12)}<label class="it-l">NIF en introducciones <select data-intracfg="nifIntro">${['Sí', 'No'].map((v) => `<option${C.nifIntro === v ? ' selected' : ''}>${v}</option>`).join('')}</select></label></div>`;
  // aviso del día 4 (solo HER, ESP, HIS, FER: se presenta por meses)
  let dia4 = '';
  if (oblIntrastat(e, emp)) {
    const hoy = new Date(), ene = hoy.getMonth() === 0, mm = ene ? 12 : hoy.getMonth(), yy = ene ? hoy.getFullYear() - 1 : hoy.getFullYear(), n = O.filter((o) => o.anio === yy && o.mes === mm).length;
    dia4 = n ? `<p class="muted" style="color:#1a7f37">✓ Intrastat de ${MES_L[mm - 1].toLowerCase()} ${yy} cargado (${n} líneas).</p>` : hoy.getDate() >= 4 ? `<div class="warn">⚠ Desde el día 4 toca sacar de Dynamics el Intrastat de <b>${MES_L[mm - 1].toLowerCase()} ${yy}</b>: todavía no hay líneas de ese mes. Descarga el Excel y suéltalo aquí.</div>` : `<p class="muted">El día 4 se saca de Dynamics el Intrastat del mes anterior (${MES_L[mm - 1].toLowerCase()} ${yy}).</p>`;
  }
  const subm = `<div class="it-meses noprint"><button class="btn${mSel ? '' : ' p'}" data-intrames="0">Todos (${idx0.length})</button>${MES_L.map((t, i) => (nMes(i + 1) ? `<button class="btn${mSel === i + 1 ? ' p' : ''}" data-intrames="${i + 1}">${t.slice(0, 3)} (${nMes(i + 1)})</button>` : '')).join('')}</div>`;
  const cel = (v, i, j) => { const t = v == null ? '' : String(v); return `<td><input class="facin" data-intracel="${i}|${j}" value="${esc(t)}" size="${Math.max(4, Math.min(28, t.length + 1))}"></td>`; };
  const tabla = D.rows.length ? `<div class="cens-wrap" style="max-height:520px;overflow:auto"><table class="dash-tab inf it-tab"><thead><tr><th></th>${INTRA_COLS.map((c) => `<th>${c}</th>`).join('')}${['Año', 'Mes', 'Flujo', 'Est. miembro', 'Servicio', 'NC exportar', 'NIF exportar', 'Incluir', 'Valor facturado (€)', 'Avisos', 'Flujo conciliación', 'Importe conciliación (€)'].map((c) => `<th class="gris">${c}</th>`).join('')}</tr></thead><tbody>
    ${idx.map(([o, i]) => `<tr data-ffac="${esc(String(o.r[13] || '')).toUpperCase()}" data-fnif="${esc(`${o.r[10] || ''} ${o.nifExp || ''}`).toUpperCase()}" data-fpais="${esc(`${o.r[2] || ''} ${o.em || ''}`).toUpperCase()}"><td><a class="lnk" data-intradel="${i}" title="Quitar esta línea">✖</a></td>${INTRA_COLS.map((_, j) => cel(j === 0 ? (o.fecha ? fdmy(o.fecha) : o.r[0]) : o.r[j], i, j)).join('')}
      <td class="c">${o.anio}</td><td class="c">${o.mes}</td><td${o.flujoF !== o.flujo ? ' title="Valor negativo: en el fichero va en el flujo contrario"' : ''}>${o.flujoF}${o.flujoF !== o.flujo ? ' ↔' : ''}</td><td class="c">${o.em}</td><td class="c">${o.servicio}</td><td>${esc(o.nc)}</td><td>${esc(o.nifExp)}</td><td class="c">${o.incluir}</td><td class="n">${gu(o.valor)}</td><td class="${/✖/.test(o.avisos) ? 'd-ko' : ''}">${esc(o.avisos)}</td><td>${o.flujoConc}</td><td class="n">${gu(o.impConc)}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted">${idx.length} línea(s) ${mSel ? `de ${MES_L[mSel - 1].toLowerCase()} ` : ''}de ${ej}${D.rows.length > idx0.length ? ` · ${D.rows.length - idx0.length} de otros ejercicios guardadas` : ''}. Las celdas con borde se pueden corregir; las grises se calculan solas. ✖ = error que corregir antes de presentar; • = informativo.</p>` : '<p class="muted">Sin datos: suelta la descarga de Dynamics o pégala abajo.</p>';
  // exportación .txt
  const E = D.exp, meses = /^\dT$/.test(E.per) ? [1, 2, 3].map((k) => (+E.per[0] - 1) * 3 + k) : [+E.per], flujos = E.flujo === 'ambos' ? ['Expedición', 'Introducción'] : [E.flujo];
  intraFich = []; meses.forEach((m) => flujos.forEach((fl) => {
    const sel = O.filter((o) => o.anio === ej && o.mes === m && o.flujoF === fl && o.incluir === 1), excl = O.filter((o) => o.anio === ej && o.mes === m && o.flujoF === fl && o.incluir === 0).length, err = sel.filter((o) => /✖/.test(o.avisos)).length;
    const st = (sel.length === 0 ? 'Sin líneas en este mes' : sel.length > 1000 ? '⚠ Más de 1000 líneas: dividir en varias declaraciones' : err ? `⚠ ${err} línea(s) con errores (✖ en Avisos)` : '✓ Listo para exportar') + (excl ? ` · ${excl} servicio(s) excluido(s)` : '');
    intraFich.push({ fl, m, nombre: `INTRASTAT_${fl === 'Expedición' ? 'E' : 'I'}_${ej}_${String(m).padStart(2, '0')}.txt`, estado: st, txt: sel.map((o) => lineaIntra(o, C)).join('\r\n'), n: sel.length });
  }));
  const exp = `<div class="bar noprint"><label class="it-l">Periodo <select data-intraexp="per">${Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map((v) => `<option value="${v}"${E.per === v ? ' selected' : ''}>${v} - ${MES_L[+v - 1]}</option>`).join('')}${['1T', '2T', '3T', '4T'].map((v) => `<option value="${v}"${E.per === v ? ' selected' : ''}>${v} (3 ficheros por flujo)</option>`).join('')}</select></label>
    <label class="it-l">Flujo <select data-intraexp="flujo">${[['ambos', 'Expedición + Introducción'], ['Expedición', 'Expedición'], ['Introducción', 'Introducción']].map(([v, t]) => `<option value="${v}"${E.flujo === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
    ${intraFich.map((f, k) => `<div class="it-fich"><b>Declaración ${f.fl === 'Expedición' ? 'EXPEDICIÓN (E)' : 'INTRODUCCIÓN (I)'} · ${MES_L[f.m - 1].toUpperCase()} ${ej}</b> · ${f.n} línea(s) · <span class="${/✖|⚠/.test(f.estado) ? 'd-ko' : ''}">${esc(f.estado)}</span>
      <div class="bar noprint"><button class="btn p" data-intradesc="${k}"${f.n ? '' : ' disabled'}>⬇ Descargar ${esc(f.nombre)}</button> <button class="btn" data-intracopia="${k}"${f.n ? '' : ' disabled'}>Copiar</button></div>${f.n ? `<pre class="it-pre">${esc(f.txt)}</pre>` : ''}</div>`).join('')}
    <p class="muted">Formato de línea: EM;Provincia;Incoterm;Naturaleza;Transporte;Puerto;NC;País origen;Régimen;Masa kg;Unid.supl.;Valor facturado;Valor estadístico;NIF IVA. Guarda el .txt en una carpeta llamada AEAT y en la Sede (Intrastat › Presentación por fichero) indica flujo, mes y año.</p>`;
  // conciliación Intrastat – 349 (bienes), mes a mes y por factura
  const cm = (m) => conciliarMes(O, m, ej, LB.porMes[m].ent, LB.porMes[m].adq, +C.tol || 0);
  const resMes = Array.from({ length: 12 }, (_, i) => i + 1).map((m) => { const x = cm(m), hay = x['Expedición'].F.length || x['Introducción'].F.length; return { m, x, hay }; }).filter((r) => r.hay);
  const bad = (x) => ['Expedición', 'Introducción'].some((fl) => Math.abs(x[fl].it - x[fl].lib) > (+C.tol || 0));
  const mc = S.intraConc && resMes.some((r) => r.m === S.intraConc) ? S.intraConc : (resMes[resMes.length - 1] || {}).m;
  const resumen = resMes.length ? `<div class="cens-wrap"><table class="dash-tab inf"><thead><tr><th>Mes</th><th>Intrastat expediciones</th><th>349 clave E</th><th>Diferencia</th><th>Intrastat introducciones</th><th>349 clave A</th><th>Diferencia</th><th>Estado</th></tr></thead><tbody>${resMes.map(({ m, x }) => { const dE = r2n(x['Expedición'].it - x['Expedición'].lib), dI = r2n(x['Introducción'].it - x['Introducción'].lib), ko = bad(x); return `<tr data-intraconc="${m}" style="cursor:pointer${m === mc ? ';font-weight:bold' : ''}"><td>${MES_L[m - 1]}</td><td class="n">${gu(x['Expedición'].it)}</td><td class="n">${gu(x['Expedición'].lib)}</td><td class="n">${gu(dE)}</td><td class="n">${gu(x['Introducción'].it)}</td><td class="n">${gu(x['Introducción'].lib)}</td><td class="n">${gu(dI)}</td><td class="c">${ko ? '<span class="d-ko">✖ Revisar</span>' : '<span class="d-ok">✓ Cuadra</span>'}</td></tr>`; }).join('')}</tbody></table></div>` : '<p class="muted">Sin líneas Intrastat ni facturas de bienes del 349 en el ejercicio.</p>';
  const detalle = mc ? (() => { const x = cm(mc); return ['Expedición', 'Introducción'].map((fl) => { const T = x[fl], ko = T.F.filter((f) => f.est[0] === 'ko'); return `<section class="gret"><h4>${fl === 'Expedición' ? 'Expediciones · 349 clave E' : 'Introducciones · 349 clave A'} · ${MES_L[mc - 1]} ${ej}</h4>${T.F.length ? `<div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Factura</th><th>Intrastat</th><th>349 (libros)</th><th>Diferencia</th><th>Estado</th></tr></thead><tbody>${T.F.map((f) => `<tr><td>${esc(f.fac)}</td><td class="n">${gu(f.it)}</td><td class="n">${gu(f.lib)}</td><td class="n">${gu(f.dif)}</td><td class="${f.est[0] === 'ok' ? 'd-ok' : 'd-ko'}">${f.est[0] === 'ok' ? '✓' : '✖'} ${esc(f.est[1])}</td></tr>`).join('')}<tr class="tot200"><td>Total</td><td class="n">${gu(T.it)}</td><td class="n">${gu(T.lib)}</td><td class="n">${gu(r2n(T.it - T.lib))}</td><td>${ko.length ? `${ko.length} factura(s) a revisar` : 'Todo cuadra'}</td></tr></tbody></table></div>` : '<p class="muted">Sin operaciones.</p>'}</section>`; }).join(''); })() : '';
  if (soloConc) return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación Intrastat - 349 · bienes · ${ej}${emp ? ' · ' + esc(emp) : ''}</h3>${resumen}<p class="muted">Intrastat (líneas de Dynamics de la pestaña Informativas › Intrastat) frente al 349 de los libros: expediciones con la clave E (R.UE) e introducciones con la clave A (S.UE.NR/RD/SR), mes a mes y por factura. Pulsa un mes para ver las facturas. Cuadra si la diferencia no pasa de la tolerancia (${esc(String(C.tol))} €). Solo lee: no cambia ningún dato.</p></div>${detalle}`;
  const vacia = D.rows.length ? ` <button class="btn" data-intravaciar="1">Vaciar las líneas de ${ej}</button>${mSel ? ` <button class="btn" data-intravaciarmes="${mSel}">Vaciar ${MES_L[mSel - 1].toLowerCase()}</button>` : ''}` : '';
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Intrastat · líneas de Dynamics · ${ej}</h3><p class="muted">Distribuciones = Expedición, Llegadas = Introducción. País ISO3 → ISO2. Los servicios (Categoría con «${esc(C.txtServ)}») se excluyen; un producto sin NC toma el NC por defecto. El 349 se calcula desde los libros (R.UE y S.UE.NR/RD/SR).</p>${cfg}${dia4}
    <div class="drop noprint" id="dropIntra"><b>Suelta aquí el Excel o CSV de Dynamics</b> (o de Business Central) o <button class="btn p" id="intraElegir">Elegir archivo</button><input id="intraFile" type="file" accept=".xlsx,.xlsm" multiple hidden> — se añade a lo que hay; las líneas ya cargadas no se repiten</div>
    <div class="noprint" style="margin:8px 0"><textarea id="intraPega" rows="3" style="width:100%;font-size:11px" placeholder="…o pega aquí las filas copiadas de Excel (${INTRA_COLS.join(', ')})"></textarea><button class="btn" id="intraPegaBtn">Añadir lo pegado</button> <button class="btn" id="intraAdd">＋ Añadir línea a mano</button>${vacia}</div>
    ${D.rows.length ? `<div class="bar noprint">Buscar: ${[['fac', 'Nº factura'], ['nif', 'CIF / NIF'], ['pais', 'País']].map(([k, t]) => `<label class="it-l">${t} <input data-intrafil="${k}" size="12"></label>`).join(' ')}</div>` : ''}${subm}${tabla}</div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Exportación Intrastat (formato AEAT .txt)</h3>${exp}</div>`;
}
// ---------- Conciliaciones · Fiscales y Contables (portadas de ContaGestión; solo leen) ----------
const CF_TABS = [['111', 'Modelo 111'], ['115', 'Modelo 115'], ['123', 'Modelo 123'], ['303', 'Modelo 303'], ['siiE', 'SII emitidas'], ['siiR', 'SII recibidas'], ['200', 'Modelo 200'], ['202', 'Modelo 202'], ['592', 'Modelo 592'], ['583', 'Modelo 583'], ['349', 'Intrastat - 349']];
const CC_TABS = [['cuimp', 'Cuentas - Impuestos'], ['civa', 'Cuentas 472 / 477'], ['cruce', 'Cruce facturas del grupo']];
const CL_TABS = [['ss', 'Seguridad Social']];
// Saldo de cada cuenta de impuestos (47x) a fin del periodo elegido frente al importe presentado en su modelo
function vCuentasImp(ej) {
  const emp = S.empresa, e = estado.empresas[emp];
  if (!emp || !e) return '<div class="warn">Elige o crea una empresa.</div>';
  if (!hayMayor(emp)) return '<div class="warn">No hay mayor cargado de esta empresa: importa el mayor en Cuentas contables.</div>';
  const mt = /^(\d{4})-T(\d)$/.exec(S.sel || ''), mm = /^(\d{4})-(\d{2})$/.exec(S.sel || '');
  const m1 = mt ? +mt[2] * 3 : mm ? +mm[2] : 12, txt = mt ? `${mt[2]}T` : mm ? MESES[m1 - 1] : 'todo el ejercicio';
  const corte = `${ej}-${String(m1).padStart(2, '0')}-31`, idx = crearIndice(e.presentadas || []), pyme = e.tipo === 'PYME';
  // periodo del modelo a fin del periodo: PYME → último trimestre cerrado (si aún no hay, el 4T del año anterior); resto → el mes
  const [y, m] = pyme ? (m1 >= 3 ? [ej, Math.floor(m1 / 3) * 3] : [ej - 1, 12]) : [ej, m1];
  const cas = (mod, ...k) => { const c = casillasMes(idx, mod, y, m); if (!c) return null; const v = k.map((x) => c[x]).filter((x) => typeof x === 'number'); return v.length ? r2n(v.reduce((a, b) => a + b, 0)) : null; };
  const suma = (a, b) => (a === null && b === null ? null : r2n((a || 0) + (b || 0)));
  const todas = Object.values((estado.mayor || {})[emp] || {}).map((x) => x.c);
  const tiene03 = todas.some((c) => String(c).startsWith('4751.03'));
  const pr = (mod, ejx) => (e.presentadas || []).filter((p) => p.modelo === mod && ejPer(p).ej === String(ejx));
  const p200 = pr('200', ej - 1), r200 = p200.length ? r2n(p200.reduce((s, p) => s + (+p.importe || 0), 0)) : null;
  const p202 = [['1P', 4], ['2P', 10], ['3P', 12]].filter(([, mm2]) => m1 >= mm2).map(([p]) => pr('202', ej).filter((x) => String(ejPer(x).per).toUpperCase() === p));
  const v202 = !p202.length ? 0 : p202.some((a) => !a.length) ? null : r2n(p202.flat().reduce((s, p) => s + (+p.importe || 0), 0));
  const liq = cas('303', '71'), c87 = cas('303', '87');
  // pagos fraccionados: la 4730.05 (o la 4730.01 si la empresa usa la 4730.00 para retenciones); el resto de la 4730 son retenciones soportadas, sin modelo
  const pf202 = todas.some((c) => String(c).startsWith('4730.00')) ? '4730.01' : '4730.05';
  // [prefijo de cuenta, descripción, modelo, lado D/H, importe del modelo]
  const DEF = [
    ['4700', 'H.P. deudora por IVA · a compensar', 'MODELO 303 IVA A COMPENSAR', 'D', liq === null && c87 === null ? null : r2n((c87 || 0) + (m1 === 12 && liq < 0 ? -liq : 0))],
    ['4709', 'H.P. deudora por devolución del Impuesto sobre Sociedades', 'MODELO 200 A DEVOLVER', 'D', r200 === null ? null : Math.max(0, -r200)],
    [pf202, 'Pagos fraccionados del Impuesto sobre Sociedades', 'MODELO 202 PAGO A CUENTA', 'D', v202],
    ['4750.01', 'H.P. acreedora por IVA', 'MODELO 303 IVA A INGRESAR', 'H', liq === null ? null : Math.max(0, liq)],
    ['4751.01', tiene03 ? 'Retenciones del trabajo' : 'Retenciones del trabajo y profesionales', tiene03 ? 'MODELO 111 RETENCIONES RDTOS DEL TRABAJO' : 'MODELO 111 TRABAJO Y ACTIV. ECONÓMICAS', 'H', tiene03 ? cas('111', '03', '06') : suma(cas('111', '03', '06'), cas('111', '09'))],
    ['4751.02', tiene03 ? 'Retenciones de actividades económicas' : 'Retenciones de alquileres', tiene03 ? 'MODELO 111 ACTIV. ECONÓMICAS' : 'MODELO 115 RETENCIONES ALQUILERES', 'H', tiene03 ? cas('111', '09') : cas('115', '03')],
    ['4751.03', 'Retenciones del capital inmobiliario', 'MODELO 115 RETENCIONES ALQUILERES', 'H', cas('115', '03')],
    ['4751.04', 'Retenciones del capital mobiliario', 'MODELO 123 RETENCIONES CAPITAL MOBILIARIO', 'H', cas('123', '09')],
    ['4752', 'H.P. acreedora por Impuesto sobre Sociedades', 'MODELO 200 A INGRESAR', 'H', r200 === null ? null : Math.max(0, r200)],
  ];
  const ini = `${ej}-01-01`, ctasUnicas = [...new Set(todas)];
  const SIN = [['4650', 'Remuneraciones pendientes de pago'], ['4730', 'Retenciones y pagos a cuenta (soportadas)'], ['4745', 'Crédito por pérdidas a compensar'], ['4750.10', 'H.P. acreedora por IVA diferido'], ['4720', 'H.P. IVA soportado'], ['4722', 'H.P. IVA soportado (importaciones)'], ['4770', 'H.P. IVA repercutido'], ['6310', 'Otros tributos'], ['6400', 'Sueldos y salarios'], ['6420', 'Seguridad Social a cargo de la empresa']];
  const calc = (pref, nombre, modelo, lado, v, excl) => {
    const ms = ctasUnicas.filter((c) => String(c).startsWith(pref) && !(excl || []).includes(c)), pyg = /^6/.test(pref);
    const movs = ms.flatMap((c) => movsDe(emp, c)).filter((l) => String(l.fecha) <= corte && (!pyg || String(l.fecha) >= ini));
    const saldo = r2n(movs.reduce((s, l) => s + (+l.debe || 0) - (+l.haber || 0), 0)), imp = v === undefined || v === null ? null : r2n(lado === 'H' ? -v : v);
    return { pref, nombre, modelo, hoja: 'ExCta' + pref, cuentas: ms.sort().join(', ') || pref, saldo, imp, dif: r2n(saldo - (imp || 0)), hay: ms.length > 0 };
  };
  const filas = DEF.map(([p, n, m, l, v]) => calc(p, n, m, l, v)).filter((f) => f.hay);
  const usadas = DEF.map((d) => d[0]);
  const sin = SIN.map(([p, n]) => calc(p, n, '', 'D', undefined, p === '4730' ? ctasUnicas.filter((c) => String(c).startsWith(pf202)) : [])).filter((f) => f.hay && !usadas.includes(f.pref));
  if (!filas.length && !sin.length) return '<div class="warn">El mayor de esta empresa no tiene movimientos en las cuentas de impuestos.</div>';
  const g = (v) => (v === null ? '<span class="rz0">–</span>' : fmt(v)), tot = (L, k) => r2n(L.reduce((s, f) => s + (f[k] || 0), 0));
  const difC = (d) => `<td class="n" style="font-weight:700;${Math.abs(d) <= 0.005 ? 'color:#0a6' : 'color:#a4161a;background:#fde7e7'}">${fmt(d)}</td>`;
  const fe = (d) => d.split('-').reverse().join('/');
  return `<div class="card cens-aeat"><div class="muted">${esc(e.nombre || emp)} · ${esc(e.nif || '')}</div>
    <h3 style="margin:6px 0 0">SALDOS DE CUENTAS POR PERIODO · HOJAS ExCta</h3><p class="muted">Papel de trabajo: saldo de cada cuenta según el ejercicio y periodo seleccionados (el periodo se elige arriba)</p>
    <table class="dash-tab" style="width:auto"><tbody><tr><td>Ejercicio:</td><td class="c"><b>${ej}</b></td></tr><tr><td>Periodo:</td><td class="c"><b>${esc(txt)}</b></td></tr><tr><td>Desde:</td><td class="c">${fe(ini)}</td></tr><tr><td>Hasta:</td><td class="c">${fe(corte)}</td></tr></tbody></table>
    <h3>CUENTAS CON IMPUESTOS</h3>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Hoja</th><th>Cuenta</th><th>Nombre</th><th>Saldo periodo</th><th>Modelo / Impuesto</th><th>Impuesto AEAT</th><th>Diferencia</th></tr></thead><tbody>
    ${filas.map((f) => `<tr><td>${esc(f.hoja)}</td><td class="c">${esc(f.cuentas)}</td><td>${esc(f.nombre)}</td><td class="n">${fmt(f.saldo)}</td><td class="c muted">${esc(f.modelo)}</td><td class="n">${g(f.imp)}</td>${difC(f.dif)}</tr>`).join('')}
    <tr class="cens-tot"><td colspan="3"><b>TOTAL</b></td><td class="n"><b>${fmt(tot(filas, 'saldo'))}</b></td><td></td><td class="n"><b>${fmt(tot(filas, 'imp'))}</b></td>${difC(tot(filas, 'dif'))}</tr></tbody></table></div>
    ${sin.length ? `<h3>CUENTAS SIN IMPUESTOS</h3><div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Hoja</th><th>Cuenta</th><th>Nombre</th><th>Saldo periodo</th></tr></thead><tbody>
    ${sin.map((f) => `<tr><td>${esc(f.hoja)}</td><td class="c">${esc(f.cuentas)}</td><td>${esc(f.nombre)}</td><td class="n">${fmt(f.saldo)}</td></tr>`).join('')}
    <tr class="cens-tot"><td colspan="3"><b>TOTAL</b></td><td class="n"><b>${fmt(tot(sin, 'saldo'))}</b></td></tr></tbody></table></div>` : ''}
    <p class="muted">Impuesto AEAT: lo presentado del modelo${pyme ? ' (trimestral, último trimestre cerrado)' : ''}, con el signo de la cuenta (acreedoras en negativo, deudoras en positivo). Diferencia = saldo − impuesto. Solo lee: no cambia ningún dato.</p></div>`;
}
const pilC = { ok: '<span class="d-ok">✓</span>', ko: '<span class="d-ko">✖</span>', aviso: '<span class="muted">●</span>', nd: '<span class="muted">○</span>' };
function filasCalcPres(modelo, ej) {
  const out = [], f = (v) => (v === null || v === undefined ? '—' : fmt(v));
  for (const [emp, e] of Object.entries(estado.empresas)) {
    const pres = (e.presentadas || []).filter((p) => String(p.modelo) === modelo && ejPer(p).ej === String(ej)), pPer = (per) => pres.filter((p) => String(ejPer(p).per).toUpperCase() === per);
    let calc = [];
    if (modelo === '592' && e.m592 && ((e.m592.fab || []).length || (e.m592.aic || []).length)) {
      const d = datos592(e), pers = new Set(pres.map((p) => String(ejPer(p).per).toUpperCase()));
      [...d.fab, ...d.aic].forEach((r) => { const fd = fechaIt(r.fecha); if (fd && fd.getUTCFullYear() === +ej) pers.add(String(fd.getUTCMonth() + 1).padStart(2, '0')); });
      calc = [...pers].sort().map((per) => [per, calc592(d, ej, per).res]);
    } else if (modelo === '583' && e.m583 && e.m583[ej]) {
      const R = calc583(e, +ej, (cta) => movsDe(emp, cta)); if (R.inst.some((x) => x.tiene)) calc = R.pers.map((p) => [p, R.tot(p)]);
    }
    const pers = new Set([...calc.map((c) => c[0]), ...pres.map((p) => String(ejPer(p).per).toUpperCase())]);
    [...pers].sort().forEach((per) => {
      const c = calc.find((x) => x[0] === per), ps = pPer(per), pi = ps.length ? ps.reduce((s, p) => s + (+p.importe || 0), 0) : null, dif = c && pi !== null ? r2n(c[1] - pi) : null;
      const est = !ps.length ? ['aviso', 'Pendiente de presentar'] : !c ? ['aviso', 'Presentado; faltan datos para calcular'] : Math.abs(dif) <= 1 ? ['ok', 'Cuadra'] : ['ko', 'Diferencia'];
      out.push({ emp, per, calc: c ? c[1] : null, pres: pi, dif, est });
    });
  }
  return { out, f };
}
// 202: casilla a ingresar (la misma cuenta que f202) con el balance del periodo y lo escrito en el modelo; null si no hay balance
function calc202Ing(e, ej, per) {
  const cu = (((e.sys || {})[ej] || {})[per] || {}).cuentas, is = ((e.is || {})[ej]) || {}; if (!cu) return null;
  const P = (is.p202 || {})[per] || {}, V = (n, def) => { const t = P['c' + n]; const o = t === undefined || t === '' ? null : pnum(t); return o === null ? def : o; }, r = (x) => Math.round((Number(x) || 0) * 100 + (x < 0 ? -1e-9 : 1e-9)) / 100 + 0;
  const rc = resultadoContable(cu), tipo = (pnum(is.tipo) ?? 25) / 100, cifra = rc.cifra, grande = e.grande === 'Sí' || cifra >= 10e6, pct = porcentaje403(tipo, grande);
  const metodo = e.grande === 'Sí' ? 'base' : e.grande === 'No' ? 'cuota' : /40\.2/.test(e.pagoFrac || '') ? 'cuota' : grande ? 'base' : 'cuota';
  if (metodo === 'cuota') return { modal: '40.2', v: r(Math.max(0, V('01', 0) * 0.18 - V('02', 0))) };
  const pres = (e.presentadas || []).filter((p) => p.modelo === '202' && String(p.periodo).includes(String(ej))), ord = { '1P': 1, '2P': 2, '3P': 3 }, antes = r(pres.filter((p) => (ord[String(p.periodo).slice(0, 2)] || 9) < (ord[per] || 4)).reduce((a, p) => a + (p.importe || 0), 0));
  const c04 = V('04', rc.resultado), c05 = V('05', rc.impuesto > 0 ? rc.impuesto : 0), c06 = V('06', rc.impuesto < 0 ? -rc.impuesto : 0), c37 = V('37', 0), c07 = V('07', 0), c08 = V('08', 0);
  const c13 = r(c04 + r(c05 + c37 + c07) - r(c06 + c08)), c44 = V('44', 0), lim = limiteBin(c13, cifra), c14 = V('14', Math.min(binPendientes(cu, tipo), lim)), c45 = V('45', 0), c46 = V('46', 0);
  const c16 = r(Math.max(0, c13 - c44 - c14 + c45 - c46)), c17 = V('17', pct), c18 = r(c16 * c17 / 100 + V('47', 0) - V('40', 0) + V('48', 0) - V('49', 0)), c27 = V('27', 0), c30 = V('30', antes), c28 = V('28', Math.max(0, r(saldo(cu, ['473']) - antes)));
  const c32 = r(c18 - c27 - c28 - c30 - V('31', 0)), c33 = V('33', grande ? Math.max(0, r(0.23 * Math.max(0, c04) - c27 - c28 - c30)) : 0);
  return { modal: '40.3', v: r(Math.max(c32, c33, 0)) };
}
function vConc202(ej) {
  const out = [], f = (v) => (v === null || v === undefined ? '—' : fmt(v));
  for (const [emp, e] of Object.entries(estado.empresas)) for (const per of ['1P', '2P', '3P']) {
    const ps = (e.presentadas || []).filter((p) => p.modelo === '202' && String(p.periodo).includes(String(ej)) && String(p.periodo).slice(0, 2).toUpperCase() === per), pres = ps.length ? r2n(ps.reduce((s, p) => s + (+p.importe || 0), 0)) : null;
    let R = null; try { R = calc202Ing(e, ej, per); } catch { /* sin datos */ }
    if (!R && pres === null) continue;
    const calc = R ? R.v : null, dif = calc !== null && pres !== null ? r2n(calc - pres) : null;
    const est = pres === null ? ['aviso', 'Pendiente de presentar'] : calc === null ? ['aviso', 'Presentado; falta el balance del periodo para calcular'] : Math.abs(dif) <= 1 ? ['ok', 'Cuadra'] : ['ko', 'Diferencia'];
    out.push({ emp, per, modal: R ? R.modal : '', calc, pres, dif, est });
  }
  const k = (x) => out.filter((r) => r.est[0] === x).length;
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación modelo 202 · pagos fraccionados del Impuesto sobre Sociedades · ${ej}</h3>
    <p class="muted">${pilC.ok} ${k('ok')} cuadran · ${pilC.ko} ${k('ko')} con diferencia · ${pilC.aviso} ${k('aviso')} pendientes o sin datos para calcular</p>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Empresa</th><th>Periodo</th><th>Modalidad</th><th>Calculado</th><th>Presentado</th><th>Diferencia</th><th></th><th>Estado</th></tr></thead><tbody>
    ${out.map((r) => `<tr><td>${esc(r.emp)}</td><td class="c">${r.per} ${ej}</td><td class="c">${r.modal ? 'Art. ' + r.modal : ''}</td><td class="n">${f(r.calc)}</td><td class="n">${f(r.pres)}</td><td class="n">${f(r.dif)}</td><td class="c">${pilC[r.est[0]]}</td><td>${esc(r.est[1])}</td></tr>`).join('') || `<tr><td colspan="8" class="c muted">Ninguna empresa con 202 en ${ej}.</td></tr>`}</tbody></table></div>
    <p class="muted">Calculado = el mismo cálculo de «Autoliquidaciones › Modelo 202» con el balance de cada periodo y lo escrito en el modelo. Presentado = el 202 cargado en Presentaciones. Cuadra si la diferencia es de 1 € o menos. Solo lee: no cambia ningún dato.</p></div>`;
}
// Impreso del 202 tal cual el de la AEAT (el mismo de Autoliquidaciones) para la empresa y el pago fraccionado elegidos
function vConc202Impreso() {
  const D = datosIS(); if (!D) return '';
  const { e, ej, sys, is } = D, per = is.per202 || '1P', bal = sys[per];
  const cab = `<div class="noprint"><h3>Impreso del modelo 202 · ${esc(S.empresa)} · ${ej}</h3>${pestañas('c202', PER_IS.filter(([k]) => k !== 'FIN').map(([k, t]) => [k, t]), per, 'data-c202p')}</div>`;
  if (!bal) return `${cab}<div class="card cens-aeat"><p class="muted">Falta el balance de sumas y saldos de ${esc(per)} ${ej} de ${esc(S.empresa)}: cárgalo en Autoliquidaciones › Modelo 202 para ver el impreso.</p></div>`;
  return cab + f202(e, ej, per, bal.cuentas, is);
}
function vConc200(ej) {
  const y = ej - 1, out = [], f = (v) => (v === null || v === undefined ? '—' : fmt(v));
  for (const [emp, e] of Object.entries(estado.empresas)) {
    const bal = ((e.sys || {})[y] || {}).FIN, is0 = ((e.is || {})[y]) || {}, pr = is0.p200 || null;
    const pp = (e.presentadas || []).filter((p) => p.modelo === '200' && ejPer(p).ej === String(ej)), pRes = pr ? (pr.cas['1586'] ?? pr.cas['621'] ?? null) : (pp.length ? pp.reduce((s, p) => s + (+p.importe || 0), 0) : null), pCi = pr ? (pr.cas['562'] ?? null) : null;
    let D = null; if (bal) { try { D = calcular200Cg(bal.cuentas, is0, pr, { ej: y, pagos: (e.presentadas || []).filter((p) => p.modelo === '202' && String(p.periodo).includes(String(y))).map((p) => p.importe || 0) }).D; } catch { /* sin datos */ } }
    if (!D && pRes === null && pCi === null) continue;
    const cCi = D ? D[41] : null, cRes = D ? D[52] : null, dCi = cCi !== null && pCi !== null ? r2n(cCi - pCi) : null, dRes = cRes !== null && pRes !== null ? r2n(cRes - pRes) : null, hay = pRes !== null || pCi !== null;
    const est = !D ? ['aviso', `Presentado; falta el balance de sumas y saldos de ${y}`] : !hay ? ['aviso', 'Pendiente de presentar'] : (dCi === null || Math.abs(dCi) <= 1) && (dRes === null || Math.abs(dRes) <= 1) ? ['ok', 'Cuadra'] : ['ko', 'Diferencia'];
    out.push({ emp, cCi, pCi, dCi, cRes, pRes, dRes, est });
  }
  const k = (x) => out.filter((r) => r.est[0] === x).length;
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación modelo 200 · Impuesto sobre Sociedades del ejercicio ${y}</h3>
    <p class="muted">${pilC.ok} ${k('ok')} cuadran · ${pilC.ko} ${k('ko')} con diferencia · ${pilC.aviso} ${k('aviso')} pendientes o sin datos para calcular</p>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th rowspan="2">Empresa</th><th colspan="3">Cuota íntegra (00562)</th><th colspan="3">Resultado de la liquidación (00621)</th><th rowspan="2"></th><th rowspan="2">Estado</th></tr><tr><th>Calculada</th><th>Presentada</th><th>Dif.</th><th>Calculado</th><th>Presentado</th><th>Dif.</th></tr></thead><tbody>
    ${out.map((r) => `<tr><td>${esc(r.emp)}</td><td class="n">${f(r.cCi)}</td><td class="n">${f(r.pCi)}</td><td class="n">${f(r.dCi)}</td><td class="n">${f(r.cRes)}</td><td class="n">${f(r.pRes)}</td><td class="n">${f(r.dRes)}</td><td class="c">${pilC[r.est[0]]}</td><td>${esc(r.est[1])}</td></tr>`).join('') || '<tr><td colspan="9" class="c muted">Ninguna empresa con balance de cierre ni 200 presentado.</td></tr>'}</tbody></table></div>
    <p class="muted">Calculado = el mismo cálculo de «Autoliquidaciones › Modelo 200» con el balance de cierre del ejercicio del impuesto. Presentado = las casillas del PDF del 200 cargado allí (o el importe de Presentaciones). El 200 de ${y} se presenta en ${ej}. Cuadra si las diferencias son de 1 € o menos. Solo lee: no cambia ningún dato.</p></div>`;
}
function vConcModelo(modelo, ej) {
  if (['111', '115', '123'].includes(modelo)) return vConcRet(modelo, ej);
  if (modelo === '303') return vConc303(ej);
  if (modelo === 'siiE' || modelo === 'siiR') return vConcSii(modelo.slice(3), ej);
  if (modelo === '202') return vConc202(ej) + vConc202Impreso();
  if (modelo === '200') return vConc200(ej);
  const { out, f } = filasCalcPres(modelo, ej), k = (x) => out.filter((r) => r.est[0] === x).length;
  const nom = modelo === '592' ? 'impuesto especial sobre los envases de plástico no reutilizables' : 'impuesto sobre el valor de la producción de energía eléctrica';
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación modelo ${modelo} · ${nom} · ${ej}</h3>
    <p class="muted">${pilC.ok} ${k('ok')} cuadran · ${pilC.ko} ${k('ko')} con diferencia · ${pilC.aviso} ${k('aviso')} pendientes o sin datos para calcular</p>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Empresa</th><th>Periodo</th><th>${modelo === '592' ? 'A ingresar' : 'Cuota diferencial'} calculado</th><th>${modelo === '592' ? 'A ingresar' : 'Cuota diferencial'} presentado</th><th>Diferencia</th><th></th><th>Estado</th></tr></thead><tbody>
    ${out.map((r) => `<tr><td>${esc(r.emp)}</td><td class="c">${r.per} ${ej}</td><td class="n">${f(r.calc)}</td><td class="n">${f(r.pres)}</td><td class="n">${f(r.dif)}</td><td class="c">${pilC[r.est[0]]}</td><td>${esc(r.est[1])}</td></tr>`).join('') || `<tr><td colspan="7" class="c muted">Sin periodos del ${modelo} en ${ej}: cálculos de «Autoliquidaciones › Modelo ${modelo}» ni presentaciones cargadas.</td></tr>`}</tbody></table></div>
    <p class="muted">Calculado = el mismo cálculo de la pestaña «Modelo ${modelo}» de Autoliquidaciones. Presentado = el importe del ${modelo} cargado en Presentaciones. Cuadra si la diferencia es de 1 € o menos. Solo lee: no cambia ningún dato.</p></div>`;
}
// periodos de conciliación de una empresa: trimestres si lo presentado es trimestral (o la empresa es PYME); si no, meses
function perConc(e, modelo, ej) {
  const ps = (e.presentadas || []).filter((p) => p.modelo === modelo && ejPer(p).ej === String(ej)).map((p) => String(ejPer(p).per).toUpperCase());
  const T = ps.some((x) => /^[1-4]T$/.test(x)) ? true : ps.some((x) => /^\d\d$/.test(x)) ? false : e.tipo === 'PYME';
  return T ? [1, 2, 3, 4].map((q) => ({ per: q + 'T', txt: ['1T · enero-marzo', '2T · abril-junio', '3T · julio-septiembre', '4T · octubre-diciembre'][q - 1], ms: [3 * q - 2, 3 * q - 1, 3 * q], fin: 3 * q }))
    : MESES.map((m, i) => ({ per: String(i + 1).padStart(2, '0'), txt: m.charAt(0).toUpperCase() + m.slice(1), ms: [i + 1], fin: i + 1 }));
}
const celdaDif = (d) => `<td class="n" style="font-weight:700;${Math.abs(d) <= 0.2 ? 'color:#0a6' : 'color:#a4161a;background:#fde7e7'}">${fmt(d)}</td>`;
// 111 / 115 / 123: lo presentado (casillas del PDF) frente a la contabilidad (libros de IVA y nóminas), periodo a periodo
function vConcRet(modelo, ej) {
  const emp = S.empresa, e = estado.empresas[emp];
  if (!emp || !e) return '<div class="warn">Elige o crea una empresa.</div>';
  const idx = crearIndice(e.presentadas || []), existentes = new Set(mesesDeSel(emp, String(ej)).filter((m) => /^\d{4}-\d{2}$/.test(m))), P = perConc(e, modelo, ej);
  const g = (c, ...k) => { if (!c) return 0; return k.reduce((s, x) => s + (typeof c[x] === 'number' ? c[x] : 0), 0); };
  const grupos = modelo === '111' ? [['Rendimientos del trabajo · base', '02', '05', 'nb'], ['Rendimientos del trabajo · retención', '03', '06', 'nr'], ['Actividades profesionales · base', '08', null, 'pb'], ['Actividades profesionales · retención', '09', null, 'pr']]
    : modelo === '115' ? [['Alquileres · base', '02', null, 'b'], ['Alquileres · retención', '03', null, 'r']] : [['Capital mobiliario · base', '06', null, 'b'], ['Capital mobiliario · retención', '09', null, 'r']];
  const filas = P.map((p) => {
    const c = casillasMes(idx, modelo, ej, p.fin), ms = p.ms.map((m) => `${ej}-${String(m).padStart(2, '0')}`).filter((m) => existentes.has(m)), k = {};
    let L = []; try { if (ms.length) L = procesar(lineasDe(emp, ms)).lineas; } catch { /* sin libros */ }
    const nom = p.ms.map((m) => (estado.nominas || {})[`${emp}|${ej}-${String(m).padStart(2, '0')}`]).filter(Boolean);
    if (modelo === '111') { const pr = calcular111(L); k.nb = r2n(nom.reduce((s, r) => s + (tot(r, 'dev') || 0), 0)); k.nr = r2n(nom.reduce((s, r) => s + (tot(r, 'irpf') || 0), 0)); k.pb = pr.base; k.pr = pr.ret; }
    else { const r = modelo === '115' ? calcular115(L) : calcular123(L); k.b = r.base; k.r = r.ret; }
    return { p, c, k, hay: !!c || ms.length > 0 || nom.length > 0 };
  });
  const T = grupos.map(([, a, b, key]) => ({ pres: r2n(filas.reduce((s, f) => s + g(f.c, a, ...(b ? [b] : [])), 0)), cont: r2n(filas.reduce((s, f) => s + (f.k[key] || 0), 0)) }));
  const okT = T.every((t) => Math.abs(t.pres - t.cont) <= 0.2), hayAlgo = filas.some((f) => f.hay);
  const cab1 = grupos.map(([t]) => `<th colspan="3">${t}</th>`).join(''), cab2 = grupos.map(() => '<th>Modelo ' + modelo + '</th><th>Contabilidad</th><th>Diferencia</th>').join('');
  const cuerpo = filas.map((f) => `<tr><td>${f.p.txt}</td>${grupos.map(([, a, b, key]) => { const pv = r2n(g(f.c, a, ...(b ? [b] : []))), kv = r2n(f.k[key] || 0); return `<td class="n">${f.c || f.hay ? fmt(pv) : '—'}</td><td class="n">${f.hay ? fmt(kv) : '—'}</td>${celdaDif(r2n(pv - kv))}`; }).join('')}</tr>`).join('');
  const tt = `<tr class="tot200"><td>Total ${ej}</td>${T.map((t) => `<td class="n">${fmt(t.pres)}</td><td class="n">${fmt(t.cont)}</td>${celdaDif(r2n(t.pres - t.cont))}`).join('')}</tr>`;
  const nota = { 111: 'Nóminas del módulo Nóminas (total devengado y retención IRPF de cada mes) y retenciones profesionales del libro de soportado (códigos I.PR.*).', 115: 'Retenciones de alquileres del libro de soportado (código I.ALQ).', 123: 'Dividendos e intereses del libro de soportado (códigos I.DV y I.INT).' }[modelo];
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación modelo ${modelo} · bases y retenciones frente a la contabilidad · ${ej} · ${esc(emp)}${hayAlgo ? ` <span class="${okT ? 'd-ok' : 'd-ko'}">${okT ? '✓ Cuadra' : '✕ Descuadre'}</span>` : ''}</h3>
    <p class="muted">Compara lo declarado en el modelo ${modelo} (presentaciones cargadas) con la contabilidad. ${nota} Cuadra por el total del ejercicio con un margen de ±0,20 €. Solo lee: no cambia ningún dato.</p>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th rowspan="2">Periodo</th>${cab1}</tr><tr>${cab2}</tr></thead><tbody>${cuerpo}${tt}</tbody></table></div></div>`;
}
// 303: lo declarado en el SII (emitidas y recibidas) frente a los libros de IVA, periodo a periodo
const CS = crearConcSii({ fmt, esc });
function vConcSii(s, ej) {
  const emp = S.empresa, e = estado.empresas[emp];
  if (!emp || !e) return '<div class="warn">Elige o crea una empresa.</div>';
  const per = /^\d{4}-\d{2}$/.test(S.sel) ? S.sel.slice(5) : /^\d{4}-T(\d)$/.test(S.sel) ? S.sel.slice(6) + 'T' : '';
  const ms = mesesDeSel(emp, String(ej)).filter((m) => /^\d{4}-\d{2}$/.test(m)), sii = siiDe(emp, s).flatMap(([, x]) => x.registros);
  const nom = s === 'E' ? 'emitidas' : 'recibidas', av = [];
  let libro = []; try { if (ms.length) libro = procesar(lineasDe(emp, ms)).lineas.filter((l) => (l.libro || (/^R\.|^R$/.test(l.cod || '') ? 'R' : 'S')) === (s === 'E' ? 'R' : 'S')); } catch { /* sin libros */ }
  if (!libro.length) av.push('Falta el libro de IVA ' + (s === 'E' ? 'repercutido' : 'soportado') + ' (contabilidad): impórtalo en Libros de IVA.');
  if (!sii.length) av.push('Falta la descarga del SII de facturas ' + nom + ': cárgala en Libros agregados SII.');
  if (av.length) return '<div class="warn">' + av.map((a) => '⚠ ' + esc(a)).join('<br>') + '</div>';
  return CS(s, conciliarSii(s, libro, sii, +ej, per), emp, ej, per, { cod: S.siiCod && S.siiCod[s], todo: S.siiTodo });
}
function vConc303(ej) {
  const emp = S.empresa, e = estado.empresas[emp];
  if (!emp || !e) return '<div class="warn">Elige o crea una empresa.</div>';
  const idx = crearIndice(e.presentadas || []), existentes = new Set(mesesDeSel(emp, String(ej)).filter((m) => /^\d{4}-\d{2}$/.test(m))), P = perConc(e, '303', ej);
  const SE = siiDe(emp, 'E').flatMap(([, x]) => x.registros), SR = siiDe(emp, 'R').flatMap(([, x]) => x.registros);
  const filas = P.map((p) => {
    const ms = p.ms.map((m) => `${ej}-${String(m).padStart(2, '0')}`).filter((m) => existentes.has(m)); let lib = null, sii = null;
    try { if (ms.length) lib = calcular303(procesar(lineasDe(emp, ms)).lineas).c; } catch { /* sin libros */ }
    try { if (SE.length || SR.length) { const c0 = calcularPre303(SE, SR, String(ej), p.per); sii = { dev: c0.totDev, ded: c0.totDed }; } } catch { /* sin SII */ }
    const c = casillasMes(idx, '303', ej, p.fin);
    return { p, lib, sii, pres: c ? { dev: c['27'], ded: c['45'] } : null };
  });
  const v = (x) => (typeof x === 'number' ? x : null), f = (x) => (x === null ? '—' : fmt(x));
  const bloque = (tit, key, ck) => {
    const rows = filas.map((r) => { const a = r.pres ? v(r.pres[key]) : null, b = r.sii ? v(r.sii[key]) : null, l = r.lib ? v(r.lib[ck]) : null, d = b !== null && l !== null ? r2n(b - l) : null;
      return `<tr><td>${r.p.txt}</td><td class="n">${f(a)}</td><td class="n">${f(b)}</td><td class="n">${f(l)}</td>${d === null ? '<td class="n">—</td>' : celdaDif(d)}</tr>`; }).join('');
    const sum = (fn) => { const xs = filas.map(fn).filter((x) => x !== null); return xs.length ? r2n(xs.reduce((s, x) => s + x, 0)) : null; };
    const tA = sum((r) => (r.pres ? v(r.pres[key]) : null)), tB = sum((r) => (r.sii ? v(r.sii[key]) : null)), tL = sum((r) => (r.lib ? v(r.lib[ck]) : null)), tD = tB !== null && tL !== null ? r2n(tB - tL) : null;
    return `<h4 style="margin:12px 0 4px">${tit}${tD === null ? '' : ` <span class="${Math.abs(tD) <= 0.2 ? 'd-ok' : 'd-ko'}">${Math.abs(tD) <= 0.2 ? '✓ Cuadra' : '✕ Descuadre'}</span>`}</h4><div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Periodo</th><th>Modelo 303 presentado</th><th>SII</th><th>Libros de IVA</th><th>Dif. SII − libros</th></tr></thead><tbody>${rows}<tr class="tot200"><td>Total ${ej}</td><td class="n">${f(tA)}</td><td class="n">${f(tB)}</td><td class="n">${f(tL)}</td>${tD === null ? '<td class="n">—</td>' : celdaDif(tD)}</tr></tbody></table></div>`;
  };
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Conciliación modelo 303 · SII frente a contabilidad · ${ej} · ${esc(emp)}</h3>
    <p class="muted">Cuota del IVA devengado (casilla 27) y deducible (casilla 45): lo presentado en el 303, lo que dicen los libros del SII cargados y lo que dicen los libros de IVA. Cuadra con un margen de ±0,20 € por el total del ejercicio. Solo lee: no cambia ningún dato.</p>
    ${bloque('IVA repercutido · facturas emitidas', 'dev', '27')}${bloque('IVA soportado · facturas recibidas', 'ded', '45')}</div>`;
}
function vConcFiscales() {
  const tab = S.cfisTab || '111', ej = +ejSel(), emp = S.empresa, e = estado.empresas[emp];
  const cab = `<h2>Conciliaciones · Fiscales</h2>${pestañas('cfis', CF_TABS, tab, 'data-cft')}`;
  if (tab === '349') return cab + (e ? vIntrastat(emp, e, ej, true) : '<div class="warn">Elige o crea una empresa.</div>');
  return cab + vConcModelo(tab, ej);
}
// cruce de facturas entre empresas del grupo: emitidas de una (R.*) contra recibidas de la otra (S.*), por NIF y nº de factura
function vCruceGrupo(ej) {
  const nifN = (x) => String(x ?? '').replace(/[^A-Za-z0-9]/g, '').toUpperCase().replace(/^ES/, ''), docN = (x) => String(x ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^0+/, '');
  const emps = Object.entries(estado.empresas).map(([n, e]) => ({ n, nif: nifN(e.cif || e.nif) })).filter((x) => x.nif);
  const lib = {};
  emps.forEach((x) => { const ms = mesesDeSel(x.n, String(ej)).filter((m) => /^\d{4}-\d{2}$/.test(m)); lib[x.n] = ms.length ? procesar(lineasDe(x.n, ms)).lineas : []; });
  const pares = [], inc = [];
  emps.forEach((a) => emps.forEach((b) => {
    if (a === b) return;
    const E = lib[a.n].filter((l) => /^R\./.test(l.cod || '') && nifN(l.nif) === b.nif), R = lib[b.n].filter((l) => /^S\./.test(l.cod || '') && nifN(l.nif) === a.nif);
    if (!E.length && !R.length) return;
    const usadas = new Set(), filas = [];
    E.forEach((le) => { const k = docN(le.doc), j = R.findIndex((lr, i) => !usadas.has(i) && docN(lr.doc) === k); if (j < 0) { filas.push({ e: le, r: null, est: ['ko', 'Solo en emitidas'] }); return; } usadas.add(j); const lr = R[j], dB = r2n((+le.base || 0) - (+lr.base || 0)), dC = r2n((+le.cuota || 0) - (+lr.cuota || 0)); filas.push({ e: le, r: lr, dB, dC, est: Math.abs(dB) <= 1 && Math.abs(dC) <= 1 ? ['ok', 'Cuadra'] : ['ko', 'Distinto importe'] }); });
    R.forEach((lr, i) => { if (!usadas.has(i)) filas.push({ e: null, r: lr, est: ['ko', 'Solo en recibidas'] }); });
    const sum = (xs, k) => r2n(xs.reduce((s, l) => s + (+l[k] || 0), 0));
    pares.push({ a: a.n, b: b.n, n: filas.length, ok: filas.filter((f) => f.est[0] === 'ok').length, ko: filas.filter((f) => f.est[0] === 'ko').length, bE: sum(E, 'base'), bR: sum(R, 'base') });
    filas.filter((f) => f.est[0] !== 'ok').forEach((f) => inc.push({ a: a.n, b: b.n, ...f }));
  }));
  const mia = S.empresa, ver = inc.filter((x) => !mia || x.a === mia || x.b === mia), vp = pares.filter((x) => !mia || x.a === mia || x.b === mia), g = (v) => (v === null || v === undefined ? '—' : fmt(v));
  return `<div class="card cens-aeat"><h3 style="margin-top:0">Cruce de facturas del grupo · ${ej}${mia ? ' · ' + esc(mia) : ''}</h3>
    <p class="muted">Por cada pareja de empresas del grupo compara lo que una emite con lo que la otra tiene en recibidas, por NIF y nº de factura (sin ceros ni símbolos). Marca las facturas que están solo en un lado y las de distinto importe (base o cuota). Con una empresa elegida arriba, solo se ven sus parejas. Solo lee: no cambia ningún dato.</p>
    <h4 style="margin:8px 0 4px">Por pareja de empresas</h4>
    <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Emisora</th><th>Receptora</th><th>Facturas</th><th>Cuadran</th><th>A revisar</th><th>Base emitida</th><th>Base recibida</th><th>Diferencia</th></tr></thead><tbody>${vp.map((p) => `<tr><td>${esc(p.a)}</td><td>${esc(p.b)}</td><td class="n">${p.n}</td><td class="n">${p.ok}</td><td class="n">${p.ko}</td><td class="n">${fmt(p.bE)}</td><td class="n">${fmt(p.bR)}</td><td class="n">${fmt(r2n(p.bE - p.bR))}</td></tr>`).join('') || `<tr><td colspan="8" class="c muted">No hay facturas entre empresas del grupo en ${ej}.</td></tr>`}</tbody></table></div>
    <h4 style="margin:12px 0 4px">Facturas con diferencia o sin pareja</h4>
    <div class="cens-wrap" style="max-height:480px;overflow:auto"><table class="dash-tab"><thead><tr><th>Emisora</th><th>Receptora</th><th>Factura emitida</th><th>Factura recibida</th><th>Fecha emitida</th><th>Fecha recibida</th><th>Base emitida</th><th>Base recibida</th><th>Dif. base</th><th>Dif. cuota</th><th>Estado</th></tr></thead><tbody>${ver.map((f) => `<tr><td>${esc(f.a)}</td><td>${esc(f.b)}</td><td>${esc(f.e ? f.e.doc : '—')}</td><td>${esc(f.r ? f.r.doc : '—')}</td><td class="c">${esc(f.e ? String(f.e.fecha ?? '') : '—')}</td><td class="c">${esc(f.r ? String(f.r.fecha ?? '') : '—')}</td><td class="n">${g(f.e ? +f.e.base : null)}</td><td class="n">${g(f.r ? +f.r.base : null)}</td><td class="n">${g(f.dB)}</td><td class="n">${g(f.dC)}</td><td class="d-ko">${esc(f.est[1])}</td></tr>`).join('') || '<tr><td colspan="11" class="c muted">Sin diferencias.</td></tr>'}</tbody></table></div></div>`;
}
function vConcContables() {
  const tab = ['cruce', 'civa'].includes(S.cconTab) ? S.cconTab : 'cuimp', cab = `<h2>Conciliaciones · Contables</h2>${pestañas('ccon', CC_TABS, tab, 'data-cct')}`;
  if (tab === 'cruce') return cab + vCruceGrupo(+ejSel());
  if (tab === 'civa') return cab + vConcIva();
  return cab + vCuentasImp(+ejSel());
}
function vConcLaborales() {
  const cab = `<h2>Conciliaciones · Laborales</h2>${pestañas('clab', CL_TABS, 'ss', 'data-clt')}`;
  return cab + vConciliacionSS();
}
// Modelo 180: inmueble de cada factura de alquiler según el arrendador y el nº de factura (como en ContaGestión)
const INMUEBLES_180 = { T: { nom: 'Torre Cautiva - Sede', ref: '7723401VG4172D0001IR' }, A: { nom: 'Nueva Nave Sevilla', ref: '4817003TG3341N0001JF' }, L: { nom: 'Local Nueva Sede', ref: '7723401VG4172D0120QB' }, PROF: { nom: 'Nave Profitegra', ref: '3540127VG3034S0000PP' }, SEV: { nom: 'Nave Sevilla', ref: '4610014TG3341S0001QX' } };
function inmueble180(l) {
  const nom = String(l.nombre ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), fac = String(l.doc ?? '').trim().toUpperCase();
  if (/herogra/.test(nom) && fac.startsWith('A/')) return INMUEBLES_180.SEV;
  if (/alientagr/.test(nom)) return INMUEBLES_180[fac.charAt(0)] ?? null;
  if (/inverprode/.test(nom)) return INMUEBLES_180.PROF;
  return null;
}
function vInformativas() {
  const emp = S.empresa, e = estado.empresas[emp], mod = S.infMod || '180';
  const sub = '<h2>Informativas' + (emp ? ' · ' + esc(emp) : '') + '</h2>' + pestañas('inf', [['180', '180'], ['190', '190'], ['193', '193'], ['INTRASTAT', 'Intrastat']], mod, 'data-itab');
  if (!emp || !e) return sub + '<div class="warn">Elige o crea una empresa.</div>';
  if (mod === 'INTRASTAT') return sub + vIntrastat(emp, e, +ejSel());
  const ej = ejSel(), existentes = new Set(mesesDeSel(emp, String(ej)).filter((m) => /^\d{4}-\d{2}$/.test(m)));
  const ms = Array.from({ length: 12 }, (_, i) => `${ej}-${String(i + 1).padStart(2, '0')}`), g = (v) => (v === null || v === undefined || Math.abs(v) < 0.005 ? '<span class="cero">-</span>' : fmt(v));
  const lin = ms.map((m) => (existentes.has(m) ? procesar(lineasDe(emp, [m])).lineas : null));
  const CODS = { 190: [['I.PR.GN', 'G'], ['I.PR.PRA', 'G'], ['I.PR.SR', 'H']], 180: [['I.ALQ', '']], 193: [['I.INT', 'Intereses'], ['I.DV', 'Dividendos'], ['I.DV.E', 'Dividendos exentos']] }[mod];
  const filas = new Map(); // clave perceptor|código → { nif, nombre, clave, m:[{base,ret}] }
  lin.forEach((L, i) => (L || []).forEach((l) => {
    const c = CODS.find(([cod]) => cod === l.cod); if (!c) return;
    const im = mod === '180' ? inmueble180(l) : null, k = `${l.nif}|${l.cod}|${im ? im.ref : ''}`, f = filas.get(k) || { nif: l.nif, nombre: l.nombre + (mod === '180' ? (im ? ` · ${im.nom} · Ref. catastral ${im.ref}` : ' · inmueble sin identificar') : ''), clave: c[1], cod: l.cod, m: Array.from({ length: 12 }, () => ({ base: 0, ret: 0 })) };
    f.m[i].base = r2n(f.m[i].base + (l.base || 0)); f.m[i].ret = r2n(f.m[i].ret + Math.abs(l.cuota || 0)); filas.set(k, f);
  }));
  const orden = [...filas.values()].sort((a, b) => CODS.findIndex(([x]) => x === a.cod) - CODS.findIndex(([x]) => x === b.cod) || String(a.nombre).localeCompare(String(b.nombre)));
  let nom = null;
  if (mod === '190') nom = ms.map((m) => { const r = (estado.nominas || {})[`${emp}|${m}`]; return r ? { base: tot(r, 'dev') || 0, ret: tot(r, 'irpf') || 0 } : { base: 0, ret: 0 }; });
  const sumM = (arr) => arr.map((_, i) => ({ base: r2n(arr[i].reduce((s, x) => s + x.base, 0)), ret: r2n(arr[i].reduce((s, x) => s + x.ret, 0)) }));
  const totM = Array.from({ length: 12 }, (_, i) => ({ base: r2n(orden.reduce((s, f) => s + f.m[i].base, 0) + (nom ? nom[i].base : 0)), ret: r2n(orden.reduce((s, f) => s + f.m[i].ret, 0) + (nom ? nom[i].ret : 0)) }));
  const anio = (m) => ({ base: r2n(m.reduce((s, x) => s + x.base, 0)), ret: r2n(m.reduce((s, x) => s + x.ret, 0)) });
  const celdas = (m, ex) => m.map((x, i) => (ex && !existentes.has(ms[i]) ? '<td class="n gi">' + g(null) + '</td><td class="n">' + g(null) + '</td>' : `<td class="n gi">${g(x.base)}</td><td class="n">${g(x.ret)}</td>`)).join('') + `<td class="n gi ano">${g(anio(m).base)}</td><td class="n ano">${g(anio(m).ret)}</td>`;
  const fila = (nombre, nif, clave, m, cls) => `<tr class="${cls || ''}"><td>${esc(nombre)}</td><td>${esc(nif)}</td><td class="c">${esc(clave)}</td>${celdas(m, true)}</tr>`;
  const cuerpo = (nom ? `<tr class="sec"><td colspan="3">Rendimientos del trabajo · nóminas (pestaña Nóminas)</td>${'<td colspan="2"></td>'.repeat(13)}</tr>${fila('Total devengado e IRPF', '', 'A', nom)}` : '')
    + (orden.length || !nom ? `<tr class="sec"><td colspan="3">${mod === '190' ? 'Actividades profesionales' : mod === '180' ? 'Arrendamientos' : 'Capital mobiliario'}</td>${'<td colspan="2"></td>'.repeat(13)}</tr>` : '')
    + orden.map((f) => fila(f.nombre, f.nif, f.clave, f.m)).join('') + (!orden.length ? `<tr><td colspan="29" class="muted">Sin perceptores en el ejercicio ${ej}.</td></tr>` : '')
    + fila(`TOTAL MODELO ${mod}`, '', '', totM, 'tot200');
  const MES3 = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const cabM = [...MES3, `Año ${ej}`].map((t) => `<th colspan="2" class="gi">${t}</th>`).join(''), cabB = Array.from({ length: 13 }, () => '<th class="gi">Base</th><th>Retención</th>').join('');
  const perc = new Set(orden.map((f) => f.nif)).size, ta = anio(totM);
  return `${sub}<div class="card cens-aeat"><h3 style="margin-top:0">${esc(INF_MODS[mod][0])} · ejercicio ${ej}</h3>
    <p class="muted">Resumen del ejercicio mes a mes y por perceptor, con los mismos datos que el modelo ${INF_MODS[mod][1]} de cada periodo. ${mod === '190' ? 'Claves: A trabajo, G profesionales, H actividades agrícolas y ganaderas. Las nóminas salen del total devengado y el IRPF de cada mes.' : mod === '180' ? 'Cada arrendador se desglosa por inmueble (referencia catastral) según el nº de factura; en Alientagrico, la letra inicial T, A o L.' : 'Los dividendos exentos salen aparte; confirma con tu asesor si van en el 193.'}</p>
    <div class="cens-wrap"><table class="dash-tab inf"><thead><tr><th rowspan="2">Perceptor</th><th rowspan="2">NIF</th><th rowspan="2">Clave</th>${cabM}</tr><tr>${cabB}</tr></thead><tbody>${cuerpo}</tbody></table></div>
    <p class="muted">Base de retenciones del año: ${fmt(ta.base)} · Retenciones: ${fmt(ta.ret)} · Perceptores${nom ? ' (sin contar nóminas)' : ''}: ${perc}</p></div>`;
}
function vPresentaciones() {
  const tab = S.presTab || 'RES';
  return `<h2>Presentaciones${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2>${pestañas('pres', PRES_TABS, tab, 'data-ptab')}${tab === 'PEND' ? vPendiente() : tab === 'PRES' ? vPresentadas() : vResumenes()}`;
}
function vAutoliqPag(d) {
  if (['RES', 'PEND', 'PRES'].includes(S.modelo)) S.modelo = '111'; // esas pestañas están ahora en el bloque Presentaciones
  const tabs = pestañas('autoliq', [...MODELOS, ['202', 'Modelo 202'], ['347', 'Modelo 347'], ['390', 'Modelo 390'], ['200', 'Modelo 200'], ['583', 'Modelo 583'], ['592', 'Modelo 592'], ['A22', 'Modelo A22']].sort((a, b) => (Number(a[0]) || 9999) - (Number(b[0]) || 9999)), S.modelo, 'data-mod');
  if (S.modelo === '347') return `<h2>Autoliquidaciones</h2>${tabs}${v347()}`;
  if (S.modelo === '390') return `<h2>Autoliquidaciones</h2>${tabs}${v390()}`;
  if (S.modelo === '202' || S.modelo === '200') return `<h2>Autoliquidaciones</h2>${tabs}${vIS(S.modelo)}`;
  if (S.modelo === '583' || S.modelo === '592' || S.modelo === 'A22') {
    const e = estado.empresas[S.empresa]; if (!e) return `<h2>Autoliquidaciones</h2>${tabs}<div class="warn">Elige o crea una empresa.</div>`;
    const ej = ejSel(), per592 = /^\d{4}-\d{2}$/.test(S.sel) ? S.sel.slice(5) : /^\d{4}-T(\d)$/.test(S.sel) ? S.sel.slice(6) + 'T' : '';
    return `<h2>Autoliquidaciones</h2>${tabs}${S.modelo === '583' ? M5.m583(e, S.empresa, ej, (cta) => movsDe(S.empresa, cta)) : S.modelo === 'A22' ? M5.a22(e, ej) : M5.m592(e, ej, per592)}`;
  }
  const forma = ({ 303: F.f303, 349: F.f349, 111: F.f111, 115: F.f115, 123: F.f123 })[S.modelo](d);
  return `<h2>Autoliquidaciones</h2>${tabs}<div class="bar noprint"><span class="muted">Período ${esc(periodoES(S.sel))} · empresa ${esc(S.empresa)}</span><span class="sp"></span>${['111', '115', '123', '349'].includes(S.modelo) ? '<button class="btn" id="ficheroAeat" title="Fichero de texto para importar en el formulario de la Sede de la AEAT">⬇ Fichero AEAT (.txt)</button>' : ''}<button class="btn p" id="imprimir">Imprimir / PDF</button></div>${forma}`;
}
// Fichero de la Sede (importar en el formulario) con las mismas casillas que se ven en pantalla
function descargarFicheroAeat(modelo) {
  try {
    const e = estado.empresas[S.empresa], d = datos();
    if (!e || !d) throw new Error('Elige una empresa con datos cargados.');
    let m;
    const pr = (m = /^(\d{4})-(\d{2})$/.exec(S.sel)) ? { ej: m[1], per: m[2] } : (m = /^(\d{4})-T(\d)$/.exec(S.sel)) ? { ej: m[1], per: m[2] + 'T' } : null;
    if (!pr) throw new Error('Elige un mes o un trimestre en el selector de periodo.');
    const x = extra(), tx = (k) => (x.txt || {})[k] || '', ck = (k) => !!(x.chk || {})[k], mn = x.man || {}, r2 = (v) => Math.round(v * 100) / 100, K = {};
    let txt, imp = 0;
    if (modelo === '349') {
      const r = calcular349(d.lineas, estado.terceros);
      txt = fichero349({ nif: e.nif, nombre: e.nombre, ej: pr.ej, per: pr.per, tel: e.telefono, contacto: e.contacto, rep: tx('349_rep'), comp: ck('349_comp'), sust: ck('349_sust'), ant: tx('349_ant'), ops: r.ops.map((o) => ({ pais: o.pais, nif: o.corto, nombre: o.nombre, clave: o.clave, base: o.base })) });
      imp = r.importe;
    } else {
      const mv = (k) => +mn[k] || 0;
      if (modelo === '111') {
        const r = calcular111(d.lineas), tot = r2(mv('03') + r.ret + ['06', '12', '15', '18', '21', '24', '27'].reduce((a, k) => a + mv(k), 0));
        for (let n = 1; n <= 27; n++) K[String(n).padStart(2, '0')] = mv(String(n).padStart(2, '0'));
        Object.assign(K, { '07': r.n, '08': r.base, '09': r.ret, '28': tot, '29': mv('29'), '30': r2(tot - mv('29')) }); imp = K['30'];
      } else if (modelo === '115') {
        const r = calcular115(d.lineas); Object.assign(K, { '01': r.n, '02': r.base, '03': r.ret, '04': mv('4'), '05': r2(r.ret - mv('4')) }); imp = K['05'];
      } else {
        const r = calcular123(d.lineas), tot = r2(r.ret + mv('11'));
        Object.assign(K, { '01': r.n, '02': mv('02'), '03': r.n, '04': r.base, '05': mv('05'), '06': r.base, '07': r.ret, '08': mv('08'), '09': r.ret, '10': mv('10'), '11': mv('11'), '12': tot, '13': mv('13'), '14': r2(tot - mv('13')) }); imp = K['14'];
      }
      Object.keys(K).forEach((k) => { K[k] = r2(K[k]); });
      const iban = tx(modelo + '_iban').replace(/\s+/g, ''), neg = ck(modelo + '_neg') || Math.abs(imp) <= 0.005, comp = ck(modelo + '_comp');
      txt = ficheroAeat(modelo, { tipo: neg ? 'N' : iban ? 'U' : 'I', nif: e.nif, nombre: e.nombre, ej: pr.ej, per: pr.per, iban, comp, just: tx(modelo + '_njust'), c: K });
    }
    const url = URL.createObjectURL(new Blob([bytesLatin1(txt)], { type: 'text/plain;charset=iso-8859-1' })), a = document.createElement('a');
    a.href = url; a.download = `${modelo}_${String(e.nif || S.empresa).replace(/[^A-Za-z0-9]/g, '')}_${pr.ej}_${pr.per}.txt`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast(`Fichero del modelo ${modelo} generado (${S.empresa}, ${pr.per} de ${pr.ej}, importe ${fmt(imp)}). En la Sede: abre el modelo, «Importar» y elige este fichero.`);
  } catch (err) { toast(err.message || String(err)); }
}

// ---------- Impuesto sobre Sociedades: modelos 202 y 200 a partir del balance de sumas y saldos ----------
const PER_IS = [['FIN', 'Cierre del ejercicio'], ['1P', '1P · a 31 de marzo'], ['2P', '2P · a 30 de septiembre'], ['3P', '3P · a 30 de noviembre']];
const pnum = (s) => { const t = String(s ?? '').trim(); if (!t) return null; const v = parseFloat(t.replace(/\./g, '').replace(',', '.')); return Number.isNaN(v) ? null : v; };
const ejSel = () => +(/^(\d{4})/.exec(S.sel) || [])[1] || new Date().getFullYear();
function datosIS() {
  const e = estado.empresas[S.empresa]; if (!e) return null;
  const ej = ejSel(); e.sys ||= {}; e.is ||= {};
  return { e, ej, sys: (e.sys[ej] ||= {}), is: (e.is[ej] ||= {}) };
}
function vIS(modelo) {
  const D = datosIS(); if (!D) return '<p class="muted">Elige primero una empresa.</p>';
  const { e, ej, sys, is } = D, per = modelo === '200' ? 'FIN' : (is.per202 || '1P');
  const bal = sys[per], ejs = ej;
  const pres202 = (e.presentadas || []).filter((p) => p.modelo === '202' && String(p.periodo).includes(String(ej)));
  const orden = { '1P': 1, '2P': 2, '3P': 3 }, nPer = orden[per] || 4;
  const sumaPres = (f) => r2n(pres202.filter(f).reduce((a, p) => a + (p.importe || 0), 0));
  const cargados = PER_IS.filter(([k]) => sys[k]).map(([k, t]) => `<span class="chip">${esc(t)}: ${esc(sys[k].nombre)} · ${sys[k].cuentas.length} cuentas <a class="lnk noprint" data-isdel="${k}">Quitar</a></span>`).join(' ') || '<span class="muted">Aún no hay ningún balance cargado de este ejercicio.</span>';
  const sel = modelo === '202' ? `<label class="fld" style="max-width:260px"><span>Pago fraccionado</span><select id="isPer202">${PER_IS.filter(([k]) => k !== 'FIN').map(([k, t]) => `<option value="${k}" ${k === per ? 'selected' : ''}>${t}</option>`).join('')}</select></label>` : '';
  const cab = `<div class="card cens-aeat"><h3 style="margin-top:0">Balance de sumas y saldos · ${esc(PER_IS.find(([k]) => k === per)[1])} · ${ej}${e.nombre ? ' · ' + esc(e.nombre) : ''}</h3>${sel}
    <div class="drop noprint" id="dropIs">Suelta aquí el <b>balance de sumas y saldos</b> (Excel de Dynamics 365) del ${per === 'FIN' ? 'cierre del ejercicio' : 'periodo ' + per} o <button class="btn p" id="isElegir">Elegir archivo</button><input id="isFile" type="file" accept=".xlsx" hidden></div>
    <div style="margin-top:8px">${cargados}</div></div>`;
  if (!bal) return `${cab}<div class="card cens-aeat"><p class="muted">Carga el balance de ${per === 'FIN' ? 'cierre' : per} para calcular el modelo ${modelo}.</p></div>`;
  const cu = bal.cuentas, tipoU = pnum(is.tipo);
  const inp = (k, ph) => `<input data-is="${esc(k)}" value="${esc(is[k] ?? '')}" placeholder="${esc(ph === undefined || ph === null ? '' : fmt(ph))}" inputmode="decimal">`;
  const fila = (t, v, o = '', cls = '') => `<tr${cls ? ` class="${cls}"`:''}><td>${t}</td><td class="n">${v}</td><td class="muted-o">${o}</td></tr>`;
  const sec = (t) => `<tr class="cens-sec"><td colspan="3">${t}</td></tr>`;
  const nf = (v) => fmt(v);
  const tabla = (filas) => `<div class="cens-wrap"><table class="dash-tab cens-liq cens-cc cens-is"><thead><tr><th>Concepto</th><th>Importe</th><th>Origen</th></tr></thead><tbody>${filas}</tbody></table></div>`;
  if (modelo === '200') {
    const c = calcular200(cu, { tipo: tipoU === null ? undefined : tipoU / 100, aumPerm: is.aumPerm, disPerm: is.disPerm, aumTemp: is.aumTemp, disTemp: is.disTemp, binIni: is.binIni, binComp: is.binComp, deducciones: is.deducciones,
      pagosFracc: is.pagosFracc !== undefined && is.pagosFracc !== '' ? is.pagosFracc : sumaPres(() => true) || undefined, retenciones: is.retenciones });
    const filas = sec('Resultado contable') + fila('Resultado de la cuenta de pérdidas y ganancias', nf(c.resultado), 'Grupos 6 y 7 del balance')
      + fila('Impuesto sobre Sociedades contabilizado (63)', nf(c.impuesto), 'Cuentas 630, 633 y 638') + fila('Resultado contable antes de impuestos', nf(c.antesImp), 'Suma de las dos líneas anteriores', 'cens-tot')
      + sec('Ajustes al resultado contable')
      + fila('Aumentos · diferencias permanentes', inp('aumPerm', 0), 'Lo escribes tú (multas, donativos, gastos no deducibles…)') + fila('Disminuciones · diferencias permanentes', inp('disPerm', 0), 'Lo escribes tú (exenciones, reservas de capitalización…)')
      + fila('Aumentos · diferencias temporarias', inp('aumTemp', c.temp.aumento), `Sugerido del balance: variación 4740 (${nf(c.temp.activo)}) y 479 (${nf(c.temp.pasivo)}) entre el tipo`)
      + fila('Disminuciones · diferencias temporarias', inp('disTemp', c.temp.disminucion), 'Sugerido del balance; se puede cambiar')
      + fila('Base imponible previa', nf(c.basePrevia), 'Resultado antes de impuestos más ajustes', 'cens-tot')
      + sec('Bases imponibles negativas') + fila('Pendientes al inicio del ejercicio', inp('binIni', c.binIni), 'Sugerido: apertura de la 4745 entre el tipo')
      + fila('Límite de compensación', nf(c.limite), `Según la cifra de negocios (${nf(c.cifra)}): 70 %, 50 % o 25 % de la base previa y siempre hasta 1.000.000 €`) + fila('Compensadas en este ejercicio', inp('binComp', Math.min(c.binIni, c.limite)), 'Sugerido: lo pendiente hasta el límite')
      + fila('Pendientes al final del ejercicio', nf(c.binFin), c.binGenerada ? `Incluye ${nf(c.binGenerada)} generadas en este ejercicio` : 'Pendientes menos compensadas', 'cens-tot')
      + sec('Liquidación') + fila('Base imponible', nf(c.base), 'Base previa menos bases negativas compensadas', 'cens-tot') + fila('Tipo de gravamen (%)', inp('tipo', c.tipo * 100), 'Por defecto el 25 %; cámbialo para micropymes, ERD, nuevas empresas…')
      + fila('Cuota íntegra', nf(c.cuotaInt), 'Base imponible por el tipo') + fila('Deducciones y bonificaciones', inp('deducciones', 0), 'Lo escribes tú') + fila('Cuota líquida', nf(c.cuotaLiq), 'Cuota íntegra menos deducciones', 'cens-tot')
      + fila('Retenciones e ingresos a cuenta', inp('retenciones', c.ret), `Sugerido: saldo de la 473 (${nf(c.total473)}) menos los pagos fraccionados`) + fila('Pagos fraccionados (202)', inp('pagosFracc', c.pagos), 'Sugerido: suma de los 202 presentados de este ejercicio')
      + fila('Cuota diferencial · a ingresar (+) o a devolver (−)', nf(c.dif), 'Cuota líquida menos retenciones y pagos fraccionados', 'cens-tot')
      + sec('Cuadre con la contabilidad') + fila('Impuesto corriente contabilizado (6300)', nf(c.corriente), 'Balance') + fila('Diferencia con la cuota líquida', nf(c.difCorriente), Math.abs(c.difCorriente) <= 1 ? '✓ Cuadra' : '✕ Revisar el asiento del impuesto', Math.abs(c.difCorriente) <= 1 ? 'cens-ok' : 'cens-ko')
      + fila('Saldo acreedor de la 4752', nf(c.cta4752), 'Balance') + fila('Diferencia con la cuota diferencial', nf(c.difSaldo), Math.abs(c.difSaldo) <= 1 ? '✓ Cuadra' : '✕ Revisar la 4752 y los pagos a cuenta', Math.abs(c.difSaldo) <= 1 ? 'cens-ok' : 'cens-ko');
    const pr = is.p200, nfx = (v) => (v === null || v === undefined ? '—' : fmt(v));
    const dropP = `<div class="card cens-aeat"><h3 style="margin-top:0">Modelo 200 presentado · para cuadrar con el balance</h3><div class="drop noprint" id="dropP200">Suelta aquí el <b>PDF del modelo 200 presentado</b> de ${ej} o <button class="btn p" id="p200Elegir">Elegir PDF</button><input id="p200File" type="file" accept="application/pdf" hidden></div>${pr ? `<div style="margin-top:8px"><span class="chip">${esc(pr.nombre)} · resultado de la autoliquidación ${nfx(pr.cas['1586'] ?? pr.cas['621'])} <a class="lnk noprint" data-p200del="1">Quitar</a></span></div>` : ''}</div>`;
    const cuadreH = pr ? `<div class="card cens-aeat"><h3 style="margin-top:0">Cuadre del balance con el modelo 200 presentado</h3>${tabla(cuadre200(cu, pr.cas).map((x) => { const ok = x.dif !== null && Math.abs(x.dif) <= 1; return fila(esc(x.concepto), nf(x.balance), x.modelo === null ? `Casilla ${x.casilla}: no consta en el PDF` : `Modelo 200 (${x.casilla}): ${nf(x.modelo)} · diferencia ${nf(x.dif)} ${ok ? '✓' : '✕'}`, x.modelo === null ? '' : ok ? 'cens-ok' : 'cens-ko'); }).join(''))}</div>` : '';
    return `${cab}${dropP}${m200(e, ej, cu, is, pr, { pagos: pres202.map((p) => p.importe || 0) })}`;
  }
  return `${cab}${f202(e, ej, per, cu, is)}`;
}
// Modelo 202 con el formato del impreso de la AEAT: mismas secciones y casillas, y lo que se escribe se guarda en la empresa y el ejercicio
function f202(e, ej, per, cu, is) {
  const P = ((is.p202 ||= {})[per] ||= {}), uno = (k) => P[k];
  const ov = (n) => { const t = uno('c' + n); return t === undefined || t === '' ? null : pnum(t); };
  const r = (x) => Math.round((Number(x) || 0) * 100 + (x < 0 ? -1e-9 : 1e-9)) / 100 + 0;
  const cs = (n, v, tot = false, cero = true) => `<span class="cs ${tot ? 'tot' : ''}"><i>${n}</i><b>${v === null || v === undefined || (!cero && v === 0) ? '' : fmt(v)}</b></span>`;
  const ed = (n, def) => `<span class="cs"><i>${n}</i><input data-is="p202|${per}|c${n}" value="${esc(uno('c' + n) ?? '')}" placeholder="${def === undefined || def === null || def === 0 ? '' : esc(fmt(def))}" inputmode="decimal"></span>`;
  const V = (n, def) => { const o = ov(n); return o === null ? def : o; };
  const ck = (k, label, auto = false) => `<label class="ck"><input type="checkbox" data-is="p202|${per}|${k}" ${uno(k) === '1' || (auto && uno(k) !== '0') ? 'checked' : ''}> ${label}</label>`;
  const fld = (label, html, cls = '') => `<div class="fld ${cls}"><small>${label}</small>${html}</div>`;
  const tx = (k, def = '', w = '') => `<input class="tx ${w}" data-is="p202|${per}|${k}" value="${esc(uno(k) ?? def)}">`;
  const sec = (titulo, cuerpo, cls = '') => `<div class="asec ${cls}"><span class="stab">${titulo}</span><div class="sb">${cuerpo}</div></div>`;
  const G = (cols, html) => `<div class="g2" style="grid-template-columns:${cols}">${html}</div>`;
  const L = (t, b = false) => `<div class="lb">${b ? `<b>${t}</b>` : t}</div>`, E = '<div></div>', H = (t) => `<div class="hh">${t}</div>`;
  const rc = resultadoContable(cu), tipo = (pnum(is.tipo) ?? 25) / 100, cifra = rc.cifra;
  const grande = e.grande === 'Sí' || cifra >= 10e6, pct = porcentaje403(tipo, grande);
  // Gran empresa → modalidad del art. 40.3 (sobre la base); pyme → art. 40.2 (sobre la cuota). Si no consta, vale lo marcado en Datos censales
  const metodo = e.grande === 'Sí' ? 'base' : e.grande === 'No' ? 'cuota' : /40\.2/.test(e.pagoFrac || '') ? 'cuota' : grande ? 'base' : 'cuota';
  const pres = (e.presentadas || []).filter((p) => p.modelo === '202' && String(p.periodo).includes(String(ej)));
  const ord = { '1P': 1, '2P': 2, '3P': 3 }, antes = r(pres.filter((p) => (ord[String(p.periodo).slice(0, 2)] || 9) < (ord[per] || 4)).reduce((a, p) => a + (p.importe || 0), 0));
  const c04 = V('04', rc.resultado), c05 = V('05', rc.impuesto > 0 ? rc.impuesto : 0), c06 = V('06', rc.impuesto < 0 ? -rc.impuesto : 0), c37 = V('37', 0), c07 = V('07', 0), c08 = V('08', 0);
  const c38 = r(c05 + c37 + c07), c39 = r(c06 + c08), c13 = r(c04 + c38 - c39), c44 = V('44', 0), binIni = binPendientes(cu, tipo), lim = limiteBin(c13, cifra), c14 = V('14', Math.min(binIni, lim));
  const c45 = V('45', 0), c46 = V('46', 0), c16 = r(Math.max(0, c13 - c44 - c14 + c45 - c46)), c17 = V('17', pct), c47 = V('47', 0), c40 = V('40', 0), c48 = V('48', 0), c49 = V('49', 0);
  const c18 = r(c16 * c17 / 100 + c47 - c40 + c48 - c49), c27 = V('27', 0), t473 = saldo(cu, ['473']), c28 = V('28', Math.max(0, r(t473 - antes))), c30 = V('30', antes), c31 = V('31', 0);
  const c32 = r(c18 - c27 - c28 - c30 - c31), c33 = V('33', grande ? Math.max(0, r(0.23 * Math.max(0, c04) - c27 - c28 - c30)) : 0), c34 = r(Math.max(c32, c33, 0));
  const c01 = V('01', 0), c02 = V('02', 0), c03 = r(Math.max(0, c01 * 0.18 - c02)), ingreso = metodo === 'cuota' ? c03 : c34;
  const A = metodo === 'cuota', B = !A;
  const hd = `<div class="aeat m202"><div class="ahd"><div class="crest">MINISTERIO<br>DE HACIENDA</div><div class="ag"><b>Agencia Tributaria</b><small>Teléfono: 91 554 87 70<br>https://sede.agenciatributaria.gob.es</small></div>
    <div class="tt"><b>Pago fraccionado<br>Impuesto sobre Sociedades</b><small>Impuesto sobre la Renta de no Residentes (establecimientos permanentes y entidades en régimen de atribución de rentas constituidas en el extranjero con presencia en territorio español)</small></div><div class="mn"><small>Modelo</small>202</div></div>
    <div class="nj">Número justificante: <i>(se asigna al presentar)</i></div>`;
  const id = sec('Identificación (1)', `<div class="arow">${fld('NIF', `<input class="tx w120" value="${esc(e.nif || '')}" readonly>`)}${fld('Apellidos y nombre o Razón social', `<input class="tx wf" value="${esc(e.nombre || '')}" readonly>`, 'f1')}</div>
    <div class="chks">${['Navarra', 'Guipúzcoa', 'Vizcaya', 'Álava'].map((t) => ck('foral' + t, `Contribuyente sometido a normativa de Territorio Foral de ${t}`)).join('')}</div>`)
    + sec('Devengo (2)', `<div class="arow">${fld('Ejercicio', `<b class="vv">${ej}</b>`)}${fld('Período (*)', `<b class="vv">${per}</b>`)}</div><div class="muted">(*) Consigne «1P» (abril), «2P» (octubre y anual foral de Navarra), «3P» (diciembre) o 0A (anual foral de Guipúzcoa, Vizcaya y Álava), según corresponda.</div>
      <div class="arow">${fld('CNAE actividad principal', `<input class="tx w120" value="${esc(e.cnae || '')}" readonly>`)}${fld('Fecha inicio período impositivo', `<b class="vv">01/01/${ej}</b>`)}</div>`);
  const ad = sec('Datos adicionales (3)', `<div class="chks">${ck('ley49', 'Entidad que aplica el régimen de la Ley 49/2002, de 23 de diciembre')}${ck('ley11', 'Entidad que aplica el régimen de la Ley 11/2009, de 26 de octubre')}${ck('capriesgo', 'Entidad de capital-riesgo que aplica el régimen fiscal especial del art. 50 LIS')}
    ${ck('naviera', 'Entidad que aplica el régimen de las entidades navieras en función del tonelaje')}${ck('art101', 'Entidad que cumpla los requisitos del art. 101 LIS y apliquen tipo gravamen art. 29.1, 1er párrafo LIS')}
    ${ck('cn6', 'Importe neto de la cifra de negocios de los doce meses anteriores a la fecha de inicio del período impositivo es superior a 6.000.000 euros', cifra > 6e6)}${ck('coop', 'Cooperativa fiscalmente protegida')}
    ${ck('circ', 'Marque esta casilla si concurre ALGUNA de las siguientes circunstancias: Reserva para inversiones en Canarias o bonificación del art. 26 Ley 19/1994 · régimen ZEC · bonificación de Ceuta y Melilla art. 33 LIS · aumento de capital por compensación de créditos (art. 17.2 LIS) · entidad parcialmente exenta (Cap. XIV Tít. VII LIS) · bonificación del art. 34 LIS')}
    ${ck('dostipos', 'Otras entidades con posibilidad de aplicar dos tipos impositivos')}</div>
    <div class="arow">${fld('Tipo de gravamen del Impuesto sobre Sociedades del ejercicio en curso', `<input class="tx w120" data-is="tipo" value="${esc(is.tipo ?? '25')}">`)}</div>
    <div class="chks">${ck('cn1', 'Entidad con importe neto de la cifra de negocios del período impositivo inmediato anterior inferior a 1 millón de euros')}<div class="muted">Importe neto de la cifra de negocios en los doce meses anteriores a la fecha de inicio del período impositivo:</div>
    ${ck('cn10', '- Igual o superior a 10 millones de euros e inferior a 20 millones de euros', cifra >= 10e6 && cifra < 20e6)}${ck('cn20', '- Igual o superior a 20 millones de euros e inferior a 60 millones de euros', cifra >= 20e6 && cifra < 60e6)}${ck('cn60', '- Igual o superior a 60 millones de euros', cifra >= 60e6)}</div>`);
  const col = '5fr 1.5fr';
  const liq = sec('Liquidación (4)', `<b>A) Cálculo del pago fraccionado: modalidad artículo 40.2 LIS</b>${G(col, `${L('Base del pago fraccionado')}${A ? ed('01', 0) : cs('01', null)}${L('Resultado de la declaración anterior (exclusivamente si ésta es complementaria)')}${A ? ed('02', 0) : cs('02', null)}${L('A ingresar')}${cs('03', A ? c03 : null, true, true)}`)}
    <b>B) Cálculo del pago fraccionado: modalidad artículo 40.3 LIS</b>${G(col, `${L('Resultado contable (después del IS)')}${B ? ed('04', rc.resultado) : cs('04', null)}`)}
    ${G('4fr 1.2fr 1.2fr 1.2fr 1.2fr', `${L('Correcciones al resultado contable:')}${H('')}${H('Aumentos')}${H('')}${H('Disminuciones')}
      ${L('Corrección por Impuesto sobre Sociedades')}${E}${B ? ed('05', rc.impuesto > 0 ? rc.impuesto : 0) : cs('05', null)}${E}${B ? ed('06', rc.impuesto < 0 ? -rc.impuesto : 0) : cs('06', null)}
      ${L('Reversión del 30% del importe de los gastos de amortiz. contable (art. 7 Ley 16/2012)')}${E}${B ? ed('37', 0) : cs('37', null)}${E}${E}
      ${L('Resto correcciones al resultado contable, excepto comp. BI negativa ej. ant.')}${E}${B ? ed('07', 0) : cs('07', null)}${E}${B ? ed('08', 0) : cs('08', null)}
      ${L('TOTAL')}${E}${cs('38', B ? c38 : null, true)}${E}${cs('39', B ? c39 : null, true)}`)}
    ${G(col, `${L('Base imponible previa')}${cs('13', B ? c13 : null, true)}${L('Remanente reserva de capitalización no aplicada por insuficiencia de base')}${B ? ed('44', 0) : cs('44', null)}${L('Compensación de bases imponibles negativas de períodos anteriores')}${B ? ed('14', Math.min(binIni, lim)) : cs('14', null)}`)}
    ${G('4fr 1.2fr 1.2fr 1.2fr 1.2fr', `${L('Reserva de nivelación (art. 105 LIS) (sólo entidades que cumplan los requisitos del art. 101 LIS y apliquen tipo gravamen art. 29.1, 1er párrafo LIS)')}${H('')}${B ? ed('45', 0) : cs('45', null)}${H('')}${B ? ed('46', 0) : cs('46', null)}`)}
    <b>B.1) Caso general (entidades con porcentaje único)</b>${G(col, `${L('Base del pago fraccionado')}${cs('16', B ? c16 : null, true)}${L('Porcentaje')}${B ? ed('17', pct) : cs('17', null)}${L('Dotaciones del art. 11.12 LIS (DA 7ª Ley 20/1990) (sólo cooperativas)')}${B ? ed('47', 0) : cs('47', null)}${L('Compensación de cuotas negativas de períodos anteriores (sólo cooperativas)')}${B ? ed('40', 0) : cs('40', null)}`)}
    ${G('4fr 1.2fr 1.2fr 1.2fr 1.2fr', `${L('Reserva de nivelación (art. 105 LIS) convertido en cuotas (sólo entidades que cumplan los requisitos del art. 101 LIS y apliquen tipo gravamen art. 29.1, 1er párrafo LIS)')}${H('')}${B ? ed('48', 0) : cs('48', null)}${H('')}${B ? ed('49', 0) : cs('49', null)}`)}
    ${G(col, `${L('Resultado previo (clave ([16] x [17]) + [47] - [40] + [48] - [49])')}${cs('18', B ? c18 : null, true)}`)}`);
  const liq2 = sec('Liquidación (4) (continuación)', `<b>B.2) Casos específicos (entidades con más de un porcentaje)</b><div class="muted">No se calcula: las entidades con más de un porcentaje se rellenan a mano en la sede.</div>
    ${G(col, `${L('Bonificaciones correspondientes al período computado (total)')}${B ? ed('27', 0) : cs('27', null)}${L('Retenciones e ingresos a cuenta practicados sobre ingresos período computado (total)')}${B ? ed('28', Math.max(0, r(t473 - antes))) : cs('28', null)}
      ${L('Volumen de operaciones en Territorio Común ( % )')}${ed('29', 0)}${L('Pagos fraccionados anteriores correspondiente al período computado en Territorio Común (total)')}${B ? ed('30', antes) : cs('30', null)}
      ${L('Resultado de la declaración anterior (exclusivamente si ésta es complementaria)')}${B ? ed('31', 0) : cs('31', null)}${L('Resultado')}${cs('32', B ? c32 : null, true)}
      ${L('Mínimo a ingresar (sólo para empresas con CN igual o superior a 10 millones de euros)')}${B ? ed('33', grande ? c33 : 0) : cs('33', null)}${L('<b>Cantidad a ingresar (mayor de claves [32] y [33])</b>')}${cs('34', B ? c34 : null, true)}`)}`);
  const info = sec('Información adicional (5)', `<div class="muted">Comunicación de datos adicionales, número de referencia de sociedades (NRS) y los importes por quita o espera, reversión de deterioros, reserva para inversiones en Canarias, ZEC y bonificaciones: se rellenan en la sede si proceden.</div>`);
  const comp = sec('Complementaria (6)', `${ck('compl', 'Si esta autoliquidación es COMPLEMENTARIA de otra autoliquidación anterior correspondiente al mismo concepto, ejercicio y período indíquelo seleccionando esta casilla')}${fld('Número de justificante de la liquidación anterior', tx('njust', '', 'w200'))}`);
  const neg = sec('Negativa (7)', ck('neg', 'Declaración negativa', ingreso === 0 && uno('neg') !== '0'));
  const ing = sec('Ingreso (8)', `<div class="arow">${fld('Importe (casilla [34] ó [03])', `<span class="cs"><i>I</i><b>${ingreso > 0 ? fmt(ingreso) : ''}</b></span>`)}${fld('Forma de pago', tx('pago', 'Domiciliación', 'w120'))}${fld('Código IBAN', tx('iban', '', 'wf'), 'f1')}</div>`);
  return `${hd}${id}${ad}${liq}${liq2}${info}${comp}${neg}${ing}</div>`;
}
async function cargarP200(files) { files = PF(files, 'MODELO_200');
  const D = datosIS(); if (!D) return toast('Elige primero una empresa');
  const f = files[0]; if (!f) return;
  try {
    const doc = await abrirPdfDoc(f), pags = [];
    for (let p = 1; p <= doc.numPages; p++) { const tc = await (await doc.getPage(p)).getTextContent(); pags.push(tc.items.map((i) => ({ x: i.transform[4], y: i.transform[5], str: i.str }))); }
    const r = leer200(pags, D.ej), cas = revisar200(casLiquidacion200(r.est200));
    if (cas['562'] === undefined && cas['621'] === undefined) { toast(`${f.name}: no parece un modelo 200 presentado`); return; }
    D.is.p200 = { nombre: f.name, cas, bin: r.bin }; await guardar(); render(); toast(`${f.name}: modelo 200 leído`);
  } catch (err) { toast(`${f.name}: ${err.message}`); }
}
async function cargarBalanceIS(files, per) { files = PF(files, 'BALANCES_IS');
  const D = datosIS(); if (!D) return toast('Elige primero una empresa');
  for (const f of files) {
    try {
      const filas = await leerXlsx(await f.arrayBuffer()), cuentas = leerSYSis(filas);
      if (!cuentas) { toast(`${f.name}: no parece un balance de sumas y saldos`); continue; }
      D.sys[per] = { nombre: f.name, cuentas, cargado: new Date().toISOString().slice(0, 10) };
      await guardar(); render(); toast(`${f.name}: ${cuentas.length} cuentas cargadas en ${PER_IS.find(([k]) => k === per)[1]}`);
    } catch (err) { toast(`${f.name}: ${err.message}`); }
  }
}
function setIs(path, valor) {
  const D = datosIS(); if (!D) return;
  const p = path.split('|'); let o = D.is;
  for (const k of p.slice(0, -1)) o = (o[k] ||= {});
  const v = String(valor).trim(); if (v === '') delete o[p[p.length - 1]]; else o[p[p.length - 1]] = v;
}

// ---------- animaciones tras pintar ----------
let claveVista = null, prevCs = {}, prevLn = {};
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
function contar(el, destino, txt) {
  const s = performance.now();
  (function p(x) {
    const k = Math.min(1, (x - s) / 700), e = 1 - Math.pow(1 - k, 3);
    el.textContent = k < 1 ? fmt(destino * e) : txt;
    if (k < 1) requestAnimationFrame(p);
  })(s);
}
// Resúmenes · Píldoras: globos de borde azul marino fino que engloban por separado la fila de cabeceras, la columna de meses, los datos y la fila del total
function dibujarGlobos() {
  document.querySelectorAll('.resm .globo').forEach((g) => g.remove());
  // si los modelos de una fila no caben en el ancho disponible, se aprietan (menos espacio y letra más pequeña) antes de dejar que pasen a la fila siguiente
  document.querySelectorAll('.resfila').forEach((f) => {
    f.classList.remove('apretado', 'apretado2', 'apretado3'); const ch = [...f.children]; if (ch.length < 2) return;
    const parte = () => new Set(ch.map((c) => c.offsetTop)).size > 1;
    if (parte()) { f.classList.add('apretado'); if (parte()) { f.classList.add('apretado2'); if (parte()) f.classList.add('apretado3'); } }
  });
  document.querySelectorAll('.resm.a-pildoras').forEach((box) => {
    const tabla = box.querySelector('table'); if (!tabla) return;
    const filas = [...tabla.rows], tot = filas.find((r) => r.classList.contains('tt')), cuerpo = filas.slice(2).filter((r) => r !== tot && !r.classList.contains('sep'));
    const cab = filas[1] ? [...filas[1].querySelectorAll('th.rc2')] : [];
    const meses = cuerpo.map((r) => r.querySelector('th.rl')).filter(Boolean), datos = cuerpo.flatMap((r) => [...r.querySelectorAll('td')]), totales = tot ? [...tot.querySelectorAll('td')] : [];
    [...meses, ...datos].forEach((c) => c.classList.add('mesb')); // cada píldora de mes y de datos, con su borde azul marino fino
    const hs = parseFloat(getComputedStyle(tabla).borderSpacing) || 16, b0 = box.getBoundingClientRect(), pad = 8; // margen interior de cada globo (opción A elegida); el hueco entre columnas es de 22 px como mínimo para que dos globos vecinos no se toquen // margen del globo según el hueco entre columnas
    const globo = (els) => {
      if (!els.length) return; const rs = els.map((x) => x.getBoundingClientRect());
      const l = Math.min(...rs.map((r) => r.left)), t = Math.min(...rs.map((r) => r.top)), r2 = Math.max(...rs.map((r) => r.right)), b = Math.max(...rs.map((r) => r.bottom));
      const d = document.createElement('div'); d.className = 'globo';
      // en vertical el margen es como mucho la mitad del hueco entre filas, para que el globo no toque la píldora del título del modelo ni a los globos de abajo
      const vs = parseFloat((getComputedStyle(tabla).borderSpacing || '').split(' ')[1]) || 8, pv = Math.min(pad, Math.max(2, Math.floor(vs / 2) - 1));
      d.style.cssText = `left:${l - b0.left - pad}px;top:${t - b0.top - pv}px;width:${r2 - l + pad * 2}px;height:${b - t + pv * 2}px`; box.appendChild(d);
    };
    globo(cab); globo(meses); globo(datos); // la fila del total va sin globo
  });
}
function postRender() {
  const pintaRes = () => { aplicarAnchosRes(); dibujarGlobos(); aplicarPildora(); };
  if (PROG.activo) pintarProg(); // el repintado de la pantalla recrea la botonera: la barra se vuelve a poner dentro
  requestAnimationFrame(pintaRes); if (document.fonts && document.fonts.ready) document.fonts.ready.then(pintaRes);
  setTimeout(avisoEmergente, 400);
  const clave = [S.vista, S.modelo, S.libro, S.sel, S.empresa].join('|');
  const cambio = clave !== claveVista;
  claveVista = clave;
  // pestaña: la línea azul se desliza desde la posición anterior
  document.querySelectorAll('.tb').forEach((tb) => {
    const a = tb.querySelector('a.on'), ln = tb.querySelector('.ln');
    if (!a || !ln) return;
    const to = { left: a.offsetLeft, width: a.offsetWidth }, from = prevLn[tb.dataset.grupo] || to;
    ln.style.left = from.left + 'px'; ln.style.width = from.width + 'px';
    void ln.offsetWidth;
    ln.style.left = to.left + 'px'; ln.style.width = to.width + 'px';
    prevLn[tb.dataset.grupo] = to;
  });
  // casillas del modelo: contar al abrir, destello si cambian al editar
  const actual = {};
  document.querySelectorAll('.aeat .cs').forEach((cs, i) => {
    const b = cs.querySelector('b'), id = cs.querySelector('i');
    if (!b || !id) return;
    const k = id.textContent + '#' + i, txt = b.textContent;
    actual[k] = txt;
    if (quiet()) return;
    if (cambio) {
      if (/,\d\d$/.test(txt)) { const n = parseFloat(txt.replace(/\./g, '').replace(',', '.')); if (!isNaN(n)) contar(b, n, txt); }
    } else if (prevCs[k] !== undefined && prevCs[k] !== txt) {
      cs.classList.add('fl');
    }
  });
  prevCs = actual;
  // filas que entran una tras otra al abrir una página
  if (cambio && !quiet()) document.querySelectorAll('.main table.t tr').forEach((tr, i) => {
    if (!tr.querySelector('td') || i > 24) return;
    tr.classList.add('rin'); tr.style.animationDelay = (i * 30) + 'ms';
  });
}

// ---------- anchos ajustables: campos, columnas de tablas y modelos ----------
// Se arrastra el borde derecho de cualquier campo, de cualquier título de columna o del modelo.
let anchos = {};
try { anchos = JSON.parse(localStorage.getItem('anchos-v1') || '{}'); } catch { anchos = {}; }
// Los anchos que ajustas se guardan CON LOS DATOS (estado.ajustes: en el destino o en la base de datos del navegador), no solo en el navegador:
// así no se pierden al cambiar de versión, de navegador o de equipo. localStorage queda como copia y para recuperar lo que ya tenías.
const AJ_CLAVES = ['anchos-v1', 'anchos-rc', 'cw-sii-v1', 'cw-libro', 'rc-grid', 'ctas-split', 'anchos-res', 'pildora'];
const aj = () => (estado.ajustes ||= {});
let tAj = 0;
const guardarAj = (k, v) => { aj()[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch {} clearTimeout(tAj); tAj = setTimeout(() => guardar(), 500); };
const leerAj = (k, def) => { const v = aj()[k]; if (v !== undefined) return v; try { const l = localStorage.getItem(k); if (l !== null) return JSON.parse(l); } catch {} return def; };
let ajRef;
// mes y año que figuran en el nombre de un archivo («… ABRIL 2026.pdf»); null si no están
const MESES_ARCH = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'setiembre', 'octubre', 'noviembre', 'diciembre'];
function perDeNombre(nombre) {
  const n = String(nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(), a = /(?:^|\D)(20\d{2})(?:\D|$)/.exec(n), m = MESES_ARCH.findIndex((x) => new RegExp(`(^|[^a-z])${x}([^a-z]|$)`).test(n));
  const num = /(?:^|\D)(0?[1-9]|1[0-2])[-_./ ](20\d{2})(?:\D|$)/.exec(n) || null, num2 = /(?:^|\D)(20\d{2})[-_./ ](0[1-9]|1[0-2])(?:\D|$)/.exec(n); // 09-2026 o 2026-09
  if (num && (m < 0 || !a)) return { per: String(+num[1]).padStart(2, '0'), ej: num[2] };
  if (num2 && (m < 0 || !a)) return { per: num2[2], ej: num2[1] };
  if (!a || m < 0) return null;
  return { per: String(m === 9 ? 9 : m > 9 ? m : m + 1).padStart(2, '0'), ej: a[1] };
}
// Intrastat ya guardados sin periodo: se completa con el del nombre de su PDF
function repararPeriodosIntrastat() {
  let cambios = 0;
  for (const e of Object.values(estado.empresas || {})) for (const p of e.presentadas || []) {
    if (p.modelo !== 'INTRASTAT' || (p.per && p.ej)) continue;
    const x = perDeNombre(p.pdfNombre); if (!x) continue;
    p.per = p.per || x.per; p.ej = p.ej || x.ej; p.periodo = `${p.per}/${p.ej}`; cambios++;
  }
  if (cambios) guardar();
}
// Medidor de carga: barra y porcentaje de los archivos que se están leyendo (como en ContaGestión). Cada loader envuelve su lista con PF(); al pasar al siguiente archivo, el anterior cuenta como hecho.
const PROG = { total: 0, hecho: 0, activo: false, n: 0, nombre: '' };
function pintarProg() {
  let el = document.getElementById('progCarga');
  if (!PROG.activo) { if (el) el.remove(); return; }
  const nav = document.querySelector('.nav'); // dentro de la botonera de la izquierda; si no hay (pantalla de entrada), flotante abajo
  if (el && nav && el.parentNode !== nav) { el.remove(); el = null; }
  if (!el) { el = document.createElement('div'); el.id = 'progCarga'; el.className = 'noprint' + (nav ? '' : ' flota'); (nav || document.body).appendChild(el); }
  const pc = PROG.total ? Math.round((PROG.hecho / PROG.total) * 100) : 100, fin = PROG.hecho >= PROG.total;
  el.innerHTML = `<div class="prog-t">${fin ? '✔ Archivos procesados' : `Procesando ${Math.min(PROG.hecho + 1, PROG.total)} de ${PROG.total}`} · <b>${pc} %</b></div><div class="prog-b"><i style="width:${pc}%"></i></div>${fin ? '' : `<div class="prog-n">${esc(PROG.nombre)}</div>`}`;
}
function PF(files, tipo) {
  const base = [...files], arr = [...base], n = ++PROG.n;
  const it = function* () {
    PROG.total = base.length; PROG.hecho = 0; PROG.activo = true; PROG.nombre = '';
    for (const f of base) { PROG.nombre = f.name || ''; pintarProg(); if (tipo && S.empresa) registrarArchivo({ empresa: S.empresa, ej: '', tipo, nombre: f.name }, f); yield f; PROG.hecho++; pintarProg(); }
    setTimeout(() => { if (PROG.n === n) { PROG.activo = false; pintarProg(); } }, 2500);
  };
  arr[Symbol.iterator] = it;
  return arr;
}
function cargarAjustes() {
  repararPeriodosIntrastat();
  let migrado = false;
  for (const k of AJ_CLAVES) if (aj()[k] === undefined) { try { const l = localStorage.getItem(k); if (l !== null) { aj()[k] = JSON.parse(l); migrado = true; } } catch {} }
  if (migrado) guardar();
  anchos = leerAj('anchos-v1', {}); cwSii = leerAj('cw-sii-v1', {}); S.cw = leerAj('cw-libro', {});
}
// Todo lo que hay en la aplicación se puede ensanchar o estrechar arrastrando su borde derecho (campos, columnas, modelos y bloques)
const BLOQUES = '.card, .resm, .btn, .tb a, .nav, .nav a, .opc, details.grp, details.rc, details.rcalc, .scroll, .drop, .warn, .ok, .fld, pre.arbol, .bar, .rcg, h2, h3, .ctaBlk';
const OBJ = 'input:not([type=checkbox]):not([type=file]):not([type=radio]), select, .aeat, table.t:not(.rsz):not(.rcres) th, ' + BLOQUES;
const clavePag = () => [S.vista, S.libro, S.modelo, S.empTab].join('.');
function claveAncho(el) {
  const main = $('#app');
  if (el.matches('.aeat')) return `${clavePag()}|aeat`;
  if (el.matches(BLOQUES) && !el.matches('th')) { const q = el.tagName + [...el.classList].map((c) => '.' + CSS.escape(c)).join(''); return `${clavePag()}|${q}#${[...main.querySelectorAll(q)].indexOf(el)}`; }
  if (el.matches('th')) { const t = el.closest('table'); return `${clavePag()}|t${[...main.querySelectorAll('table.t')].indexOf(t)}|c${[...el.parentNode.children].indexOf(el)}`; }
  const id = el.dataset.k || el.dataset.f || el.dataset.t111 || el.dataset.nifpais || el.id;
  const sel = el.closest('.aeat') ? '.aeat ' + el.tagName : el.tagName;
  const n = id ? '' : '#' + [...main.querySelectorAll(sel)].indexOf(el);
  return `${clavePag()}|${el.tagName}|${el.dataset.st || ''}|${id || ''}${n}`;
}
function fijarTabla(t) {
  if (t.style.tableLayout === 'fixed') return;
  const ths = [...t.querySelector('tr').children], w = ths.map((h) => h.offsetWidth);
  ths.forEach((h, i) => (h.style.width = w[i] + 'px'));
  t.style.tableLayout = 'fixed'; t.style.width = 'max-content'; t.style.minWidth = '0'; // sin min-width:100%: si no, al estrechar una columna el hueco se repartía entre las demás
}
function ponAncho(el, w) {
  if (el.matches('th')) { fijarTabla(el.closest('table')); el.style.width = w + 'px'; }
  else { el.style.width = w + 'px'; el.style.maxWidth = 'none'; el.style.flex = 'none'; }
}
// los títulos de columna de los modelos (N.º de perceptores, Importe…) miden lo mismo que la casilla que tienen debajo y quedan alineados con ella
function alinearTitulos() {
  document.querySelectorAll('.aeat .g2').forEach((g) => {
    const hh = [...g.querySelectorAll('.hh')], cs = [...g.querySelectorAll('.cs')];
    hh.forEach((h) => { h.style.width = ''; h.style.justifySelf = ''; });
    hh.forEach((h) => {
      const r = h.getBoundingClientRect(), c = cs.find((x) => { const q = x.getBoundingClientRect(); return Math.abs(q.left - r.left) < 4 && q.top > r.top; });
      if (c) { h.style.justifySelf = 'start'; h.style.width = c.getBoundingClientRect().width + 'px'; }
    });
  });
}
function aplicarAnchos() {
  const done = new Set();
  // columnas de los modelos: se guardan como proporciones, así al ensanchar el modelo todo se reparte y no quedan huecos
  $('#app').querySelectorAll('.aeat .g2').forEach((g, i) => { const fr = anchos[`${clavePag()}|g2|${i}`]; if (Array.isArray(fr) && fr.length === getComputedStyle(g).gridTemplateColumns.split(' ').length) g.style.gridTemplateColumns = fr.map((x) => `minmax(0, ${x}fr)`).join(' '); });
  $('#app').querySelectorAll(OBJ).forEach((el) => { if (el.matches('.aeat .cs input')) return; const w = anchos[claveAncho(el)]; if (w) { if (el.matches('th')) { const t = el.closest('table'); if (!done.has(t)) { fijarTabla(t); done.add(t); } } ponAncho(el, w); } });
}
(function activarAnchos() {
  let arr = null;
  const borde = (e) => {
    let el = e.target.closest && e.target.closest(OBJ);
    const cs = e.target.closest && e.target.closest('.aeat .g2 .cs');
    if (cs) el = cs; // la casilla (con su campo) se ensancha como columna de su cuadrícula
    if (!el || !$('#app').contains(el) || el.matches('.scroll')) return null; // las cajas con scroll se ensanchan con su esquina inferior derecha
    const r = el.getBoundingClientRect();
    return e.clientX >= r.right - 6 && e.clientX <= r.right + 2 && e.clientY >= r.top && e.clientY <= r.bottom ? el : null;
  };
  document.addEventListener('pointermove', (e) => {
    if (arr && arr.g) { // casilla de un modelo: cambia el peso (fr) de su columna; el resto se reparte solo
      arr.w = Math.max(40, arr.w0 + e.clientX - arr.x0);
      arr.frs = arr.fr0.map((f, i) => (i === arr.j ? f * arr.w / arr.w0 : f));
      arr.g.style.gridTemplateColumns = arr.frs.map((x) => `minmax(0, ${+x.toFixed(4)}fr)`).join(' ');
      alinearTitulos(); return;
    }
    if (arr) { arr.w = Math.max(30, arr.w0 + e.clientX - arr.x0); ponAncho(arr.el, arr.w); return; }
    document.body.classList.toggle('ew', !!borde(e));
  });
  document.addEventListener('pointerdown', (e) => {
    const el = borde(e); if (!el) return;
    e.preventDefault(); e.stopPropagation();
    if (el.matches('.aeat .g2 .cs')) {
      // casilla de un modelo: se ensancha su columna entera (las de arriba y abajo), el modelo mantiene su ancho y el resto de columnas se ajusta
      const g = el.closest('.g2'), cg = getComputedStyle(g), px = cg.gridTemplateColumns.split(' ').map(parseFloat), gap = parseFloat(cg.columnGap) || 0;
      let x = g.getBoundingClientRect().left + (parseFloat(cg.paddingLeft) || 0), j = 0, mejor = 1e9;
      px.forEach((w, i) => { const d = Math.abs(x - el.getBoundingClientRect().left); if (d < mejor) { mejor = d; j = i; } x += w + gap; });
      const total = px.reduce((a, b) => a + b, 0);
      arr = { g, j, fr0: px.map((w) => w / total), w0: px[j], x0: e.clientX, w: 0, k: `${clavePag()}|g2|${[...$('#app').querySelectorAll('.aeat .g2')].indexOf(g)}` };
    } else arr = { el, x0: e.clientX, w0: el.getBoundingClientRect().width, w: 0, k: claveAncho(el) };
    document.body.classList.add('ew');
  }, true);
  // las cajas con scroll (tablas) llevan un tirador nativo en la esquina inferior derecha: al soltarlo se guarda su ancho
  document.addEventListener('pointerup', () => {
    if (arr) return;
    document.querySelectorAll('#app .scroll').forEach((el) => { const w = parseInt(el.style.width, 10); if (w) { anchos[claveAncho(el)] = w; guardarAj('anchos-v1', anchos); } });
  });
  document.addEventListener('pointerup', () => {
    if (!arr) return;
    if (arr.w && arr.g) { anchos[arr.k] = arr.frs.map((x) => +x.toFixed(4)); guardarAj('anchos-v1', anchos); }
    else if (arr.w) { anchos[arr.k] = Math.round(arr.w); guardarAj('anchos-v1', anchos); }
    arr = null; document.body.classList.remove('ew');
  });
})();

// ---------- Presentaciones › Resúmenes: anchos de columnas, píldoras y globos ----------
// Se arrastra el borde derecho de una píldora (cabecera, dato o total) y cambia el ancho de TODA la columna; el del título del modelo o el de un globo reescala las columnas que engloba.
// El borde derecho del globo de los meses ensancha la columna de los meses. Doble clic en cualquiera de esos bordes devuelve el modelo a su ancho de origen.
const RES_AJ = 'anchos-res';
const resModelo = (box) => ((box.querySelector('th.rt') || {}).textContent || '').trim();
const resNCols = (box) => box.querySelectorAll('th.rc2').length;
const resCeldas = (box, j) => [...box.querySelectorAll('tr')].map((r) => [...r.cells].find((c) => c.cellIndex === j && c.colSpan === 1)).filter(Boolean);
const resPon = (box, j, w) => resCeldas(box, j).forEach((c) => { c.style.boxSizing = 'border-box'; c.style.width = c.style.minWidth = c.style.maxWidth = w + 'px'; });
const resAncho = (box, j) => { const c = resCeldas(box, j)[0]; return c ? c.getBoundingClientRect().width : 0; };
function aplicarAnchosRes() {
  const A = leerAj(RES_AJ, {});
  document.querySelectorAll('#app .resm.a-pildoras').forEach((box) => { const m = resModelo(box); for (let j = 0; j <= resNCols(box); j++) { const w = A[`${m}|${j}`]; if (w) resPon(box, j, w); } });
}
(function activarAnchosRes() {
  const golpe = (e) => {
    if (S.vista !== 'pres' || !e.target.closest) return null;
    const box = e.target.closest('.resm.a-pildoras'); if (!box) return null;
    for (const g of box.querySelectorAll('.globo')) { const r = g.getBoundingClientRect(); if (Math.abs(e.clientX - r.right) <= 4 && e.clientY >= r.top && e.clientY <= r.bottom) return { box, globo: g }; }
    const c = e.target.closest('th, td'); if (!c || !box.contains(c) || (c.colSpan > 1 && !c.matches('th.rt'))) return null;
    const r = c.getBoundingClientRect(); if (e.clientX < r.right - 6 || e.clientX > r.right + 1) return null;
    return c.matches('th.rt') ? { box, todas: true } : { box, j: c.cellIndex };
  };
  const columnas = (h) => {
    const n = resNCols(h.box), datos = Array.from({ length: n }, (_, i) => i + 1);
    if (h.todas) return datos;
    if (h.globo) { const rc = h.box.querySelector('th.rc2').getBoundingClientRect(); return h.globo.getBoundingClientRect().right > rc.left ? datos : [0]; } // el globo que llega a las columnas de datos las reescala; el de los meses, la columna de los meses
    return [h.j];
  };
  let d = null, raf = 0;
  window.addEventListener('pointermove', (e) => {
    if (d) {
      e.stopImmediatePropagation();
      const f = Math.max(0.1, (d.sum + e.clientX - d.x0) / d.sum);
      d.js.forEach((j, i) => { d.w[i] = Math.max(30, Math.round(d.w0[i] * f)); resPon(d.box, j, d.w[i]); });
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; dibujarGlobos(); });
      return;
    }
    const h = golpe(e); document.body.classList.toggle('ew', !!h); if (h) e.stopImmediatePropagation();
  }, true);
  window.addEventListener('pointerdown', (e) => {
    const h = golpe(e); if (!h) return;
    e.preventDefault(); e.stopImmediatePropagation();
    const js = columnas(h), w0 = js.map((j) => resAncho(h.box, j));
    d = { box: h.box, js, w0, w: [...w0], sum: w0.reduce((a, b) => a + b, 0) || 1, x0: e.clientX, moved: false };
    document.body.classList.add('ew');
  }, true);
  window.addEventListener('pointerup', () => {
    if (!d) return;
    const A = { ...leerAj(RES_AJ, {}) }, m = resModelo(d.box);
    d.js.forEach((j, i) => { if (Math.abs(d.w[i] - d.w0[i]) > 0.5) A[`${m}|${j}`] = d.w[i]; });
    guardarAj(RES_AJ, A); d = null; document.body.classList.remove('ew');
  }, true);
  window.addEventListener('dblclick', (e) => {
    const h = golpe(e); if (!h) return; e.preventDefault(); e.stopImmediatePropagation();
    const A = { ...leerAj(RES_AJ, {}) }, m = resModelo(h.box); Object.keys(A).filter((k) => k.startsWith(m + '|')).forEach((k) => delete A[k]);
    guardarAj(RES_AJ, A); render();
  }, true);
})();

// Tamaño único de todas las píldoras (Panel, tareas…): se ajusta arrastrando la esquina inferior derecha de cualquiera; se guarda con los datos (ajuste «pildora»)
function aplicarPildora(p) {
  p ||= leerAj('pildora', null); const st = document.documentElement.style;
  if (p && p.w && p.h) { st.setProperty('--pw', p.w + 'px'); st.setProperty('--ph', p.h + 'px'); } else { st.removeProperty('--pw'); st.removeProperty('--ph'); }
}
(function activarTamañoPildora() {
  const esquina = (e) => { const el = e.target.closest && e.target.closest('.dash-c, .tarea'); if (!el) return null; const r = el.getBoundingClientRect(); return e.clientX >= r.right - 16 && e.clientY >= r.bottom - 16 ? el : null; };
  let d = null, frenar = false;
  window.addEventListener('pointermove', (e) => {
    if (d) { e.stopImmediatePropagation(); d.p = { w: Math.max(120, Math.round(d.w0 + e.clientX - d.x0)), h: Math.max(48, Math.round(d.h0 + e.clientY - d.y0)) }; aplicarPildora(d.p); return; }
    document.body.classList.toggle('nwse', !!esquina(e));
  }, true);
  window.addEventListener('pointerdown', (e) => {
    const el = esquina(e); if (!el) return; const r = el.getBoundingClientRect();
    e.preventDefault(); e.stopImmediatePropagation(); d = { w0: r.width, h0: r.height, x0: e.clientX, y0: e.clientY, p: null }; document.body.classList.add('nwse');
  }, true);
  window.addEventListener('pointerup', () => { if (!d) return; const p = d.p; d = null; document.body.classList.remove('nwse'); if (p) { frenar = true; setTimeout(() => (frenar = false), 0); guardarAj('pildora', p); } }, true);
  window.addEventListener('click', (e) => { if (frenar || esquina(e)) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  window.addEventListener('dblclick', (e) => { if (!esquina(e)) return; e.preventDefault(); e.stopImmediatePropagation(); guardarAj('pildora', null); aplicarPildora(null); }, true);
})();
// Al repintar la pantalla (tras modificar una celda, un filtro…) se conserva dónde estabas: desplazamiento de la página y de las tablas, y la celda en que ibas a escribir
const claveVistaScroll = () => [S.vista, S.libro, S.modelo, S.empTab, S.ssTab, S.siiTab, S.siiF && S.siiF.ej, S.ctaSel, S.nomEj, S.nomMes, S.sel, S.empresa].join('|');
const idFoco = (el) => {
  if (!el || !el.closest) return null;
  const rov = el.closest('td[data-rov]'); if (rov) return ['rov', rov.dataset.rov];
  const td = el.closest('td[data-exk], td[data-c]');
  if (td) { const tr = td.closest('tr'), t = td.closest('table'); return td.dataset.exk ? ['exk', td.dataset.exk, td.dataset.exc] : ['c', t.classList.contains('sii') ? 'sii' : 'libro', [...t.rows].indexOf(tr), td.dataset.c]; }
  if (el.dataset && el.dataset.sscon) return ['ss', el.dataset.m, el.dataset.sscon];
  return null;
};
function capturaScroll() {
  const main = document.querySelector('.main');
  return { clave: claveVistaScroll(), y: window.scrollY, main: main ? main.scrollTop : 0, cajas: [...document.querySelectorAll('#app .scroll, #app .rcg')].map((e) => [e.scrollLeft, e.scrollTop]), foco: idFoco(document.activeElement) };
}
function restauraScroll(c) {
  if (!c || c.clave !== claveVistaScroll()) return; // si has cambiado de pantalla, empieza arriba como siempre
  const poner = () => {
    const main = document.querySelector('.main'); if (main) main.scrollTop = c.main;
    [...document.querySelectorAll('#app .scroll, #app .rcg')].forEach((e, i) => { if (c.cajas[i]) { e.scrollLeft = c.cajas[i][0]; e.scrollTop = c.cajas[i][1]; } });
    window.scrollTo(window.scrollX, c.y);
  };
  poner();
  const f = c.foco;
  if (f) {
    let el = null;
    if (f[0] === 'exk') el = document.querySelector(`td[data-exk="${CSS.escape(f[1])}"][data-exc="${f[2]}"]`);
    else if (f[0] === 'c') { const t = document.querySelector(f[1] === 'sii' ? 'table.sii' : 'table.libro'); const tr = t && t.rows[f[2]]; el = tr && tr.querySelector(`td[data-c="${CSS.escape(f[3])}"]`); }
    else if (f[0] === 'rov') el = document.querySelector(`td[data-rov="${CSS.escape(f[1])}"]`);
    else if (f[0] === 'ss') el = document.querySelector(`input[data-sscon="${f[2]}"][data-m="${f[1]}"]`);
    if (el) el.focus({ preventScroll: true });
  }
  requestAnimationFrame(poner);
}
function render() {
  const _sc = capturaScroll();
  if (estado.ajustes !== ajRef) { ajRef = estado.ajustes; cargarAjustes(); }
  if (S.vista === 'almacen') { S.vista = 'empresa'; S.empTab = 'alm'; } // enlaces antiguos al bloque Almacenamiento
  const emps = Object.keys(estado.empresas);
  if (!S.empresa || !estado.empresas[S.empresa]) S.empresa = emps[0] || '';
  const ops = S.empresa ? opcionesPeriodo(S.empresa) : [];
  if (S.empresa && !ops.some((o) => o[0] === S.sel)) S.sel = ops[0] ? ops[0][0] : '';
  const hayDatos = S.empresa && S.sel;
  const d = hayDatos ? datos() : null;
  let cuerpo;
  // Sin datos también se pinta el armazón (pestañas y formularios vacíos) con un aviso
  const vacio = { meses: [], ...procesar([]) };
  const sinDatos = '<div class="warn noprint">Todavía no hay datos: <a class="lnk" data-v="importar">importa los libros de IVA</a> y esta página se rellenará.</div>';
  if (S.vista === 'importar') cuerpo = tabsLibros(d ? d.avisos.length : 0) + vImportar().replace(/^<h2>[^<]*<\/h2>/, '');
  else if (S.vista === 'libros') cuerpo = (hayDatos ? '' : sinDatos) + vLibrosPag(d || vacio);
  else if (S.vista === 'panel') cuerpo = vPanel();
  else if (S.vista === 'empresa') cuerpo = vEmpresaPag();
  else if (S.vista === 'ss') cuerpo = vSeguridadSocial();
  else if (S.vista === 'sii') cuerpo = vSii();
  else if (S.vista === 'ctas') { const t = S.empTab; S.empTab = 'cta'; cuerpo = vEmpresaPag(); S.empTab = t; } // bloque propio: la misma pantalla de cuentas contables, sin las pestañas de Empresa
  else if (S.vista === 'almacen') cuerpo = vAlmacenamiento();
  else if (S.vista === 'admin') cuerpo = vAdmin();
  else if (S.vista === 'pres') cuerpo = vPresentaciones();
  else if (S.vista === 'inf') cuerpo = vInformativas();
  else if (S.vista === 'cfis') cuerpo = vConcFiscales();
  else if (S.vista === 'ccon') cuerpo = vConcContables();
  else if (S.vista === 'clab') cuerpo = vConcLaborales();
  else if (S.vista === 'plsii') cuerpo = vPlazosSii();
  else if (S.vista === 'estf') cuerpo = vEstFin();
  else if (S.vista === 'pagos') cuerpo = vPagosDom();
  else if (S.vista === 'archivos') cuerpo = vArchivos();
  else if (S.vista === 'tloc') cuerpo = vTribLocales();
  else if (S.vista === 'ivad') cuerpo = vIvaDiferido();
  else if (S.vista === 'tlocOLD') cuerpo = `<h2>Tributos Locales${S.empresa ? ' · ' + esc(S.empresa) : ''}</h2><div class="card cens-aeat"><p class="muted">Bloque creado. Dime qué quieres que lleve: IBI, IAE, plusvalía municipal, tasas, vehículos, calendario de pagos…</p></div>`;
  else if (S.vista === 'rmer') cuerpo = RM.vistaRegistral();
  else if (S.vista === 'ret') cuerpo = vRetenciones();
  else cuerpo = (hayDatos ? '' : sinDatos) + vAutoliqPag(d || vacio);
  // si el destino (OneDrive / servidor / Supabase) no responde, se avisa en todas las páginas
  if (estadoCarga.fallo) cuerpo = `<div class="warn noprint">No se pudieron leer los datos del destino: ${esc(estadoCarga.fallo)}. Revisa <a class="lnk" data-v="almacen">Empresa › Almacenamiento</a>; mientras tanto no se guardará nada para no pisar los datos del destino.</div>` + cuerpo;
  let grupo = '';
  // el servidor exige usuario y contraseña: hasta iniciar sesión no se enseña nada de la aplicación
  if (estadoCarga.login) { $('#app').innerHTML = vLogin(); enlazarLogin(); return; }
  const ses = AL.cfg.modo === 'local' || AL.cfg.modo === 'supabase' ? AL.sesion() : null;
  const modulo = moduloDe(S.vista); (S.lastV ||= {})[modulo] = S.vista; // la última pantalla de cada módulo, para volver a ella
  const logoTop = estado.empresas[S.empresa]?.logo; // el logo de la empresa sustituye al título; sin logo se ve «Contabilidad»
  $('#app').innerHTML = `<div class="top"><div class="tl">${logoTop ? `<span class="toplogo" data-v="panel" title="Ir al panel de la empresa" style="cursor:pointer"><img src="${logoTop}" alt="Logo"></span>` : ''}</div>
   <b class="toptit"><span>Gestión</span> Herogra</b>
   <div class="tr"><select id="selEmp">${emps.map((e) => `<option ${e === S.empresa ? 'selected' : ''}>${esc(e)}</option>`).join('')}</select>
   <select id="selPer">${ops.map(([v, t]) => `<option value="${v}" ${v === S.sel ? 'selected' : ''}>${t}</option>`).join('')}</select></div></div>
  <div class="modbar noprint">${MODULOS.map(([id, t]) => `<a data-modulo="${id}" class="${id === modulo ? 'on' : ''}">${t}</a>`).join('')}</div>
  <div class="wrap"><div class="nav">${NAV.filter(([id]) => MOD_BLOQUES[modulo].includes(id)).map(([id, t]) => {
    const on = S.vista === id || (id === 'libros' && S.vista === 'importar');
    return `<a data-v="${id}" class="${on ? 'on' : ''}">${t}${id === 'libros' && d && d.avisos.length ? `<span class="n">${d.avisos.length}</span>` : ''}</a>`;
  }).join('')}</div><div class="main ${S.vista !== ultimaVista ? 'anim' : ''}">${cuerpo}</div></div>
  ${ses ? `<div class="usrbox noprint"><span class="usr">${esc(ses.usuario)} · ${esc(ses.rol)}</span><button class="btn" id="salir">Salir</button></div>` : ''}
  <div class="ver noprint">Versión ${VERSION} · ${VERSION_FECHA}</div>`;
  ultimaVista = S.vista;
  document.title = S.empresa ? `Contabilidad · ${S.empresa}` : 'Contabilidad'; // título y icono de la pestaña: el logo de la empresa
  { let ic = document.querySelector('link[rel=icon]'); if (!ic) { ic = document.createElement('link'); ic.rel = 'icon'; document.head.appendChild(ic); } if (logoTop) ic.href = logoTop; }
  // alto de la cabecera del libro, para que la fila de filtros quede pegada justo debajo al desplazarse
  document.querySelectorAll('table.libro').forEach((t) => t.style.setProperty('--hl', t.rows[0].offsetHeight + 'px'));
  enlazar();
  aplicarAnchos();
  alinearTitulos();
  postRender();
  aplicarRol();
  restauraScroll(_sc);
}

// ---------- Inicio de sesión (servidor con usuarios) ----------
function vLogin() {
  return `<div class="login"><div class="card"><h2 style="margin-top:0">Contabilidad</h2>
    <div class="muted">Inicia sesión para acceder a los datos.</div>
    <label class="fld"><span>Usuario</span><input id="lgUsuario" autocomplete="username" autofocus></label>
    <label class="fld"><span>Contraseña</span><input id="lgClave" type="password" autocomplete="current-password"></label>
    <div class="bar"><button class="btn p" id="lgEntrar">Entrar</button><span class="muted" id="lgMsg">${esc(S.lgMsg || '')}</span></div>
    <div class="muted" style="margin-top:10px">Servidor: ${esc(AL.cfg.local.url)}</div></div></div>`;
}
function enlazarLogin() {
  const entrar = async () => {
    const msg = (t) => { $('#lgMsg').textContent = t; };
    try {
      await AL.loginLocal($('#lgUsuario').value.trim(), $('#lgClave').value);
      S.lgMsg = ''; await cargar(); S.empresa = ''; S.sel = ''; render();
    } catch (e) { msg(e.message); $('#lgClave').value = ''; }
  };
  $('#lgEntrar').onclick = entrar;
  $('#lgClave').onkeydown = (e) => { if (e.key === 'Enter') entrar(); };
  $('#lgUsuario').onkeydown = (e) => { if (e.key === 'Enter') $('#lgClave').focus(); };
}
// Con rol «consulta» se bloquean los controles que modifican datos (el servidor también lo impide)
function aplicarRol() {
  if (AL.puedeEscribir()) return;
  document.querySelectorAll('.main input, .main select, .main textarea').forEach((el) => {
    if (el.matches('[data-f], #resAnio, #resAsp, #nomEj, #nomMes, #ctaBuscar')) return;
    el.disabled = true;
  });
  document.querySelectorAll('.main button.btn').forEach((b) => { if (!b.matches('#imprimir, #ficheroAeat, #quitaFiltros, #alProbar')) b.disabled = true; });
}

function enlazar() {
  const A = $('#app');
  on_salir();
  { const rb = $('#resetAnchos'); if (rb) rb.onclick = () => { localStorage.removeItem('anchos-v1'); location.reload(); }; }
  function on_salir() { const b = $('#salir'); if (b) b.onclick = async () => { await AL.logoutLocal(); await cargar(); S.empresa = ''; S.sel = ''; render(); }; }
  A.querySelectorAll('[data-v]').forEach((e) => (e.onclick = () => { S.vista = e.dataset.v; S.cas = ''; render(); }));
  A.querySelectorAll('[data-lib]').forEach((e) => (e.onclick = () => { if (e.dataset.lib === 'I') S.vista = 'importar'; else { S.vista = 'libros'; S.libro = e.dataset.lib; } S.cod = ''; render(); }));
  const on = (id, ev, f) => { const e = $(id); if (e) e[ev] = f; };
  // Mayor contable en PDF (D365): se lee, se guarda por empresa y alimenta el resumen calculado de cada cuenta
  on('#mayorElegir', 'onclick', () => $('#mayorFile').click());
  on('#ctaEj', 'onchange', (ev) => { S.ctaEj = ev.target.value; render(); });
  on('#ctaAmb', 'onchange', (ev) => { S.ctaAmb = ev.target.value; render(); });
  on('#mayorFile', 'onchange', async (ev) => {
    if (!AL.puedeEscribir()) { toast('Tu rol solo permite consultar'); return; }
    let nuevos = 0, repetidos = 0, ficheros = 0;
    toast('Leyendo el mayor…');
    for (const f of ev.target.files) {
      try {
        const movs = leerMayorPdf(await paginasPdf(await abrirPdfDoc(f)));
        const sig = (/D365_([A-Z0-9]+)_/i.exec(f.name) || [])[1];
        const emp = sig && estado.empresas[sig.toUpperCase()] ? sig.toUpperCase() : S.empresa;
        if (!emp) { toast('Primero crea la empresa'); return; }
        const dest = ((estado.mayor ||= {})[emp] ||= {});
        for (const m of movs) {
          const k = [m.digitos, m.fecha, m.asiento, m.debe, m.haber, m.desc, m.n].join('|');
          if (dest[k]) repetidos++; else { dest[k] = { f: m.fecha, c: m.cuenta, d: m.debe, h: m.haber, a: m.asiento, t: m.desc, ce: m.centro }; nuevos++; }
        }
        const ej = movs.length ? movs[0].fecha.slice(0, 4) : '';
        copiaDoc({ empresa: emp, ej, tipo: 'CUENTAS', nombre: f.name }, f);
        ficheros++;
      } catch (e) { toast(`No se pudo leer ${f.name}: ${e.message}`); }
    }
    S.mayorMsg = `${nuevos} nuevos${repetidos ? `, ${repetidos} ya estaban` : ''} (${ficheros} PDF)`;
    await guardar(); render();
  });
  on('#mayorBorrar', 'onclick', async () => {
    if (!confirm(`Se quitarán de la aplicación los movimientos del mayor de ${S.empresa}. ¿Continuar?`)) return;
    { const man = Object.fromEntries(Object.entries(estado.mayor[S.empresa] || {}).filter(([, m]) => m.man)); if (Object.keys(man).length) estado.mayor[S.empresa] = man; else delete estado.mayor[S.empresa]; } S.mayorMsg = ''; await guardar(); render(); // los asientos metidos a mano se conservan
  });
  // Centros de coste de la empresa
  const ccLista = () => { const e = emp(); if (!e) { toast('Primero indica el código de la empresa'); return null; } return (e.centros ||= centrosPorDefecto(S.empresa)); };
  A.querySelectorAll('[data-cc]').forEach((i) => (i.onchange = async () => {
    const l = ccLista(); if (!l) { i.value = ''; return; }
    const [n, campo] = i.dataset.cc.split('|'); l[+n][campo] = campo === 'cod' ? i.value.trim().toUpperCase() : i.value.trim(); await guardar(); toast('Guardado');
  }));
  A.querySelectorAll('[data-ccdel]').forEach((b) => (b.onclick = async () => { const l = ccLista(); if (!l) return; l.splice(+b.dataset.ccdel, 1); await guardar(); render(); }));
  on('#ccAdd', 'onclick', async () => { const l = ccLista(); if (!l) return; l.push({ n: '', cod: '' }); await guardar(); render(); });
  on('#ccReset', 'onclick', async () => { const e = emp(); if (!e || !confirm('¿Volver a la lista original de centros de coste de esta empresa?')) return; delete e.centros; await guardar(); render(); });
  // Almacenamiento: destino de los datos y documentos
  A.querySelectorAll('[data-al-tab]').forEach((e) => (e.onclick = () => { S.alTab = e.dataset.alTab; render(); }));
  A.querySelectorAll('[data-almodo]').forEach((r) => (r.onchange = async () => {
    // al cambiar de destino se leen los datos del nuevo destino; lo que haya en el navegador no se toca ni se mezcla
    AL.cfg.modo = r.dataset.almodo; AL.guardarCfg(); S.alMsg = ''; S.empresa = ''; S.sel = '';
    if (AL.cfg.modo === 'local') { toast('Comprobando el servidor…'); await AL.arrancarLocal(8); } // lo arranca si no está en marcha
    await cargar(); render();
  }));
  A.querySelectorAll('[data-allocal]').forEach((i) => (i.onchange = async () => { AL.cfg.local[i.dataset.allocal] = i.value.trim(); AL.guardarCfg(); await cargar(); render(); }));
  A.querySelectorAll('[data-al]').forEach((i) => (i.onchange = () => { if (i.dataset.al !== 'pass') { AL.cfg.supabase[i.dataset.al] = i.value.trim(); AL.guardarCfg(); } }));
  const aviso = (m) => { S.alMsg = m; render(); };
  // Estado del servidor propio: se comprueba al abrir la pestaña y dice qué hacer si no responde
  const estSrv = $('#alEstadoSrv');
  if (estSrv) AL.pingLocal().then((p) => {
    if (p) { estSrv.className = 'ok'; estSrv.textContent = `✓ Servidor en marcha: guarda en la carpeta «${p.carpeta}»${p.login ? ' · pide usuario y contraseña' : ''}.`; return; }
    estSrv.className = 'warn';
    estSrv.innerHTML = `<b>✗ El servidor no responde en ${esc(AL.cfg.local.url)}.</b> Qué revisar:<br>1) <b>¿Está arrancado?</b> Abre la carpeta <b>servidor-local</b> y haz doble clic en <b>iniciar-servidor.bat</b>; la ventana negra debe quedarse abierta. (Necesita Node.js instalado.)<br>
      2) Si Chrome o Edge pregunta si permite <b>conectar con dispositivos de la red local</b>, elige <b>Permitir</b> (puedes cambiarlo en el candado de la barra de direcciones › Configuración del sitio).<br>
      3) La dirección debe ser <b>http://127.0.0.1:8787</b> si es tu equipo. Si es un servidor de IT, debe empezar por <b>https://</b> y IT tiene que permitir el origen <b>https://pablooliva78.github.io</b> (variable ORIGEN del servidor).<br>
      4) Para que <b>la propia aplicación lo arranque sola</b> al elegir esta opción, ejecuta una vez <b>registrar-arranque.bat</b> (la primera vez el navegador pregunta si permite abrir «wscript»: marca «permitir siempre»).<br>
      5) Después pulsa <b>Arrancar el servidor</b> o <b>Probar</b>.<div class="bar" style="margin-top:6px"><button class="btn p" id="alArrancar">Arrancar el servidor</button></div>`;
    const b = $('#alArrancar'); if (b) b.onclick = async () => { b.disabled = true; b.textContent = 'Arrancando…'; const ok = await AL.arrancarLocal(10); if (ok) { await cargar(); aviso('✓ Servidor en marcha'); } else { b.disabled = false; b.textContent = 'Arrancar el servidor'; toast('No se ha podido arrancar solo: usa iniciar-servidor.bat o registrar-arranque.bat'); } };
  }).catch((e) => { estSrv.className = 'warn'; estSrv.textContent = '✗ ' + e.message; });
  on('#alElegir', 'onclick', async () => { try { await AL.elegirCarpeta(); aviso('Carpeta elegida: ' + AL.cfg.carpeta); } catch (e) { if (e.name !== 'AbortError') aviso('✗ ' + e.message); } });
  on('#alReconectar', 'onclick', async () => { try { const ok = await AL.reconectarCarpeta(true); if (ok) { await cargar(); } aviso(ok ? 'Carpeta conectada' : '✗ No hay carpeta o no se dio el permiso'); } catch (e) { aviso('✗ ' + e.message); } });
  on('#alLogin', 'onclick', async () => { try { aviso(await AL.loginSupabase($('#alPass').value)); } catch (e) { aviso('✗ ' + e.message); } });
  on('#alSql', 'onclick', async () => { try { await navigator.clipboard.writeText(AL.SQL_SUPABASE); toast('SQL copiado'); } catch { toast('No se pudo copiar: ábrelo y cópialo a mano'); } });
  on('#alProbar', 'onclick', async () => { try { const m = await AL.probar(); if (estadoCarga.fallo) await cargar(); aviso('✓ ' + m); } catch (e) { aviso('✗ ' + e.message); } });
  // pasar al destino lo que haya guardado en este navegador (datos y PDF)
  on('#alMigrar', 'onclick', async () => {
    try {
      const loc = await estadoLocal();
      if (!loc) { aviso('✗ En este navegador no hay datos que pasar'); return; }
      if (!confirm('Se copiarán al destino los datos y los PDF de este navegador, sustituyendo los que haya allí. ¿Continuar?')) return;
      let n = 0;
      for (const [k, e] of Object.entries(loc.empresas || {})) for (const p of e.presentadas || []) {
        if (!p.pdf) continue; const b = await pdfLocal(p.pdf); if (!b) continue;
        await AL.guardarDoc(AL.rutaDoc({ empresa: k, ej: p.ej || (p.periodo || '').slice(-4), tipo: 'PRESENTADAS', nombre: p.pdfNombre || `${p.modelo}_${p.periodo}.pdf`.replace('/', '-') }), b); n++;
      }
      await AL.guardarEstadoRemoto(loc);
      await cargar();
      aviso(`✓ Datos y ${n} PDF copiados al destino. Ya puedes borrar los datos de este navegador.`);
    } catch (e) { aviso('✗ ' + e.message); }
  });
  on('#alBajar', 'onclick', async () => { await cargar(); aviso(estadoCarga.fallo ? '✗ ' + estadoCarga.fallo : '✓ Datos recargados desde el destino'); });
  on('#alBorrarLocal', 'onclick', async () => {
    if (!(await hayDatosEnNavegador())) { aviso('En este navegador no queda ningún dato guardado.'); return; }
    if (!confirm('Se borrarán TODOS los datos y PDF que este navegador tiene guardados (no los del destino). Asegúrate de haberlos pasado antes al destino. ¿Borrar?')) return;
    await borrarDatosDelNavegador(); aviso('✓ Datos de este navegador borrados');
  });
  // Nóminas: importar el Excel de costes salariales, elegir mes y copiar al 111
  on('#imprimir', 'onclick', () => print());
  on('#ficheroAeat', 'onclick', () => descargarFicheroAeat(S.modelo));
  on('#nomElegir', 'onclick', () => $('#nomFile').click());
  on('#asiCopiar', 'onclick', async () => { try { await navigator.clipboard.writeText(S.asientoNom || ''); toast('Asiento copiado: cuenta, centro de coste, descripción, debe y haber'); } catch { toast('No se pudo copiar'); } });
  const dn = $('#dropNom');
  if (dn) {
    dn.ondragover = (ev) => { ev.preventDefault(); dn.classList.add('over'); };
    dn.ondragleave = () => dn.classList.remove('over');
    dn.ondrop = (ev) => { ev.preventDefault(); dn.classList.remove('over'); const fs = [...ev.dataTransfer.files].filter((f) => /\.(xlsx|json)$/i.test(f.name)); if (!fs.length) { toast('Solo se admiten archivos Excel (.xlsx) o .json'); return; } importarNominas(fs); };
  }
  on('#nomFile', 'onchange', (ev) => importarNominas([...ev.target.files]));
  async function importarNominas(files) { files = PF(files);
    if (!AL.puedeEscribir()) { toast('Tu rol solo permite consultar'); return; }
    let hojas = 0, archivos = 0, ult = null;
    for (const f of files) {
      try {
        const awaitedText = /\.json$/i.test(f.name) ? await f.text() : '';
        // .json: nóminas sacadas de ContaGestión ({nominas: [...]}); se guardan igual que las del Excel
        const rs = /\.json$/i.test(f.name) ? (() => { const o = JSON.parse(awaitedText); return Array.isArray(o) ? o : (o.nominas || []); })() : leerNominas(await leerXlsxHojas(await f.arrayBuffer()), f.name);
        for (const x of rs) { (estado.nominas ||= {})[clave(x)] = x; hojas++; ult = x; }
        if (rs.length && !/\.json$/i.test(f.name)) copiaDoc({ empresa: 'GRUPO', ej: rs[0].ej, tipo: 'NOMINAS', nombre: f.name }, f);
        archivos++;
      } catch (err) { toast(`No se pudo leer ${f.name}: ${err.message}`); }
    }
    if (ult) { S.nomEj = ult.ej; S.nomMes = ult.mes; }
    await guardar(); render(); toast(`${hojas} hojas de empresa leídas de ${archivos} archivo${archivos === 1 ? '' : 's'}`);
  }
  on('#nomEj', 'onchange', (ev) => { S.nomEj = +ev.target.value; render(); });
  on('#nomMes', 'onchange', (ev) => { S.nomMes = +ev.target.value; render(); });
  on('#nom111', 'onclick', async (ev) => {
    const r = (estado.nominas || {})[ev.target.dataset.nclave]; if (!r) return;
    const k = `${S.empresa}|${r.ej}-${String(r.mes).padStart(2, '0')}`;
    const x = ((estado.extras[k] ||= {}).man ||= {});
    x['02'] = tot(r, 'base') || 0; x['03'] = tot(r, 'irpf') || 0;
    await guardar(); toast(`Copiado al modelo 111 de ${MESES[r.mes - 1]} ${r.ej}`);
  });
  // Libros agregados SII
  A.querySelectorAll('[data-sii]').forEach((e) => (e.onclick = () => { S.siiTab = e.dataset.sii; render(); }));
  A.querySelectorAll('[data-ctap]').forEach((e) => (e.onclick = () => { S.ctaSel = e.dataset.ctap; render(); }));
  // divisor móvil entre el extracto y el resumen: se arrastra a la izquierda para que el resumen ocupe el hueco; se recuerda con los datos
  { const sp = A.querySelector('.ctasplit'), dv = A.querySelector('.ctasdiv'), g = leerAj('ctas-split', null);
    if (sp && g) sp.style.setProperty('--izq', g + 'px');
    if (sp && dv) dv.onpointerdown = (ev) => {
      ev.preventDefault(); dv.setPointerCapture(ev.pointerId);
      const x0 = ev.clientX, w0 = A.querySelector('.ctasext').getBoundingClientRect().width, total = sp.getBoundingClientRect().width;
      document.body.classList.add('ew');
      dv.onpointermove = (m) => { const w = Math.min(total - 120, Math.max(120, Math.round(w0 + m.clientX - x0))); sp.style.setProperty('--izq', w + 'px'); };
      dv.onpointerup = () => { document.body.classList.remove('ew'); dv.onpointermove = dv.onpointerup = null; guardarAj('ctas-split', Math.round(A.querySelector('.ctasext').getBoundingClientRect().width)); };
    };
  }
  on('#ssConEj', 'onchange', (ev) => { S.ssConEj = ev.target.value; render(); });
  if ($('#dropFundae')) {
    const ejF = () => +($('#ssConEj') || {}).value || new Date().getFullYear(), dz = $('#dropFundae');
    on('#fundaeElegir', 'onclick', () => $('#fundaeFile').click());
    on('#fundaeFile', 'onchange', (ev) => subirFundae(S.empresa, ejF(), [...ev.target.files]));
    on('#fundaeLeer', 'onclick', () => leerCarpetaFundae(S.empresa, ejF(), true));
    dz.ondragover = (ev) => { ev.preventDefault(); dz.classList.add('over'); };
    dz.ondragleave = () => dz.classList.remove('over');
    dz.ondrop = (ev) => { ev.preventDefault(); dz.classList.remove('over'); subirFundae(S.empresa, ejF(), [...ev.dataTransfer.files].filter((f) => /\.xls$/i.test(f.name))); };
  }
  on('#asiITCopiar', 'onclick', async () => { try { await navigator.clipboard.writeText(S.asientoIT || ''); toast('Asiento de la IT copiado: mes, cuenta, descripción, debe y haber'); } catch { toast('No se pudo copiar'); } });
  A.querySelectorAll('[data-sscon]').forEach((i) => (i.onchange = async () => {
    const t = i.value.trim(), n = t === '' ? null : parseFloat(t.replace(/\./g, '').replace(',', '.'));
    if (n !== null && Number.isNaN(n)) { toast('Importe no válido'); render(); return; }
    const x = (((estado.empresas[S.empresa] ||= {}).ssConc ||= {})[i.dataset.m] ||= {});
    if (n === null) delete x[i.dataset.sscon]; else x[i.dataset.sscon] = n;
    await guardar(); render();
  }));
  A.querySelectorAll('td[data-exk]').forEach((td) => {
    let ant = '';
    td.onfocus = () => { ant = td.textContent; };
    td.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); td.blur(); } else if (ev.key === 'Escape') { td.textContent = ant; td.blur(); } };
    td.onblur = async () => {
      const t = td.textContent.trim(); if (t === ant.trim()) return;
      const m = ((estado.mayor || {})[S.empresa] || {})[td.dataset.exk]; if (!m) return;
      const c = td.dataset.exc;
      if (c === 'f') {
        const f = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(t), iso = f ? `${f[3]}-${f[2].padStart(2, '0')}-${f[1].padStart(2, '0')}` : /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : '';
        if (!iso) { toast('Fecha no válida: usa dd/mm/aaaa'); td.textContent = ant; return; }
        m.f = iso;
      } else if (c === 'a') m.a = t;
      else if (c === 't') m.t = t;
      else { const n = t === '' ? 0 : parseFloat(t.replace(/\./g, '').replace(',', '.')); if (Number.isNaN(n)) { toast('Importe no válido'); td.textContent = ant; return; } m[c] = Math.round(n * 100) / 100; }
      (m.ed ||= {})[c] = true;
      await guardar(); render(); toast('Corregido');
    };
  });
  on('#ctaCopiar', 'onclick', async () => {
    const e = estado.empresas[S.empresa], src = S.ctaSel, cfg = (e.resumen || {})[src] || [];
    if (!cfg.some((c) => c && c.tipo)) { toast('Esta cuenta aún no tiene columnas en su resumen'); return; }
    const destinos = [...CUENTAS_D365, ...(e.ctasExtra || [])].map((x) => x.c).filter((c) => c !== src && !((e.resumen || {})[c] || []).some((k) => k && k.tipo));
    if (!destinos.length) { toast('Todas las demás cuentas ya tienen resumen'); return; }
    if (!confirm(`Se copiará el resumen de ${normCuenta(src)} (columnas, siglas, tipos y fórmulas) a ${destinos.length} cuentas que aún no tienen resumen. Las que ya tienen no se tocan. ¿Continuar?`)) return;
    const clon = (o) => JSON.parse(JSON.stringify(o));
    for (const c of destinos) {
      (e.resumen ||= {})[c] = clon(cfg);
      if ((e.resumenPer || {})[src]) (e.resumenPer ||= {})[c] = e.resumenPer[src];
      if ((e.resumenDesfase || {})[src] !== undefined) (e.resumenDesfase ||= {})[c] = e.resumenDesfase[src];
    }
    await guardar(); render(); toast(`Resumen copiado a ${destinos.length} cuentas`);
  });
  const ajustaAnchoTabla = (t) => { t.style.width = [...t.querySelectorAll('colgroup col')].reduce((s, c) => s + (parseFloat(c.style.width) || 0), 0) + 'px'; };
  A.querySelectorAll('table.rcres, table.rsz.libro').forEach(ajustaAnchoTabla);
  const ligaRcres = (raiz) => raiz.querySelectorAll('.rcres .rzc').forEach((h) => (h.onpointerdown = (ev) => {
    ev.preventDefault(); h.setPointerCapture(ev.pointerId);
    const th = h.parentElement, tabla = th.closest('table'), j = h.dataset.rcz, cuenta = tabla.dataset.rck || tabla.dataset.rcc || S.ctaSel;
    const sel = j === 'p' ? 'col:first-child' : `col[data-rcw="${cuenta}|${j}"]`;
    const col = tabla.querySelector('colgroup ' + sel) || tabla.querySelector('colgroup col:first-child');
    const x0 = ev.clientX, w0 = th.getBoundingClientRect().width;
    document.body.classList.add('ew');
    h.onpointermove = (e2) => { const w = Math.max(40, Math.round(w0 + e2.clientX - x0)); tabla.querySelectorAll('colgroup ' + sel).forEach((c) => (c.style.width = w + 'px')); ajustaAnchoTabla(tabla); if (!tabla.dataset.rck) A.querySelectorAll(tabla.dataset.rcc ? `.rcres[data-rcc="${tabla.dataset.rcc}"]` : '.rcres:not([data-rck])').forEach((t) => { t.querySelectorAll('colgroup ' + sel).forEach((c) => (c.style.width = w + 'px')); ajustaAnchoTabla(t); }); };
    h.onpointerup = () => { document.body.classList.remove('ew'); h.onpointermove = h.onpointerup = null; const g = rcAnchos(), w = Math.round(th.getBoundingClientRect().width); g[cuenta + '|' + j] = w; guardarAj('anchos-rc', g); };
  }));
  ligaRcres(A);
  A.querySelectorAll('td[data-rov]').forEach((td) => {
    let ant = '';
    td.onfocus = () => { ant = td.textContent; };
    td.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); td.blur(); } else if (ev.key === 'Escape') { td.textContent = ant; td.blur(); } };
    td.onblur = async () => {
      const t = td.textContent.trim(); if (t === ant.trim()) return;
      const e = emp(); if (!e) return;
      const [c, clave, i] = td.dataset.rov.split('|'), o = ((e.resumenOv ||= {})[c] ||= {}), mm = (o[clave] ||= {});
      if (t === '' || t === '–' || t === '-') delete mm[i];
      else { const n = parseFloat(t.replace(/\./g, '').replace(',', '.')); if (Number.isNaN(n)) { toast('Importe no válido'); td.textContent = ant; return; } mm[i] = Math.round(n * 100) / 100; }
      if (!Object.keys(mm).length) delete o[clave];
      if (!Object.keys(o).length) delete e.resumenOv[c];
      await guardar(); render();
    };
  });
  A.querySelectorAll('[data-rovreset]').forEach((b) => (b.onclick = async () => { const e = emp(); if (!e || !e.resumenOv) return; if (!confirm('Se descartarán los importes escritos a mano en el resumen de esta cuenta y volverán los valores calculados. ¿Continuar?')) return; delete e.resumenOv[b.dataset.rovreset]; await guardar(); render(); toast('Valores calculados restaurados'); }));
  on('#movJsonElegir', 'onclick', () => $('#movJson').click());
  on('#movJson', 'onchange', async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const o = JSON.parse(await f.text()), movs = Array.isArray(o) ? o : (o.movs || []), emp = (!Array.isArray(o) && o.empresa && estado.empresas[o.empresa]) ? o.empresa : S.empresa;
      if (!emp) { toast('Primero elige la empresa'); return; }
      const dest = ((estado.mayor ||= {})[emp] ||= {}); let nuevos = 0, repes = 0;
      // las cuentas del archivo sustituyen a lo que ya había importado de ContaGestión de esas mismas cuentas (no se tocan los asientos manuales ni los del PDF de D365)
      const ctasArch = new Set(movs.map((x) => normCuenta(x.c)));
      for (const k of Object.keys(dest)) if (k.startsWith('CG|') && ctasArch.has(dest[k].c)) { delete dest[k]; repes++; }
      movs.forEach((x, i) => { const k = ['CG', x.f, x.a, x.d, x.h, x.t, x.c, i].join('|'); dest[k] = { f: x.f, c: normCuenta(x.c), d: +x.d || 0, h: +x.h || 0, a: x.a || '', t: x.t || '', ce: x.ce || '' }; nuevos++; });
      await guardar(); render(); toast(`${nuevos} movimientos importados en ${emp}${repes ? ` (sustituyen a ${repes} que ya había)` : ''}`);
    } catch (e) { toast('No se pudo leer el archivo: ' + e.message); }
  });
  A.querySelectorAll('[data-excomp]').forEach((c) => (c.onchange = async () => {
    const r = ((estado.empresas[S.empresa].ctaRev ||= {})[S.ctaSel] ||= { balance: null, marks: {} }), k = c.dataset.excomp;
    if (c.checked) r.marks[k] = c.dataset.cv; else delete r.marks[k];
    await guardar(); render();
  }));
  on('#ctaBal', 'onchange', async (ev) => {
    const r = ((estado.empresas[S.empresa].ctaRev ||= {})[S.ctaSel] ||= { balance: null, marks: {} }), t = ev.target.value.trim();
    r.balance = t === '' ? null : (parseFloat(t.replace(/\./g, '').replace(',', '.')) || 0);
    await guardar(); render();
  });
  on('#exAdd', 'onclick', async () => {
    const f = $('#exF').value, num = (s) => parseFloat(String(s).trim().replace(/\./g, '').replace(',', '.')) || 0;
    const d = num($('#exD').value), h = num($('#exH').value);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f)) { toast('Pon la fecha del asiento'); return; }
    if (!d && !h) { toast('Pon un importe en el debe o en el haber'); return; }
    ((estado.mayor ||= {})[S.empresa] ||= {})[`M|${Date.now()}|${Math.random().toString(36).slice(2, 6)}`] = { f, c: normCuenta(S.ctaSel), d, h, a: $('#exA').value.trim(), t: $('#exT').value.trim(), ce: '', man: 1 };
    await guardar(); render(); toast('Asiento añadido');
  });
  A.querySelectorAll('[data-exdel]').forEach((b) => (b.onclick = async () => { if (!confirm('¿Quitar este asiento manual?')) return; delete estado.mayor[S.empresa][b.dataset.exdel]; await guardar(); render(); }));
  { const a = $('#preEj'), b = $('#prePer'); if (a) a.onchange = () => { S.pre.ej = a.value; S.pre.k = ''; render(); }; if (b) b.onchange = () => { S.pre.per = b.value; S.pre.k = ''; render(); };
    A.querySelectorAll('tr[data-pre]').forEach((tr) => (tr.onclick = () => { S.pre.k = S.pre.k === tr.dataset.pre ? '' : tr.dataset.pre; render(); })); }
  const siiRe = (k, v) => { (S.siiF ||= { ej: '', per: '', q: '', est: '' })[k] = v; if (k === 'ej') S.siiF.per = ''; render(); };
  on('#siiEj', 'onchange', (ev) => siiRe('ej', ev.target.value));
  on('#siiPer', 'onchange', (ev) => siiRe('per', ev.target.value));
  on('#siiEst', 'onchange', (ev) => siiRe('est', ev.target.value));
  const bq = $('#siiQ'); if (bq) bq.oninput = (ev) => { const p = ev.target.selectionStart; (S.siiF ||= {}).q = ev.target.value; render(); const n = $('#siiQ'); n.focus(); try { n.setSelectionRange(p, p); } catch {} };
  on('#siiElegir', 'onclick', () => $('#siiFile').click());
  on('#siiFile', 'onchange', (ev) => importarSii([...ev.target.files]));
  const dsi = $('#dropSii');
  if (dsi) {
    dsi.ondragover = (ev) => { ev.preventDefault(); dsi.classList.add('over'); };
    dsi.ondragleave = () => dsi.classList.remove('over');
    dsi.ondrop = (ev) => { ev.preventDefault(); dsi.classList.remove('over'); importarSii([...ev.dataTransfer.files]); };
  }
  // ancho de columnas del libro SII
  A.querySelectorAll('[data-sz]').forEach((h) => (h.onpointerdown = (e) => {
    e.preventDefault(); e.stopPropagation();
    const tb = h.closest('table'), j = +h.dataset.sz, col = tb.querySelectorAll('col')[j], nombre = h.parentElement.getAttribute('title'), x0 = e.clientX, w0 = col.offsetWidth, tw0 = tb.offsetWidth;
    h.setPointerCapture(e.pointerId);
    h.onpointermove = (m) => { const w = Math.max(40, w0 + m.clientX - x0); col.style.width = w + 'px'; tb.style.width = (tw0 + w - w0) + 'px'; cwSii[nombre] = w; };
    h.onpointerup = () => { h.onpointermove = h.onpointerup = null; guardarAj('cw-sii-v1', cwSii); };
  }));
  // edición de celdas del libro SII: Intro acepta, Esc deshace; se guarda al salir de la celda
  const ts = A.querySelector('table.sii');
  if (ts) {
    ts.addEventListener('keydown', (ev) => { const td = ev.target.closest && ev.target.closest('td[data-c]'); if (!td) return; if (ev.key === 'Enter') { ev.preventDefault(); td.blur(); } else if (ev.key === 'Escape') { td.textContent = td.dataset.orig ?? td.textContent; td.blur(); } });
    ts.addEventListener('focusin', (ev) => { const td = ev.target.closest && ev.target.closest('td[data-c]'); if (td) td.dataset.orig = td.textContent; });
    ts.addEventListener('focusout', async (ev) => {
      const td = ev.target.closest && ev.target.closest('td[data-c]'); if (!td || td.textContent === td.dataset.orig) return;
      if (!AL.puedeEscribir()) { td.textContent = td.dataset.orig; toast('Tu rol solo permite consultar'); return; }
      const r = siiVista[+td.closest('tr').dataset.n], c = td.dataset.c, txt = td.textContent.trim();
      if (!r) { td.textContent = td.dataset.orig; return; }
      let v = txt;
      if (/base|cuota|importe|tipo impositivo|recargo|deducible/i.test(c) && txt !== '') { const n = parseFloat(txt.replace(/\./g, '').replace(',', '.')); if (!Number.isFinite(n)) { td.textContent = td.dataset.orig; toast('Escribe un número (p. ej. 1.234,56)'); return; } v = Math.round(n * 100) / 100; }
      else if (/^fecha/i.test(c) && txt !== '') { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(.*)$/.exec(txt); if (m) v = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}${m[4]}`; }
      r.raw = r.raw || {}; if (v === '') delete r.raw[c]; else r.raw[c] = v;
      r.ed = { ...(r.ed || {}), [c]: true };
      recalcular(r, S.siiTab);
      const sc = A.querySelector('.scroll:last-of-type') || A.querySelector('.scroll'), tops = [...A.querySelectorAll('.scroll')].map((x) => [x.scrollTop, x.scrollLeft]);
      await guardar(); render();
      $('#app').querySelectorAll('.scroll').forEach((x, i) => { if (tops[i]) { x.scrollTop = tops[i][0]; x.scrollLeft = tops[i][1]; } });
      toast('Guardado');
    });
  }
  A.querySelectorAll('[data-siidel]').forEach((b) => (b.onclick = async () => {
    if (!AL.puedeEscribir()) { toast('Tu rol solo permite consultar'); return; }
    if (!confirm('¿Quitar este libro del SII cargado?')) return;
    delete estado.sii[b.dataset.siidel]; await guardar(); render();
  }));
  async function importarSii(files) { files = PF(files);
    if (!AL.puedeEscribir()) { toast('Tu rol solo permite consultar'); return; }
    let ok = 0, ult = '';
    for (const f of files) {
      try {
        let r = null;
        if (/\.csv$/i.test(f.name)) {
          const buf = await f.arrayBuffer();
          let t = new TextDecoder('utf-8').decode(buf);
          if (t.includes('�')) t = new TextDecoder('windows-1252').decode(buf); // la sede suele dar el CSV en ANSI
          r = leerSII(leerCsv(t));
        } else for (const h of await leerXlsxHojas(await f.arrayBuffer())) { r = leerSII(h.filas); if (r) break; }
        if (!r) { toast(`${f.name}: no parece un libro del SII (faltan las columnas Nº Serie + Nº Factura, Ejercicio y Periodo)`); continue; }
        (estado.sii ||= {})[`${S.empresa}|${r.sentido}|${f.name}`] = { empresa: S.empresa, sentido: r.sentido, archivo: f.name, registros: r.registros, cols: r.cols };
        const ej = r.registros.find((x) => x.ej)?.ej;
        copiaDoc({ empresa: S.empresa, ej, tipo: 'SII', nombre: f.name }, f);
        ok++; ult = r.sentido;
      } catch (err) { toast(`No se pudo leer ${f.name}: ${err.message}`); }
    }
    if (ok) { S.siiTab = ult; await guardar(); render(); toast(`${ok} libro${ok === 1 ? '' : 's'} del SII importado${ok === 1 ? '' : 's'}`); }
  }
  A.querySelectorAll('[data-ss]').forEach((e) => (e.onclick = () => { S.ssTab = e.dataset.ss; render(); }));
  A.querySelectorAll('[data-emp]').forEach((e) => (e.onclick = async () => { S.empTab = e.dataset.emp; if (S.empTab === 'usr') await cargarUsuarios(); render(); }));
  // Usuarios y roles (solo administrador, en el servidor)
  const usrOk = async (t) => { S.usrOk = t; await cargarUsuarios(); S.usrOk = t; render(); };
  A.querySelectorAll('[data-usredit]').forEach((b) => (b.onclick = () => { const [n, r] = b.dataset.usredit.split('|'); $('#usrNombre').value = n; $('#usrRol').value = r; $('#usrClave').focus(); }));
  A.querySelectorAll('[data-usrdel]').forEach((b) => (b.onclick = async () => {
    if (!confirm(`¿Quitar al usuario ${b.dataset.usrdel}? Dejará de poder entrar.`)) return;
    try { await AL.borrarUsuarioLocal(b.dataset.usrdel); await usrOk('Usuario quitado'); } catch (e) { S.usrMsg = e.message; render(); }
  }));
  on('#usrGuardar', 'onclick', async () => {
    try { await AL.guardarUsuarioLocal({ usuario: $('#usrNombre').value.trim(), rol: $('#usrRol').value, clave: $('#usrClave').value }); await usrOk('Usuario guardado'); }
    catch (e) { $('#usrMsg').textContent = e.message; }
  });
  // activar / desactivar un usuario (sin borrarlo)
  A.querySelectorAll('[data-usract]').forEach((b) => (b.onclick = async () => {
    const [n, activo, rol] = b.dataset.usract.split('|');
    try { await AL.guardarUsuarioLocal({ usuario: n, rol, activo: activo === '1' }); await usrOk(activo === '1' ? 'Usuario activado' : 'Usuario desactivado'); } catch (e) { S.usrMsg = e.message; render(); }
  }));
  // roles propios
  on('#rolGuardar', 'onclick', async () => {
    try { await AL.guardarRolLocal({ rol: $('#rolNombre').value.trim(), descripcion: $('#rolDesc').value.trim(), escribir: $('#rolEscribir').checked, usuarios: $('#rolAdmin').checked }); await usrOk('Rol creado'); }
    catch (e) { $('#rolMsg').textContent = e.message; }
  });
  A.querySelectorAll('[data-roldel]').forEach((b) => (b.onclick = async () => {
    if (!confirm(`¿Quitar el rol ${b.dataset.roldel}?`)) return;
    try { await AL.borrarRolLocal(b.dataset.roldel); await usrOk('Rol quitado'); } catch (e) { S.usrMsg = e.message; render(); }
  }));
  // primer administrador (el servidor aún no tiene usuarios)
  on('#paCrear', 'onclick', async () => {
    const msg = (t) => { $('#paMsg').textContent = t; }, c = $('#paClave').value;
    if (c !== $('#paClave2').value) return msg('Las contraseñas no coinciden.');
    try { await AL.primerAdminLocal($('#paUsuario').value.trim(), c); await cargar(); await cargarUsuarios(); render(); toast('Administrador creado: ya has iniciado sesión'); }
    catch (e) { msg(e.message); }
  });
  A.querySelectorAll('[data-mod]').forEach((e) => (e.onclick = () => { S.modelo = e.dataset.mod; S.cas = ''; render(); }));
  A.querySelectorAll('[data-cod]').forEach((e) => (e.onclick = () => { S.cod = S.cod === e.dataset.cod ? '' : e.dataset.cod; render(); }));
  A.querySelectorAll('[data-cas]').forEach((e) => (e.onclick = () => { S.cas = S.cas === e.dataset.cas ? '' : e.dataset.cas; render(); }));
  on('#selEmp', 'onchange', (e) => { S.empresa = e.target.value; S.sel = ''; S.vista = 'panel'; render(); }); // al elegir una empresa se ve su panel
  A.querySelectorAll('[data-go]').forEach((el) => (el.onclick = () => {
    const [v, k, val] = el.dataset.go.split('|'); S.vista = v; S.cas = '';
    if (k === 'ssTab') S.ssTab = val; else if (k === 'siiTab') S.siiTab = val; else if (k === 'ctaSel') S.ctaSel = val; else if (k === 'modelo') S.modelo = val; else if (k === 'presTab') S.presTab = val;
    render();
  }));
  A.querySelectorAll('[data-tarea]').forEach((c) => (c.onchange = async () => { const [id, ym] = c.dataset.tarea.split('|'), e = estado.empresas[S.empresa]; if (!e) return; (((e.tareasMes ||= {})[ym]) ||= {})[id] = c.checked; await guardar(); render(); }));
  on('#selPer', 'onchange', (e) => { S.sel = e.target.value; render(); });
  A.querySelectorAll('[data-rz]').forEach((h) => (h.onpointerdown = (e) => {
    e.preventDefault(); e.stopPropagation();
    const i = +h.dataset.rz, col = h.closest('table').querySelectorAll('col')[i], x0 = e.clientX, w0 = col.offsetWidth || CW[i];
    h.setPointerCapture(e.pointerId);
    h.onpointermove = (m) => { const w = Math.max(40, w0 + m.clientX - x0); col.style.width = w + 'px'; S.cw[i] = w; ajustaAnchoTabla(col.closest('table')); };
    h.onpointerup = () => { h.onpointermove = h.onpointerup = null; guardarAj('cw-libro', S.cw); };
  }));
  on('#quitaFiltros', 'onclick', () => { S.f = nuevoF(); render(); });
  // Libros (emitidas / recibidas): todas las celdas se pueden editar; se guarda al salir de la celda (Intro = aceptar, Esc = deshacer)
  const tl = A.querySelector('table.libro');
  if (tl) {
    tl.addEventListener('keydown', (ev) => {
      const td = ev.target.closest && ev.target.closest('td[data-c]'); if (!td) return;
      if (ev.key === 'Enter') { ev.preventDefault(); td.blur(); }
      else if (ev.key === 'Escape') { td.textContent = td.dataset.orig ?? td.textContent; td.blur(); }
    });
    tl.addEventListener('change', async (ev) => {
      const se = ev.target.closest && ev.target.closest('select[data-exen]'); if (!se) return;
      const tr = se.closest('tr'), ln = ((estado.lotes[tr.dataset.k] || {}).lineas || []).find((x) => String(x.reg) === tr.dataset.reg);
      if (!AL.puedeEscribir()) { toast('Tu rol solo permite consultar'); render(); return; }
      if (!ln) { toast('No se encuentra la línea'); render(); return; }
      ln.exen = se.value; ln.ed = { ...(ln.ed || {}), exen: true };
      const sc = A.querySelector('.scroll'), top = sc ? sc.scrollTop : 0, izq = sc ? sc.scrollLeft : 0;
      await guardar(); render();
      const nuevo = $('#app .scroll'); if (nuevo) { nuevo.scrollTop = top; nuevo.scrollLeft = izq; }
      toast('Guardado');
    });
    tl.addEventListener('focusin', (ev) => { const td = ev.target.closest && ev.target.closest('td[data-c]'); if (td) td.dataset.orig = td.textContent; });
    tl.addEventListener('focusout', async (ev) => {
      const td = ev.target.closest && ev.target.closest('td[data-c]'); if (!td || td.textContent === td.dataset.orig) return;
      const tr = td.closest('tr'), campo = td.dataset.c, txt = td.textContent.trim();
      if (!AL.puedeEscribir()) { td.textContent = td.dataset.orig; toast('Tu rol solo permite consultar'); return; }
      const ln = ((estado.lotes[tr.dataset.k] || {}).lineas || []).find((x) => String(x.reg) === tr.dataset.reg);
      if (!ln) { td.textContent = td.dataset.orig; toast('No se encuentra la línea'); return; }
      let v = txt;
      if (['base', 'pct', 'cuota'].includes(campo)) { v = parseFloat(txt.replace(/\./g, '').replace(',', '.')); if (!Number.isFinite(v)) { td.textContent = td.dataset.orig; toast('Escribe un número (p. ej. 1.234,56)'); return; } v = Math.round(v * 100) / 100; }
      else if (campo === 'pais') v = txt.toUpperCase().slice(0, 2);
      else if (campo === 'exen') { v = txt.toUpperCase(); if (v && !CAUSAS_EXENCION[v]) { td.textContent = td.dataset.orig; toast('Causa de exención: E1, E2, E3, E4, E5 o E6 (o vacío)'); return; } }
      else if (campo === 'fecha' || campo === 'fechaFac') { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(txt); if (!m) { td.textContent = td.dataset.orig; toast('La fecha debe ser dd/mm/aaaa'); return; } v = `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; }
      else if (campo === 'cod') v = txt.toUpperCase();
      ln[campo] = v; ln.ed = { ...(ln.ed || {}), [campo]: true };
      const sc = A.querySelector('.scroll'), top = sc ? sc.scrollTop : 0, izq = sc ? sc.scrollLeft : 0;
      await guardar(); render();
      const nuevo = $('#app .scroll'); if (nuevo) { nuevo.scrollTop = top; nuevo.scrollLeft = izq; }
      toast('Guardado');
    });
  }
  A.querySelectorAll('[data-f]').forEach((i) => (i.oninput = (e) => {
    const k = e.target.dataset.f, p = e.target.selectionStart;
    S.f[k] = e.target.value; render();
    const n = A.querySelector(`[data-f="${k}"]`); n.focus(); try { n.setSelectionRange(p, p); } catch {}
  }));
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
  A.querySelectorAll('[data-st]').forEach((e) => (e[e.type === 'date' ? 'onblur' : 'onchange'] = async () => { // las fechas se guardan al salir del campo: si no, al escribir el año se recargaba la pantalla tras el primer dígito
    const st = e.dataset.st, k = e.dataset.k;
    if (e.type === 'date' && st === 'emp' && (estado.empresas[S.empresa]?.[k] || '') === e.value.trim()) return;
    if (st === 'emp' && !estado.empresas[S.empresa]) { toast('Primero indica el código de la empresa'); render(); return; }
    if (st === 'emp') {
      estado.empresas[S.empresa][k] = e.value.trim();
    } else {
      const x = extra(); (x[st] ||= {});
      x[st][k] = e.type === 'checkbox' ? e.checked : st === 'man'
        ? (e.value.trim() === '' ? undefined : parseFloat(e.value.replace(/\./g, '').replace(',', '.')) || 0) : e.value;
    }
    await guardar(); render(); toast('Guardado');
  }));
  // cuentas contables: marcar con check, buscar, añadir propias
  const emp = () => estado.empresas[S.empresa];
  const cuenta = (lab) => lab.querySelector('input').dataset.cta;
  const recuenta = () => {
    const e = emp(); if (!e) return;
    const t = $('#ctaTotal'); if (t) t.textContent = Object.keys(e.ctas || {}).length;
    A.querySelectorAll('[data-gcount]').forEach((s) => { const g = s.closest('details'); s.textContent = g.querySelectorAll('input:checked').length; });
  };
  const marca = async (inp, v) => {
    const e = emp(); if (!e) { toast('Primero indica el código de la empresa'); inp.checked = false; return; }
    e.ctas ||= {}; if (v) e.ctas[inp.dataset.cta] = 1; else delete e.ctas[inp.dataset.cta];
  };
  A.querySelectorAll('[data-cta]').forEach((i) => (i.onchange = async () => { await marca(i, i.checked); await guardar(); recuenta(); }));
  const visibles = () => [...A.querySelectorAll('.ctaBlk')].filter((l) => l.style.display !== 'none');
  on('#ctaBuscar', 'oninput', (ev) => {
    const q = ev.target.value.toLowerCase().trim();
    A.querySelectorAll('.ctaBlk').forEach((l) => (l.style.display = !q || l.dataset.txt.includes(q) ? '' : 'none'));
  });
  on('#resAnio', 'onchange', (ev) => { S.anio = ev.target.value; render(); });
  on('#resAsp', 'onchange', (ev) => { S.resAsp = ev.target.value; try { localStorage.setItem('res-aspecto', S.resAsp); } catch {} aj()['res-aspecto'] = S.resAsp; guardar(); render(); });
  on('#pAdd', 'onclick', async () => {
    const e = emp(); if (!e) { toast('Primero indica el código de la empresa'); return; }
    const periodo = $('#pPeriodo').value.trim(), fecha = $('#pFecha').value;
    if (!periodo || !fecha) { toast('Indica el periodo y la fecha de presentación'); return; }
    const importe = parseFloat($('#pImporte').value.replace(/\./g, '').replace(',', '.')) || 0;
    (e.presentadas ||= []).push({ modelo: $('#pModelo').value, periodo, fecha, resultado: $('#pResultado').value, importe, just: $('#pJust').value.trim() });
    await guardar(); render(); toast('Presentación registrada');
  });
  A.querySelectorAll('[data-pdel]').forEach((b) => (b.onclick = async () => {
    const e = emp(); if (!e || !confirm('¿Quitar esta presentación del registro?')) return;
    const [quitada] = e.presentadas.splice(+b.dataset.pdel, 1);
    if (quitada && quitada.pdf) await borrarPdf(quitada.pdf);
    await guardar(); render();
  }));
  // PDFs: guardar y abrir
  const pdfEntrada = async (files) => { files = PF(files);
    const e = emp(); if (!e) { toast('Primero indica el código de la empresa'); return; }
    let n = 0, dup = 0, vinc = 0;
    for (const f of files) {
      if (!/\.pdf$/i.test(f.name) && f.type !== 'application/pdf') continue;
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      // 1) leer el justificante (modelo, periodo, fecha, nº de justificante) y las casillas
      let L = null;
      try { L = await leerPdfAEAT(f); } catch (err) { console.warn('No se pudo leer', f.name, err); }
      // 2) a qué empresa pertenece: por el NIF del declarante
      const nifPdf = (L && L.devengo.nif) || '';
      const destino = Object.keys(estado.empresas).find((k) => nifPdf && (estado.empresas[k].nif || '').toUpperCase().replace(/^ES/, '') === nifPdf) || S.empresa;
      const ed = estado.empresas[destino] || e;
      // si ya está registrada (p. ej. importada desde el .json) solo se le vincula el PDF
      const previo = L && L.registro.justificante ? (ed.presentadas || []).find((p) => p.just === L.registro.justificante) : null;
      if (previo) {
        if (previo.pdf) dup++; else { await guardarPdf(id, f); previo.pdf = id; previo.pdfNombre = f.name; vinc++; copiaDoc({ empresa: destino, ej: previo.ej || (L && L.devengo.ejercicio), tipo: 'PRESENTADAS', nombre: f.name }, f); }
        continue;
      }
      await guardarPdf(id, f);
      copiaDoc({ empresa: destino, ej: L && L.devengo.ejercicio, tipo: 'PRESENTADAS', nombre: f.name }, f);
      const modelo = (L && L.registro.modelo) || (MODELOS_PRES.find((m) => new RegExp(`(^|[^0-9])${m}([^0-9]|$)`, 'i').test(f.name)) || '');
      // si el PDF no trae el periodo (Intrastat), se toma del nombre del archivo: «… AGOSTO 2026.pdf» → 08/2026
      if (L && !L.devengo.periodo && modelo === 'INTRASTAT') { const x = perDeNombre(f.name); if (x) { L.devengo.periodo = x.per; L.devengo.ejercicio ||= x.ej; } }
      const per = L ? [L.devengo.periodo, L.devengo.ejercicio].filter(Boolean).join('/') : '';
      const tipo = (L && L.registro.tipo) || '';
      const res = /DEVOLUCI/i.test(tipo) ? 'A devolver' : /NEGATIVA|SIN ACTIVIDAD|CERO/i.test(tipo) ? 'Negativa' : /COMPENSA/i.test(tipo) ? 'A compensar' : 'A ingresar';
      const cs = (L && L.casillas) || {};
      const importe = cs[CASILLA_IMPORTE[modelo]] ?? 0;
      (ed.presentadas ||= []).push({ ej: L ? L.devengo.ejercicio : '', per: L ? L.devengo.periodo : '', modelo: modelo || '303', periodo: per, fecha: (L && L.registro.fecha) || new Date(f.lastModified || Date.now()).toISOString().slice(0, 10), resultado: res, importe, just: (L && L.registro.justificante) || '', pdf: id, pdfNombre: f.name, leido: !!L, casillas: cs, expediente: L ? L.registro.expediente : '', csv: L ? L.registro.csv : '', presentador: L ? L.registro.presentador : '', nif: nifPdf });
      n++;
    }
    await guardar(); render();
    toast([n && `${n} PDF guardado${n > 1 ? 's' : ''} y leído${n > 1 ? 's' : ''}`, vinc && `${vinc} vinculado${vinc > 1 ? 's' : ''} a su presentación`, dup && `${dup} ya estaba${dup > 1 ? 'n' : ''}`].filter(Boolean).join(' · ') || 'Solo se admiten archivos PDF');
  };
  // Importar las casillas ya extraídas de los PDF (archivo .json con una lista de presentaciones)
  on('#jsonElegir', 'onclick', () => $('#jsonFile').click());
  on('#jsonFile', 'onchange', async (ev) => {
    let nuevas = 0, repetidas = 0, sinEmpresa = 0;
    for (const f of ev.target.files) {
      let lista; try { lista = JSON.parse(await f.text()); } catch { toast('Archivo no válido: ' + f.name); continue; }
      for (const r of Array.isArray(lista) ? lista : []) {
        const nif = (r.nif || '').toUpperCase();
        const k = Object.keys(estado.empresas).find((x) => nif && (estado.empresas[x].nif || '').toUpperCase().replace(/^ES/, '') === nif) || (nif ? null : S.empresa);
        if (!k) { sinEmpresa++; continue; }
        const lst = (estado.empresas[k].presentadas ||= []);
        const clave = (p) => [p.modelo, p.ej, p.per, p.just, (p.casillas || {}).FLUJO || ''].join('|');
        const p = { ej: r.ej, per: r.per, modelo: r.modelo, periodo: [r.per, r.ej].filter(Boolean).join('/'), fecha: r.fecha, resultado: r.resultado || 'A ingresar', importe: r.importe || 0, just: r.just || '', leido: true, casillas: r.casillas || {}, nif, pdfNombre: r.nombre || '' };
        if (lst.some((q) => clave(q) === clave(p))) { repetidas++; continue; }
        lst.push(p); nuevas++;
      }
    }
    await guardar(); render();
    toast(`${nuevas} presentaciones importadas${repetidas ? ` · ${repetidas} repetidas` : ''}${sinEmpresa ? ` · ${sinEmpresa} sin empresa (crea la empresa con su NIF)` : ''}`);
  });
  on('#aeatElegir', 'onclick', () => $('#aeatFile').click());
  on('#aeatFile', 'onchange', (ev) => { const fs = [...ev.target.files]; ev.target.value = ''; cargarAeat(fs); });
  const da = $('#dropAeat');
  if (da) { da.ondragover = (ev) => { ev.preventDefault(); da.classList.add('over'); }; da.ondragleave = () => da.classList.remove('over'); da.ondrop = (ev) => { ev.preventDefault(); da.classList.remove('over'); cargarAeat([...ev.dataTransfer.files]); }; }
  on('#p200Elegir', 'onclick', () => $('#p200File').click());
  on('#p200File', 'onchange', (ev) => { const fs = [...ev.target.files]; ev.target.value = ''; cargarP200(fs); });
  const dp2 = $('#dropP200');
  if (dp2) { dp2.ondragover = (ev) => { ev.preventDefault(); dp2.classList.add('over'); }; dp2.ondragleave = () => dp2.classList.remove('over'); dp2.ondrop = (ev) => { ev.preventDefault(); dp2.classList.remove('over'); cargarP200([...ev.dataTransfer.files]); }; }
  document.querySelectorAll('[data-p200del]').forEach((a) => (a.onclick = async () => { const D = datosIS(); if (D) { delete D.is.p200; await guardar(); render(); } }));
  document.querySelectorAll('[data-pend]').forEach((i) => (i.onchange = async () => { const [m, k] = i.dataset.pend.split('|'), e2 = estado.empresas[S.empresa]; if (!e2) return; ((e2.pago ||= {})[m] ||= {})[k] = i.value.trim(); await guardar(); render(); }));
  document.querySelectorAll('[data-accion]').forEach((i) => (i.onchange = async () => { const e2 = estado.empresas[S.empresa]; if (!e2) return; (e2.accion ||= {})[i.dataset.accion] = i.value; await guardar(); render(); }));
  on('#calElegir', 'onclick', () => $('#calFile').click());
  on('#calFile', 'onchange', (ev) => { const fs = [...ev.target.files]; ev.target.value = ''; cargarCalAeat(fs); });
  const dc = $('#dropCal');
  if (dc) { dc.ondragover = (ev) => { ev.preventDefault(); dc.classList.add('over'); }; dc.ondragleave = () => dc.classList.remove('over'); dc.ondrop = (ev) => { ev.preventDefault(); dc.classList.remove('over'); cargarCalAeat([...ev.dataTransfer.files]); }; }
  document.querySelectorAll('[data-caldel]').forEach((a) => (a.onclick = async () => { delete (estado.calAeat || {})[ejSel()]; await guardar(); render(); }));  document.querySelectorAll('[data-cert]').forEach((a) => (a.onclick = (ev) => { ev.preventDefault(); const [tipo, nif] = a.dataset.cert.split('|'); emitirCertificado(tipo, nif); }));
  on('#retImprimir', 'onclick', () => imprimirRetenciones());
  document.querySelectorAll('[data-rtab]').forEach((a) => (a.onclick = () => { S.retTab = a.dataset.rtab; render(); }));
  { // modelos 583 y 592
    const e5 = () => estado.empresas[S.empresa], guarda5 = async (f) => { const e2 = e5(); if (!e2) return; f(e2); await guardar(); render(); };
    document.querySelectorAll('[data-m5]').forEach((i) => (i.onchange = () => guarda5((e2) => poner5(e2, i.dataset.m5, i.type === 'checkbox' ? i.checked : i.value))));
    document.querySelectorAll('[data-m5per]').forEach((a) => (a.onclick = () => guarda5((e2) => poner5(e2, `583|${ejSel()}|per`, a.dataset.m5per))));
    document.querySelectorAll('[data-m5add]').forEach((a) => (a.onclick = () => guarda5((e2) => { datos583(e2, +a.dataset.m5add).inst.push({ reg: '', deleg: '', mwh: '', q: ['', '', '', ''], a0: '' }); })));
    document.querySelectorAll('[data-m5del]').forEach((a) => (a.onclick = () => guarda5((e2) => { const [y, k] = a.dataset.m5del.split('|').map(Number); datos583(e2, y).inst.splice(k, 1); })));
    document.querySelectorAll('[data-m592del]').forEach((a) => (a.onclick = () => guarda5((e2) => { const [t, ...r] = a.dataset.m592del.split('|'), k = r.join('|'), d = datos592(e2); d[t] = d[t].filter((x) => [x.asiento, x.fecha, x.justificante, x.kg].join('|') !== k); })));
    const cargar592 = async (fs) => { fs = PF(fs, 'MODELO_592'); const e2 = e5(); if (!e2) return; for (const f of fs) { try { const r = importar592(await leerXlsxHojas(await f.arrayBuffer()), datos592(e2), f.name); toast(`${f.name}: ${r.nA} movimientos del libro registro AIC y ${r.nF} de fabricantes añadidos (sin duplicar)`); } catch (err) { toast(`${f.name}: ${err.message}`); } } await guardar(); render(); };
    on('#m592Elegir', 'onclick', () => $('#m592File').click());
    on('#m592File', 'onchange', (ev) => { const fs = [...ev.target.files]; ev.target.value = ''; cargar592(fs); });
    const cargarA22 = async (fs) => { fs = PF(fs, 'MODELO_A22'); const e2 = e5(); if (!e2) return; for (const f of fs) { try { const r = importarA22(await leerXlsxHojas(await f.arrayBuffer()), datosA22(e2), f.name); toast(`${f.name}: ${r.nc} compras y ${r.nv} líneas de venta leídas`); } catch (err) { toast(`${f.name}: ${err.message}`); } } await guardar(); render(); };
    on('#a22Elegir', 'onclick', () => $('#a22File').click());
    on('#a22File', 'onchange', (ev) => { const fs = [...ev.target.files]; ev.target.value = ''; cargarA22(fs); });
    const dA = $('#dropA22'); if (dA) { dA.ondragover = (ev) => { ev.preventDefault(); dA.classList.add('over'); }; dA.ondragleave = () => dA.classList.remove('over'); dA.ondrop = (ev) => { ev.preventDefault(); dA.classList.remove('over'); cargarA22([...ev.dataTransfer.files]); }; }
    on('#a22Add', 'onclick', () => guarda5((e2) => { const a = datosA22(e2); a.filas.push({ per: `${ejSel()}-`, fpres: '', motivo: '', kg: '', imp: '', estado: 'Pendiente', fdev: '', dev: '', obs: '' }); }));
    on('#a22Quitar', 'onclick', () => guarda5((e2) => { datosA22(e2).src = { compras: [], ventas: [], archivos: [] }; }));
    on('#a22Pasar', 'onclick', () => guarda5((e2) => pasarA22(datosA22(e2))));
    document.querySelectorAll('[data-a22del]').forEach((a) => (a.onclick = () => guarda5((e2) => { datosA22(e2).filas.splice(+a.dataset.a22del, 1); })));
    document.querySelectorAll('[data-a22csv]').forEach((b) => (b.onclick = () => { const e2 = e5(); if (!e2) return; const r = csvA22(datosA22(e2), b.dataset.a22csv, e2), a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([r.texto], { type: 'text/csv' })); a.download = r.nombre; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 3000); }));
    const d5 = $('#dropM592'); if (d5) { d5.ondragover = (ev) => { ev.preventDefault(); d5.classList.add('over'); }; d5.ondragleave = () => d5.classList.remove('over'); d5.ondrop = (ev) => { ev.preventDefault(); d5.classList.remove('over'); cargar592([...ev.dataTransfer.files]); }; }
  }
  { // Intrastat
    const eI = () => estado.empresas[S.empresa], cambia = async (f) => { const e2 = eI(); if (!e2) return; f(intraDatos(e2)); await guardar(); render(); };
    const anadir = (filas) => cambia((D) => { const nuevas = filasIntra(filas, (eI().cif || eI().nif)), add = sinRepetir(D.rows, nuevas); D.rows.push(...add); toast(`${add.length} línea(s) Intrastat añadidas${nuevas.length - add.length ? ` · ya cargadas, no se repiten: ${nuevas.length - add.length}` : ''}`); });
    const cargar = async (fs) => { fs = PF(fs, 'INTRASTAT'); for (const f of fs) { try { const hs = await leerXlsxHojas(await f.arrayBuffer()); const h = hs.find((x) => (x.filas || []).some((r) => r && String(r[0] ?? '').trim().toLowerCase() === 'fecha')) || hs[0]; if (h) await anadir(h.filas || []); } catch (err) { toast(`${f.name}: ${err.message}`); } } };
    on('#intraElegir', 'onclick', () => $('#intraFile').click());
    on('#intraFile', 'onchange', (ev) => { const fs = [...ev.target.files]; ev.target.value = ''; cargar(fs); });
    const di2 = $('#dropIntra'); if (di2) { di2.ondragover = (ev) => { ev.preventDefault(); di2.classList.add('over'); }; di2.ondragleave = () => di2.classList.remove('over'); di2.ondrop = (ev) => { ev.preventDefault(); di2.classList.remove('over'); cargar([...ev.dataTransfer.files]); }; }
    on('#intraPegaBtn', 'onclick', () => anadir(filasDeTexto($('#intraPega').value)));
    on('#intraAdd', 'onclick', () => cambia((D) => { D.rows.push([fdmy(new Date(Date.UTC(ejSel(), 0, 1))), 'Expedición', '', '', '', '', '', null, null, null, '', '', '', '']); }));
    document.querySelectorAll('[data-intrames]').forEach((a) => (a.onclick = () => { S.intraMes = +a.dataset.intrames; render(); }));
    document.querySelectorAll('[data-intraconc]').forEach((a) => (a.onclick = () => { S.intraConc = +a.dataset.intraconc; render(); }));
    document.querySelectorAll('[data-intradel]').forEach((a) => (a.onclick = () => cambia((D) => { D.rows.splice(+a.dataset.intradel, 1); })));
    document.querySelectorAll('[data-intracel]').forEach((i) => (i.onchange = () => cambia((D) => { const [f, c] = i.dataset.intracel.split('|').map(Number); const v = i.value.trim(); D.rows[f][c] = c === 0 ? (fechaIt(v) ? fdmy(fechaIt(v)) : v) : (c >= 7 && c <= 9 ? (v === '' ? null : (Number(v.replace(/\./g, '').replace(',', '.')) || 0)) : v); })));
    document.querySelectorAll('[data-intracfg]').forEach((i) => (i.onchange = () => cambia((D) => { D.cfg[i.dataset.intracfg] = i.value; })));
    document.querySelectorAll('[data-intraexp]').forEach((i) => (i.onchange = () => cambia((D) => { D.exp[i.dataset.intraexp] = i.value; })));
    on('[data-intravaciar]', 'onclick', () => { const ej = ejSel(); if (confirm(`¿Quitar todas las líneas Intrastat de ${ej}?`)) cambia((D) => { D.rows = D.rows.filter((r) => { const f = fechaIt(r[0]); return f && f.getUTCFullYear() !== ej; }); }); });
    document.querySelectorAll('[data-intravaciarmes]').forEach((a) => (a.onclick = () => { const m = +a.dataset.intravaciarmes, ej = ejSel(); if (confirm(`¿Vaciar las líneas Intrastat de ${MES_L[m - 1].toLowerCase()} ${ej}?`)) cambia((D) => { D.rows = D.rows.filter((r) => { const f = fechaIt(r[0]); return !(f && f.getUTCFullYear() === ej && f.getUTCMonth() + 1 === m); }); }); }));
    document.querySelectorAll('[data-intradesc]').forEach((a) => (a.onclick = () => { const f = intraFich[+a.dataset.intradesc]; if (!f) return; const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([`${f.txt}\r\n`], { type: 'text/plain' })); l.download = f.nombre; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 2000); }));
    document.querySelectorAll('[data-intracopia]').forEach((a) => (a.onclick = () => { const f = intraFich[+a.dataset.intracopia]; if (f && navigator.clipboard) navigator.clipboard.writeText(f.txt).then(() => toast(`Copiado: ${f.nombre}`)); }));
    const filtrar = () => { const q = {}; document.querySelectorAll('[data-intrafil]').forEach((i) => (q[i.dataset.intrafil] = i.value.trim().toUpperCase())); document.querySelectorAll('tr[data-fnif]').forEach((tr) => { tr.style.display = (!q.fac || (tr.dataset.ffac || '').includes(q.fac)) && (!q.nif || tr.dataset.fnif.includes(q.nif)) && (!q.pais || tr.dataset.fpais.includes(q.pais)) ? '' : 'none'; }); };
    document.querySelectorAll('[data-intrafil]').forEach((i) => (i.oninput = filtrar));
  }
  document.querySelectorAll('[data-csiicod]').forEach((a) => (a.onclick = () => { (S.siiCod ||= {})[S.cfisTab === 'siiR' ? 'R' : 'E'] = a.dataset.csiicod; render(); }));
  document.querySelectorAll('[data-csiitodo]').forEach((a) => (a.onclick = () => { S.siiTodo = true; render(); }));
  document.querySelectorAll('[data-cft]').forEach((a) => (a.onclick = () => { S.cfisTab = a.dataset.cft; render(); }));
  document.querySelectorAll('[data-c202p]').forEach((a) => (a.onclick = () => { const D = datosIS(); if (D) { D.is.per202 = a.dataset.c202p; render(); } }));
  document.querySelectorAll('[data-clt]').forEach((a) => (a.onclick = () => { render(); }));
  document.querySelectorAll('[data-cct]').forEach((a) => (a.onclick = () => { S.cconTab = a.dataset.cct; render(); }));
  document.querySelectorAll('[data-eft]').forEach((a) => (a.onclick = () => { S.efTab = a.dataset.eft; render(); }));
  on('#efPer', 'onchange', (ev) => { S.efPer = ev.target.value; render(); });
  on('#tefEj', 'onchange', (ev) => { S.tefEj = ev.target.value; render(); });
  document.querySelectorAll('[data-bssopt]').forEach((c) => (c.onchange = () => { S.efO = { ...(S.efO || {}), [c.dataset.bssopt]: c.checked }; render(); }));
  { const q = $('#bssQ'), filtrar = () => { const t = String(q.value || '').trim().toUpperCase(); S.efQ = q.value; let n = 0, tt = 0;
      document.querySelectorAll('tr[data-bss]').forEach((tr) => { tt++; const ok = !t || tr.dataset.bss.includes(t); tr.style.display = ok ? '' : 'none'; if (ok) n++; });
      document.querySelectorAll('tr.bss-g, tr.bss-s').forEach((tr) => { tr.style.display = t ? 'none' : ''; });
      const e = $('#bssN'); if (e) e.textContent = t ? `${n} de ${tt} cuentas` : ''; };
    if (q) { q.oninput = filtrar; if (q.value) filtrar(); } }
  document.querySelectorAll('[data-itab]').forEach((a) => (a.onclick = () => { S.infMod = a.dataset.itab; render(); }));
  document.querySelectorAll('[data-ptab]').forEach((a) => (a.onclick = () => { S.presTab = a.dataset.ptab; render(); }));
  document.querySelectorAll('[data-adm]').forEach((a) => (a.onclick = () => { S.admTab = a.dataset.adm; render(); }));
  document.querySelectorAll('[data-calmes]').forEach((a) => (a.onclick = () => { S.calMes = +a.dataset.calmes; render(); }));
  document.querySelectorAll('[data-modulo]').forEach((a) => (a.onclick = () => { const m = a.dataset.modulo; S.vista = (S.lastV || {})[m] || MOD_BLOQUES[m][0]; render(); }));
  on('#isElegir', 'onclick', () => $('#isFile').click());
  on('#isFile', 'onchange', (ev) => { const fs = [...ev.target.files]; ev.target.value = ''; cargarBalanceIS(fs, S.modelo === '200' ? 'FIN' : (datosIS()?.is.per202 || '1P')); });
  on('#isPer202', 'onchange', (ev) => { const D = datosIS(); if (D) { D.is.per202 = ev.target.value; render(); } });
  const di = $('#dropIs');
  if (di) { di.ondragover = (ev) => { ev.preventDefault(); di.classList.add('over'); }; di.ondragleave = () => di.classList.remove('over'); di.ondrop = (ev) => { ev.preventDefault(); di.classList.remove('over'); cargarBalanceIS([...ev.dataTransfer.files], S.modelo === '200' ? 'FIN' : (datosIS()?.is.per202 || '1P')); }; }
  document.querySelectorAll('[data-isdel]').forEach((a) => (a.onclick = async () => { const D = datosIS(); if (D) { delete D.sys[a.dataset.isdel]; await guardar(); render(); } }));
  document.querySelectorAll('[data-is]').forEach((i) => (i.onchange = async () => { setIs(i.dataset.is, i.type === 'checkbox' ? (i.checked ? '1' : '0') : i.value); await guardar(); render(); }));
  on('#pdfElegir', 'onclick', () => $('#pdfFile').click());
  on('#pdfFile', 'onchange', (ev) => pdfEntrada([...ev.target.files]));
  const dp = $('#dropPdf');
  if (dp) {
    dp.ondragover = (ev) => { ev.preventDefault(); dp.classList.add('over'); };
    dp.ondragleave = () => dp.classList.remove('over');
    dp.ondrop = (ev) => { ev.preventDefault(); dp.classList.remove('over'); pdfEntrada([...ev.dataTransfer.files]); };
  }
  // IVA diferido › DUA-H1
  document.querySelectorAll('[data-ivadtab]').forEach((a) => (a.onclick = () => { S.ivadTab = a.dataset.ivadtab; render(); }));
  on('#duaElegir', 'onclick', () => $('#duaFile').click());
  on('#duaFile', 'onchange', (ev) => cargarDuas([...ev.target.files]));
  { const dd = $('#dropDua'); if (dd) { dd.ondragover = (ev) => { ev.preventDefault(); dd.classList.add('over'); }; dd.ondragleave = () => dd.classList.remove('over'); dd.ondrop = (ev) => { ev.preventDefault(); dd.classList.remove('over'); cargarDuas([...ev.dataTransfer.files]); }; } }
  on('#duaAnio', 'onchange', (ev) => { duaAnio = ev.target.value; duaMes = 'todos'; render(); });
  on('#duaMes', 'onchange', (ev) => { duaMes = ev.target.value; render(); });
  document.querySelectorAll('[data-duasel]').forEach((tr) => (tr.onclick = (ev) => { if (ev.target.closest('a')) return; duaSel = tr.dataset.duasel; render(); }));
  document.querySelectorAll('[data-duacampo]').forEach((i) => (i.onchange = async () => { const e = emp(); if (!e) return; const [num, k] = i.dataset.duacampo.split('|'), R = (e.duas || []).find((q) => q.num === num); if (!R) return; (R.man ||= {})[k] = i.value.trim(); await guardar(); render(); }));
  document.querySelectorAll('[data-duadel]').forEach((b) => (b.onclick = async () => { const e = emp(); if (!e || !confirm(`¿Eliminar el DUA ${b.dataset.duadel}?`)) return; const i = (e.duas || []).findIndex((q) => q.num === b.dataset.duadel); if (i >= 0) { const [q] = e.duas.splice(i, 1); if (q.pdf) await borrarPdf(q.pdf); } duaSel = null; await guardar(); render(); }));
  document.querySelectorAll('[data-duapdf]').forEach((a) => (a.onclick = async (ev) => {
    ev.stopPropagation(); const e = emp(), x = e && (e.duas || []).find((q) => q.num === a.dataset.duapdf); if (!x) return; const w = window.open('', '_blank');
    let b = await leerPdf(x.pdf); if (!b && x.pdf) { try { b = await pdfLocal(x.pdf); } catch {} }
    if (!b && AL.activo()) { const f = duaFecha(x.levante || x.grab); try { b = await AL.leerDoc(AL.rutaDoc({ empresa: S.empresa, ej: f ? f.y : '', tipo: 'DUA', nombre: x.archivo || '' })); } catch {} }
    if (!b) { if (w) w.close(); toast('No se encuentra el PDF en el destino ni en este navegador.'); return; }
    const url = URL.createObjectURL(b.type === 'application/pdf' ? b : new Blob([b], { type: 'application/pdf' })); if (w) w.location = url; else window.open(url, '_blank');
  }));  RM.enlazar();
  document.querySelectorAll('[data-ver390]').forEach((b) => (b.onclick = () => { S.v390 = b.dataset.ver390; render(); }));
  document.querySelectorAll('[data-ivalado]').forEach((b) => (b.onclick = () => { S.ivaLado = b.dataset.ivalado; S.ivaMas = 300; render(); }));
  on('#ivaTodos', 'onchange', (ev) => { S.ivaTodos = ev.target.checked; render(); });
  on('#ivaMas', 'onclick', () => { S.ivaMas = (S.ivaMas || 300) + 500; render(); });
  on('#psMes', 'onchange', (ev) => { S.psMes = ev.target.value; render(); });
  on('#psVer', 'onchange', (ev) => { S.psVer = ev.target.value; render(); });
  // Modelo 347
  on('#m347Ver', 'onchange', (ev) => { S.m347Ver = ev.target.value; render(); });
  on('#m347Q', 'oninput', (ev) => { S.m347Q = ev.target.value; const q = S.m347Q.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); document.querySelectorAll('#m347Cols tbody tr[data-b]').forEach((tr) => { tr.style.display = !q || tr.dataset.b.includes(q) ? '' : 'none'; }); });  // Empresa › Tipo Empresa
  document.querySelectorAll('[data-umbtipo]').forEach((s) => (s.onchange = async () => { const e = emp(); if (!e) return; (e.tipoEj ||= {})[s.dataset.umbtipo] = s.value; if (!s.value) delete e.tipoEj[s.dataset.umbtipo]; await guardar(); render(); }));
  document.querySelectorAll('[data-umbaplicar]').forEach((b) => (b.onclick = async () => { const e = emp(); if (!e) return; const [y, t] = b.dataset.umbaplicar.split('|'); (e.tipoEj ||= {})[y] = t; await guardar(); render(); }));  // Administración › Pagos Domiciliados
  on('#pgMes', 'onchange', (ev) => { S.pgMes = +ev.target.value; render(); });
  document.querySelectorAll('[data-pgest]').forEach((s) => (s.onchange = async () => { const k = s.dataset.pgest, est = (estado.pagosEst ||= {}); if (s.value === 'dom') delete est[k]; else est[k] = s.value; await guardar(); render(); }));
  document.querySelectorAll('[data-pgman]').forEach((i) => (i.onchange = async () => { const [per, emp, campo] = i.dataset.pgman.split('|'), man = (((estado.pagosMan ||= {})[per] ||= {})[emp] ||= {}); man[campo] = parseFloat(String(i.value).replace(/\./g, '').replace(',', '.')) || 0; await guardar(); render(); }));  // Administración › Información
  document.querySelectorAll('[data-itab]').forEach((a) => (a.onclick = () => { S.archTab = a.dataset.itab; render(); }));
  on('#archElegir', 'onclick', () => $('#archFile').click());
  const archSubir = async (files) => { const e = emp(); if (!e) return; let n = 0; for (const f of files) { registrarArchivo({ empresa: S.empresa, ej: '', tipo: S.archTab || 'LIBROS_IVA', nombre: f.name }, f); n++; } toast(`${n} archivo(s) guardado(s)`); setTimeout(render, 900); };
  on('#archFile', 'onchange', (ev) => archSubir([...ev.target.files]));
  { const dd = $('#dropArch'); if (dd) { dd.ondragover = (ev) => { ev.preventDefault(); dd.classList.add('over'); }; dd.ondragleave = () => dd.classList.remove('over'); dd.ondrop = (ev) => { ev.preventDefault(); dd.classList.remove('over'); archSubir([...ev.dataTransfer.files]); }; } }
  document.querySelectorAll('[data-archabrir]').forEach((a) => (a.onclick = async () => {
    const x = (estado.archivos || []).find((q) => q.id === a.dataset.archabrir); if (!x) return; const w = window.open('', '_blank');
    let b = null; try { b = x.ruta ? await AL.leerDoc(x.ruta) : await leerPdf('arch:' + x.id); if (!b) b = await pdfLocal('arch:' + x.id); } catch (err) { /* sin copia */ }
    if (!b) { if (w) w.close(); toast('No se encuentra el archivo en el destino ni en este navegador.'); return; }
    const t = x.mime || (/\.pdf$/i.test(x.nombre) ? 'application/pdf' : ''), url = URL.createObjectURL(new Blob([b], { type: t }));
    if (/pdf|image/.test(t)) { if (w) w.location = url; else window.open(url, '_blank'); } else { if (w) w.close(); const l = document.createElement('a'); l.href = url; l.download = x.nombre; l.click(); }
  }));
  document.querySelectorAll('[data-archdel]').forEach((b) => (b.onclick = async () => {
    const i = (estado.archivos || []).findIndex((q) => q.id === b.dataset.archdel); if (i < 0) return; const x = estado.archivos[i];
    if (!confirm(`¿Quitar «${x.nombre}»? Se borra el archivo guardado (los datos ya leídos no cambian).`)) return;
    try { if (x.ruta) await AL.borrarDoc(x.ruta); else await borrarPdf('arch:' + x.id); } catch (err) { toast('No se pudo borrar del destino: ' + err.message); return; }
    estado.archivos.splice(i, 1); await guardar(); render();
  }));  // Tributos locales
  on('#tlElegir', 'onclick', () => $('#tlFile').click());
  on('#tlFile', 'onchange', (ev) => cargarLocales([...ev.target.files]));
  { const dt = $('#dropTl'); if (dt) { dt.ondragover = (ev) => { ev.preventDefault(); dt.classList.add('over'); }; dt.ondragleave = () => dt.classList.remove('over'); dt.ondrop = (ev) => { ev.preventDefault(); dt.classList.remove('over'); cargarLocales([...ev.dataTransfer.files]); }; } }
  on('#tlEj', 'onchange', (ev) => { S.tlEj = ev.target.value; render(); });
  on('#tlAdd', 'onclick', async () => { const e = emp(); if (!e) return; (e.locales ||= []).push({ tipo: 'IBI', ej: String(new Date().getFullYear()), dom: 'No', pag: 'No' }); await guardar(); render(); });
  document.querySelectorAll('[data-tl]').forEach((i) => (i.onchange = async () => {
    const e = emp(); if (!e) return; const [n, k] = i.dataset.tl.split('|'), x = (e.locales || [])[+n]; if (!x) return;
    x[k] = k === 'imp' ? parseFloat(String(i.value).replace(/\./g, '').replace(',', '.')) || 0 : i.value; await guardar(); render();
  }));
  document.querySelectorAll('[data-tldel]').forEach((b) => (b.onclick = async () => { const e = emp(); if (!e || !confirm('¿Quitar este recibo?')) return; const [q] = e.locales.splice(+b.dataset.tldel, 1); if (q && q.pdf) await borrarPdf(q.pdf); await guardar(); render(); }));
  document.querySelectorAll('[data-tlpdf]').forEach((a) => (a.onclick = async () => {
    const e = emp(), x = e && (e.locales || [])[+a.dataset.tlpdf]; if (!x) return; const w = window.open('', '_blank');
    let b = await leerPdf(x.pdf); if (!b && x.pdf) { try { b = await pdfLocal(x.pdf); } catch {} }
    if (!b && AL.activo()) { try { b = await AL.leerDoc(AL.rutaDoc({ empresa: S.empresa, ej: x.ej, tipo: 'IMPUESTOS_LOCALES', nombre: x.pdfNombre || '' })); } catch {} }
    if (!b) { if (w) w.close(); toast('No se encuentra el PDF en el destino ni en este navegador.'); return; }
    const url = URL.createObjectURL(b.type === 'application/pdf' ? b : new Blob([b], { type: 'application/pdf' })); if (w) w.location = url; else window.open(url, '_blank');
  }));  // Resúmenes: al pulsar un importe se abre el PDF de la presentación (o se vincula si aún no lo tengo)
  const abrirPdf = async (p) => {
    const w = window.open('', '_blank');
    let b = await leerPdf(p.pdf), fallo = '', probadas = [];
    // 2) la copia que pudo quedar en este navegador de antes de usar un destino (con destino activo, leerPdf no la mira)
    if (!b && p.pdf) { try { b = await pdfLocal(p.pdf); } catch { /* sin copia local */ } }
    // 3) el destino (OneDrive / Supabase / servidor): carpeta del ejercicio que traía el PDF al guardarlo, SIN_EJERCICIO si no traía ninguno, y el que figura en el nombre del archivo
    if (!b && AL.activo()) for (const ejx of [...new Set([p.ej, '', (perDeNombre(p.pdfNombre) || {}).ej])]) {
      const ruta = AL.rutaDoc({ empresa: S.empresa, ej: ejx, tipo: 'PRESENTADAS', nombre: p.pdfNombre || '' }); probadas.push(ruta);
      try { b = await AL.leerDoc(ruta); } catch (err) { fallo = err.message; }
      if (b) break;
    }
    if (!b) { if (w) w.close(); toast(`No se encuentra el PDF. ${AL.activo() ? `Destino (${AL.cfg.modo}): ${fallo || 'no está en ' + probadas.join(' ni en ')}` : 'No hay destino activo y no está en este navegador.'}`); return; }
    // el destino devuelve el archivo sin tipo (octet-stream) y el navegador lo descargaba con un nombre de código: se marca como PDF para que se abra en pantalla
    const url = URL.createObjectURL(b.type === 'application/pdf' ? b : new Blob([b], { type: 'application/pdf' }));
    if (w) w.location = url; else window.open(url, '_blank');
  };
  const vincularPdf = (p) => {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/pdf';
    inp.onchange = async () => {
      const f = inp.files[0]; if (!f) return;
      let L = null; try { L = await leerPdfAEAT(f); } catch {}
      if (L && L.registro.justificante && p.just && L.registro.justificante !== p.just) { toast(`Ese PDF no es esta presentación (justificante ${L.registro.justificante}, se esperaba ${p.just})`); return; }
      const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      await guardarPdf(id, f); p.pdf = id; p.pdfNombre = f.name; await guardar(); copiaDoc({ empresa: S.empresa, ej: p.ej, tipo: 'PRESENTADAS', nombre: f.name }, f); toast('PDF vinculado'); abrirPdf(p);
    };
    inp.click();
  };
  const accionPdf = (p) => (p.pdf ? abrirPdf(p) : vincularPdf(p));
  A.querySelectorAll('td.cv').forEach((td) => (td.onclick = (ev) => {
    const e = emp(); if (!e) return;
    const ps = td.dataset.pres.split(',').map((i) => e.presentadas[+i]).filter(Boolean);
    document.querySelectorAll('.pdfmenu').forEach((m) => m.remove());
    if (ps.length === 1) { accionPdf(ps[0]); return; }
    const m = document.createElement('div'); m.className = 'pdfmenu';
    const r = td.getBoundingClientRect(); m.style.left = Math.min(r.left, innerWidth - 260) + 'px'; m.style.top = r.bottom + 4 + 'px';
    m.innerHTML = ps.map((p, i) => `<button class="btn" data-i="${i}">${esc(p.modelo)} ${esc(p.periodo || '')} · ${p.pdf ? 'Abrir PDF' : 'Vincular PDF'}</button>`).join('');
    m.querySelectorAll('button').forEach((b) => (b.onclick = () => { m.remove(); accionPdf(ps[+b.dataset.i]); }));
    document.body.appendChild(m);
    setTimeout(() => document.addEventListener('click', function f(x) { if (!m.contains(x.target)) { m.remove(); document.removeEventListener('click', f); } }), 0);
  }));
  A.querySelectorAll('[data-pdfabrir]').forEach((a) => (a.onclick = async () => {
    // como en los Resúmenes: primero el navegador y, si hay destino (OneDrive / Supabase / servidor), el PDF guardado allí
    const p = ((estado.empresas[S.empresa] || {}).presentadas || []).find((x) => x.pdf === a.dataset.pdfabrir) || { pdf: a.dataset.pdfabrir };
    abrirPdf(p);
  }));
  A.querySelectorAll('[data-rp]').forEach((s) => (s.onchange = async () => {
    const e = emp(); if (!e) { toast('Primero indica el código de la empresa'); s.value = ''; return; }
    (e.resumenPer ||= {})[s.dataset.rp] = s.value; await guardar();
    refrescaCalculado(s.dataset.rp); toast('Guardado'); // el resumen calculado usa el nuevo periodo al instante
  }));
  // mes del importe: el de la liquidación del mismo mes o el del mes anterior (pagos de modelos y Seguridad Social)
  A.querySelectorAll('[data-rd]').forEach((s) => (s.onchange = async () => {
    const e = emp(); if (!e) { toast('Primero indica el código de la empresa'); return; }
    const c = s.dataset.rd, d = +s.value; (e.resumenDesfase ||= {})[c] = d; await guardar();
    const l = A.querySelector(`[data-rdl="${c}"]`); if (l) l.textContent = mesDesfasado(S.sel, d) ? `· para ${periodoES(S.sel)} se toma ${mesES(mesDesfasado(S.sel, d))}` : '';
    A.querySelectorAll(`[data-rcv^="${c}|"]`).forEach((cel) => { const i = +cel.dataset.rcv.split('|')[1]; cel.innerHTML = valorNominaTxt((((e.resumen || {})[c] || [])[i] || {}).nomi, d); });
    refrescaCalculado(c);
    toast('Guardado');
  }));
  // lo que programas en las columnas se aplica al instante en el resumen calculado de esa cuenta (sin repintar la pantalla ni perder el cursor)
  const refrescaCalculado = (c) => {
    const e = emp(); if (!e) return;
    const det = (A.querySelector(`details.rc [data-rc^="${c}|"]`) || {}).closest ? A.querySelector(`details.rc [data-rc^="${c}|"]`).closest('details.rc') : null; if (!det) return;
    const html = htmlCalcTodosDet(S.empresa, { c }, (e.resumen || {})[c] || [], desfaseDe(e, c));
    const viejo = det.querySelector('details.rcalc'); if (viejo) viejo.remove();
    const rcdes = det.querySelector('.rcdes'); if (rcdes && html) { rcdes.insertAdjacentHTML('afterend', html); det.querySelectorAll('table.rcres').forEach(ajustaAnchoTabla); ligaRcres(det); }
  };
  // anchos de la rejilla de configuración: enunciados (columna de la izquierda) y columnas; valen para todas las cuentas y se guardan con los datos
  const rcgAnchos = () => leerAj('rc-grid', {});
  const aplicaRcg = () => { const g = rcgAnchos(); A.querySelectorAll('.rcg').forEach((el) => { if (g.rclw) el.style.setProperty('--rclw', g.rclw + 'px'); if (g.rcw) el.style.setProperty('--rcw', g.rcw + 'px'); }); };
  aplicaRcg();
  // todos los enunciados de la columna de la izquierda llevan tirador (también «Importe de la nómina…» y los que no salen de la misma plantilla)
  A.querySelectorAll('.rcg .rcl').forEach((el) => { if (!el.querySelector('.rclz')) el.insertAdjacentHTML('beforeend', '<span class="rclz" data-rcgz="rclw" title="Arrastra para cambiar el ancho de los enunciados"></span>'); });
  A.querySelectorAll('.rclz').forEach((h) => (h.onpointerdown = (ev) => {
    ev.preventDefault(); ev.stopPropagation(); h.setPointerCapture(ev.pointerId);
    const clave = h.dataset.rcgz, cel = h.parentElement, x0 = ev.clientX, w0 = cel.getBoundingClientRect().width;
    document.body.classList.add('ew');
    h.onpointermove = (m) => { const w = Math.max(50, Math.round(w0 + m.clientX - x0)); A.querySelectorAll('.rcg').forEach((el) => el.style.setProperty('--' + clave, w + 'px')); };
    h.onpointerup = () => { document.body.classList.remove('ew'); h.onpointermove = h.onpointerup = null; const w = Math.round(cel.getBoundingClientRect().width), g = { ...rcgAnchos() }; g[clave] = w; guardarAj('rc-grid', g); };
  }));
  let tRc = 0, tRcGuardar = 0;
  A.querySelectorAll('input[data-rc]').forEach((i) => (i.oninput = () => {
    const e = emp(); if (!e) return;
    const [c, n, campo] = i.dataset.rc.split('|'); if (!['nom', 'sig', 'form'].includes(campo)) return;
    const arr = ((e.resumen ||= {})[c] ||= Array.from({ length: 12 }, () => ({})));
    let v = i.value.trim();
    if (campo === 'form') { v = v.toUpperCase().replace(/\s+/g, '').replace(/−/g, '-'); if (v && !/^[+-]?C(?:[1-9]|1[0-2])(?:[+-]C(?:[1-9]|1[0-2]))*$/.test(v)) return; } // una fórmula a medio escribir no se aplica hasta que sea válida
    arr[+n][campo] = v;
    clearTimeout(tRc); tRc = setTimeout(() => refrescaCalculado(c), 150);
    clearTimeout(tRcGuardar); tRcGuardar = setTimeout(() => guardar(), 800);
  }));
  A.querySelectorAll('[data-rc]').forEach((i) => (i.onchange = async () => {
    const e = emp(); if (!e) { toast('Primero indica el código de la empresa'); i.value = ''; return; }
    const [c, n, campo] = i.dataset.rc.split('|');
    const arr = ((e.resumen ||= {})[c] ||= Array.from({ length: 12 }, () => ({})));
    let v = i.value.trim();
    if (campo === 'imp' && v === '__nuevo__') { // alta de un impuesto propio
      const nom = (prompt('Nombre del nuevo impuesto:') || '').trim();
      if (!nom) { render(); return; }
      if (![...IMPUESTOS_BASE, ...(e.impuestos || []).map((t) => t.nombre || t)].includes(nom)) (e.impuestos ||= []).push(nom);
      v = nom; arr[+n].imp = v; if (!arr[+n].tipo) arr[+n].tipo = 'Importe de impuesto';
      await guardar(); render(); toast('Impuesto añadido'); return;
    }
    if (campo === 'form' && v) {
      // fórmula del tipo C1+C2-C3-C4 (solo columnas C1..C12 con + y -)
      v = v.toUpperCase().replace(/\s+/g, '').replace(/−/g, '-');
      const ok = /^[+-]?C(?:[1-9]|1[0-2])(?:[+-]C(?:[1-9]|1[0-2]))*$/.test(v);
      const propia = new RegExp(`(^|[+-])C${+n + 1}(?![0-9])`).test(v);
      i.value = v; i.classList.toggle('bad', !ok || propia);
      if (!ok) { toast('Fórmula no válida: usa C1…C12 con + y −, p. ej. C1+C2-C3-C4'); }
      else if (propia) { toast(`La fórmula de la columna ${+n + 1} no puede usarse a sí misma`); }
    }
    arr[+n][campo] = v;
    // al elegir un impuesto, la columna pasa a «Importe de impuesto» si no tenía otro tipo
    if ((campo === 'imp' || campo === 'nomi') && v && !arr[+n].tipo) { arr[+n].tipo = campo === 'nomi' ? 'Importe de nómina' : 'Importe de impuesto'; const t = A.querySelector(`[data-rc="${c}|${n}|tipo"]`); if (t) t.value = arr[+n].tipo; }
    if (campo === 'nomi') { const cel = A.querySelector(`[data-rcv="${c}|${n}"]`); if (cel) cel.innerHTML = valorNominaTxt(v, desfaseDe(e, c)); }
    await guardar();
    if (campo === 'tipo') {
      const f = A.querySelector(`[data-rc="${c}|${n}|form"]`); if (f) f.classList.toggle('calc', ['Saldo cuenta', 'Acumulado', 'Fórmula del mes'].includes(v));
    }
    refrescaCalculado(c);
    toast('Guardado');
  }));
  const masivo = (v) => async () => {
    if (!emp()) { toast('Primero indica el código de la empresa'); return; }
    visibles().forEach((l) => { const i = l.querySelector('input'); i.checked = v; marca(i, v); });
    await guardar(); recuenta();
  };
  on('#ctaMarcar', 'onclick', masivo(true)); on('#ctaDesmarcar', 'onclick', masivo(false));
  on('#ctaAdd', 'onclick', async () => {
    const c = $('#ctaNum').value.trim(), n = $('#ctaNom').value.trim();
    if (!emp()) { toast('Primero indica el código de la empresa'); return; }
    if (!/^\d{3,12}(\.\d{1,4})?$/.test(c) || !n) { toast('Escribe un número (p. ej. 4730.06) y un nombre'); return; }
    const e = emp(); e.ctasExtra ||= [];
    if (!e.ctasExtra.some((x) => x.c === c) && !CUENTAS_D365.some((x) => x.c === c)) e.ctasExtra.push({ c, n });
    (e.ctas ||= {})[c] = 1; await guardar(); render(); toast('Cuenta añadida');
  });
  // Crear empresa
  on('#neAbrir', 'onclick', () => { S.crearEmpresa = true; render(); const i = $('#neCodigo'); if (i) i.focus(); });
  on('#neCancelar', 'onclick', () => { S.crearEmpresa = false; S.neLogo = ''; render(); });
  // Borrar empresa: pide escribir su código y quita todos sus datos (libros, presentaciones, nóminas…)
  on('#neBorrar', 'onclick', async () => {
    const c = S.empresa, e = estado.empresas[c]; if (!e) return;
    if (!AL.puedeEscribir()) { toast('Tu rol solo permite consultar'); return; }
    const nL = Object.values(estado.lotes).filter((l) => l.empresa === c).length, nP = (e.presentadas || []).length, nN = Object.keys(estado.nominas || {}).filter((k) => k.startsWith(c + '|')).length;
    const t = prompt(`Vas a BORRAR la empresa ${c} (${e.nombre || ''}) con todos sus datos:\n · ${nL} libros de IVA importados\n · ${nP} autoliquidaciones presentadas\n · ${nN} nóminas\n · su ficha, centros de coste y cuentas\n\nNo se puede deshacer. Los documentos que ya estén en OneDrive/Supabase no se borran.\n\nEscribe el código ${c} para confirmar:`);
    if (t === null) return;
    if (t.trim().toUpperCase() !== c) { toast('El código no coincide: no se ha borrado nada'); return; }
    for (const p of e.presentadas || []) if (p.pdf) { try { await borrarPdf(p.pdf); } catch { /* sin PDF local */ } }
    for (const k of Object.keys(estado.lotes)) if (estado.lotes[k].empresa === c) delete estado.lotes[k];
    for (const k of Object.keys(estado.extras || {})) if (k.startsWith(c + '|')) delete estado.extras[k];
    for (const k of Object.keys(estado.nominas || {})) if (k.startsWith(c + '|')) delete estado.nominas[k];
    delete estado.empresas[c];
    S.empresa = ''; S.sel = ''; S.empTab = 'gen';
    await guardar(); render(); toast(`Empresa ${c} borrada`);
  });
  on('#neLogo', 'onchange', async (ev) => { // el logo se reduce y se guarda al crear la empresa
    const f = ev.target.files[0]; if (!f) return;
    const img = new Image(); img.src = URL.createObjectURL(f); await img.decode();
    const k = Math.min(1, 320 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    S.neLogo = c.toDataURL('image/png'); $('#neLogoVista').innerHTML = `<img src="${S.neLogo}" alt="Logo">`;
  });
  on('#neCrear', 'onclick', async () => {
    const c = $('#neCodigo').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, ''), msg = (t) => { $('#neMsg').textContent = t; };
    if (c.length < 2) return msg('El código debe tener al menos 2 letras o números (p. ej. HER).');
    if (estado.empresas[c]) return msg(`Ya existe una empresa con el código ${c}.`);
    if (!AL.puedeEscribir()) return msg('Tu rol solo permite consultar.');
    const nombre = $('#neNombre').value.trim() || c, nif = $('#neNif').value.trim().toUpperCase().replace(/\s+/g, ''), tipo = $('#neTipo').value;
    const iban = $('#neIban').value.replace(/\s+/g, '').toUpperCase();
    if (iban && !ibanValido(iban)) return msg('El IBAN no es válido (comprueba los dígitos).');
    estado.empresas[c] = { nombre, ...(nif ? { nif } : {}), ...(tipo ? { tipo } : {}), ...(iban ? { iban } : {}), ...(S.neLogo ? { logo: S.neLogo } : {}) };
    S.neLogo = '';
    S.empresa = c; S.sel = ''; S.crearEmpresa = false; S.empTab = 'gen';
    await guardar(); render(); toast(`Empresa ${c} creada`);
  });
  on('#logoF', 'onchange', async (ev) => {
    const f = ev.target.files[0]; if (!f) return;
    if (!estado.empresas[S.empresa]) { toast('Primero indica el código de la empresa'); return; }
    const img = new Image(); img.src = URL.createObjectURL(f);
    await img.decode();
    const k = Math.min(1, 320 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    estado.empresas[S.empresa].logo = c.toDataURL('image/png');
    await guardar(); render(); toast('Logo guardado');
  });
  on('#logoQ', 'onclick', async () => { delete estado.empresas[S.empresa].logo; await guardar(); render(); });
  A.querySelectorAll('[data-t111]').forEach((e) => (e.onchange = async () => {
    const v = parseFloat(e.value.replace(/\./g, '').replace(',', '.')) || 0;
    (extra().t111 ||= {})[e.dataset.t111] = v; await guardar(); render();
  }));
}

(async () => {
  if (AL.cfg.modo === 'local') await AL.arrancarLocal(8); // si hay que usar el servidor de este equipo y no está en marcha, se arranca solo
  await cargar();
  const emps = Object.keys(estado.empresas);
  S.vista = 'panel'; // al abrir la aplicación se ve el panel de la empresa
  render();
  window.__app = { S, estado, importarBuffer, render, datos, calcular303, calcular349, guardar, PF };
})();































