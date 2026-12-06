// Registro Mercantil (portado de ContaGestión): datos registrales, titularidad real, organigrama, cuentas anuales presentadas,
// escrituras, actas, socios, libros y plazos registrales. Todo se guarda en la empresa (estado.empresas[x].rm).
export const RM_TABS = [['dreg', 'Datos Registrales'], ['trl', 'Titularidad Real'], ['acc', 'Organigrama'], ['rmca', 'Cuentas Anuales Presentadas'], ['rmesc', 'Escrituras'], ['rmactas', 'Actas'], ['rmsocios', 'Socios'], ['rmlibros', 'Libros'], ['rmobl', 'Plazos registrales']];

const DREG_CAMPOS = [['denominacion', 'Denominación social'], ['formaSocial', 'Forma social'], ['nif', 'NIF'], ['irus', 'IRUS'], ['euid', 'EUID'], ['cnae', 'CNAE'], ['cnaeDesc', 'Actividad (CNAE)'], ['nace', 'NACE'], ['naceDesc', 'Actividad (NACE)'],
  ['registro', 'Registro Mercantil'], ['tomo', 'Tomo'], ['libro', 'Libro'], ['folio', 'Folio'], ['seccion', 'Sección'], ['hoja', 'Hoja registral (hoja social)'], ['inscripcion', 'Inscripción'], ['lei', 'LEI'], ['web', 'Página web'],
  ['estado', 'Estado'], ['domicilio', 'Domicilio social'], ['fconst', 'Fecha de constitución'], ['notario', 'Notario (constitución)'], ['protocolo', 'Nº de protocolo']];
const COMUNES = [['instancia', 'Instancia'], ['acuse', 'Acuse de entrada'], ['nota', 'Nota de despacho'], ['asiento', 'Asiento']];
const DOCS = {
  rmca: [['cuentas', 'Cuentas anuales depositadas'], ['acuse', 'Acuse de entrada'], ['nota', 'Nota de despacho']],
  rmactas: [['libro', 'Libro de actas'], ...COMUNES],
  rmsocios: [['libro', 'Libro registro de socios'], ['escritura', 'Escritura o contrato de compraventa'], ['titular', 'Titularidad real'], ...COMUNES.slice(0, 3)],
  rmlibros: [['diario', 'Libro diario'], ['mayor', 'Libro mayor'], ['sys', 'Balance de sumas y saldos'], ['bsit', 'Balance de situación'], ...COMUNES],
};
const LISTAS = {
  trl: { clave: 'titulares', tit: 'Titulares reales', vacio: 'Sin titulares reales: añade uno.', cols: [['nombre', 'Apellidos y nombre', 'txt', 28], ['doc', 'Documento (NIF/NIE)', 'txt', 12], ['pais', 'País', 'txt', 10], ['pct', '% capital', 'num', 8], ['voto', '% voto', 'num', 8], ['tipo', 'Tipo de titularidad', 'sel', 0, ['Capital > 25 %', 'Derechos de voto > 25 %', 'Control por otros medios', 'Administrador / alta dirección']], ['desde', 'Desde', 'date', 0]], nuevo: { tipo: 'Capital > 25 %' } },
  acc: { clave: 'acc', tit: 'Socios y participadas', vacio: 'Sin socios ni participadas: añade una línea.', cols: [['relacion', 'Relación', 'sel', 0, ['Socio', 'Participada']], ['nombre', 'Nombre', 'txt', 30], ['nif', 'NIF', 'txt', 12], ['pct', '% capital', 'num', 8], ['notas', 'Notas', 'txt', 28]], nuevo: { relacion: 'Socio' } },
  rmesc: { clave: 'escrituras', tit: 'Escrituras notariales', vacio: 'Sin escrituras: añade una.', cols: [['fecha', 'Fecha', 'date', 0], ['notario', 'Notario', 'txt', 22], ['protocolo', 'Nº protocolo', 'txt', 10], ['tipo', 'Tipo', 'txt', 18], ['desc', 'Descripción', 'txt', 32]], nuevo: {}, archivo: true },
};
const dregExtraer = (texto, nifEmp) => {
  const T = String(texto || '').replace(/\r/g, ''), R = {}, L = T.split('\n');
  const prim = (rx, f = (m) => m[1], linea) => {
    for (const l of L) { const m = l.match(rx); if (m) { const v = String(f(m) || '').replace(/\s+/g, ' ').trim(); if (v) return v; } }
    if (linea) return '';
    const m = T.replace(/\n/g, ' ').match(rx); return m ? String(f(m) || '').replace(/\s+/g, ' ').trim() : '';
  };
  const cand = [...T.matchAll(/\b(?:N\.?I\.?F\.?|C\.?I\.?F\.?)(?:\s+de\s+la\s+(?:entidad|sociedad))?\s*(:)?\s*([ABCDEFGHJNPQRSUVW][-\s]?\d{7}[0-9A-J])\b/gi)].map((m) => ({ v: m[2].replace(/[-\s]/g, '').toUpperCase(), dp: !!m[1] }));
  R.nif = (cand.find((x) => x.v === nifEmp) || cand.find((x) => x.dp) || cand[0] || {}).v || '';
  R.irus = prim(/\bIRUS\s*[:.]?\s*(\d{8,16})\b/i);
  R.cnae = prim(/\bCNAE(?:[\s-]*\d{4})?\s*[:.]?\s*(\d{2}\.?\d{0,2}\.?\d?)\b/i);
  R.cnaeDesc = prim(/\bCNAE(?:[\s-]*\d{4})?\s*[:.]?\s*\d{2}\.?\d{0,2}\.?\d?\s*[-–:]?\s*([A-ZÁÉÍÓÚÑa-záéíóúñ][^\n]{3,120}?)(?:\s{2,}|$)/i);
  R.registro = prim(/REGISTRO\s+MERCANTIL\s+(?:DE|DEL)\s+([A-ZÁÉÍÓÚÑa-záéíóúñ' ]{3,40}?)(?:\s{2,}|\.|,|\s+(?:TOMO|HOJA|FOLIO|SECCI|INSCRIP|LIBRO)|$)/i,
    (m) => `Registro Mercantil de ${m[1].trim().replace(/\s+/g, ' ').replace(/\b\w/g, (x) => x.toUpperCase()).replace(/\B\w+/g, (w) => w.toLowerCase())}`);
  R.tomo = prim(/\bTomo\s*[:.]?\s*(\d{1,6})\b/i); R.libro = prim(/\bLibro\s*[:.]?\s*(\d{1,6})\b/i); R.folio = prim(/\bFolio\s*[:.]?\s*(\d{1,6})\b/i);
  R.seccion = prim(/\bSecci[oó]n\s*[:.]?\s*(\d{1,2}[ªa]?|[A-Z]{1,3})\b/i);
  R.hoja = prim(/\b(?:N[ºo°.]*\s*(?:de\s+)?)?Hoja(?:\s+(?:Registral|Social))?(?:\s+n[ºo°.]*)?\s*[:.]?\s*([A-Z]{0,3}[-\s]?\d{1,7})\b/i, (m) => m[1].replace(/\s/g, ''));
  R.formaSocial = prim(/\bForma\s+social\s*:?\s*([^\n]+)/i, undefined, true); R.euid = prim(/\bEUID\s*:?\s*(ES[0-9A-Z.]+)/i);
  R.nace = prim(/\bNACE\s*:?\s*(\d{2}\.?\d{0,2}\.?\d?)\b/i); R.naceDesc = prim(/\bNACE\s*:?\s*\d{2}\.?\d{0,2}\.?\d?\s*[-–:]?\s*([A-Za-z][^\n]{3,120})/i);
  R.estado = prim(/^\s*Estado\s*:?\s*(Vigente|Cancelad[oa]|Extinguid[oa]|En liquidaci[oó]n|Disuelt[oa])\b/i, undefined, true);
  R.web = prim(/\bP[aá]gina\s+Web\s*:?\s*(\S+)/i, undefined, true);
  if (!R.registro) { const m = /Registro\s+Mercantil\s*:\s*([A-ZÁÉÍÓÚÑa-záéíóúñ ]{3,30})/.exec(T); if (m) R.registro = `Registro Mercantil de ${m[1].trim().toLowerCase().replace(/\b\w/g, (x) => x.toUpperCase())}`; }
  ['formaSocial', 'web'].forEach((k) => { if (/^no disponible$/i.test(R[k] || '')) R[k] = ''; });
  R.inscripcion = prim(/\bInscripci[oó]n\s*[:.]?\s*(\d{1,4}[ªa]?)\b/i); R.lei = prim(/\bLEI\s*[:.]?\s*([A-Z0-9]{20})\b/);
  R.denominacion = prim(/\bDenominaci[oó]n(?:\s+de\s+la\s+Entidad|\s+social)?\s*:\s*([A-ZÁÉÍÓÚÑ0-9][^\n]*?)(?=\s{2,}|\s+N\.?I\.?F|\s+C\.?I\.?F|$)/i, undefined, true);
  R.domicilio = prim(/\bDomicilio(?:\s+social)?\s*:\s*([A-ZÁÉÍÓÚÑ0-9][^\n]*?)(?=\s{2,}|\s+C[óo]digo\s+Postal|$)/i, undefined, true);
  R.fconst = prim(/\b(?:Fecha\s+de\s+)?constituci[oó]n\s*[:.]?\s*(\d{1,2}[/.-]\d{1,2}[/.-]\d{4})/i);
  R.notario = prim(/\bNotari[oa](?:\s+autorizante)?\s*[:.]\s*(?:D\.?|D[ñn]a\.?|Don|Do[ñn]a)?\s*([A-ZÁÉÍÓÚÑ][^\n,;:]{4,60})/i);
  R.protocolo = prim(/\bprotocolo\s*(?:n[ºo°.]*|n[uú]mero)?\s*[:.]?\s*(\d[\d.]*)/i);
  // administradores y cargos
  const CARGO = /\b(Presidente|Vicepresidente|Secretario|Vicesecretario|Consejero|Administrador|Apoderado|Liquidador|Director|Gerente|Auditor|Representante)\b.*$/;
  const L2 = T.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()), i = L2.findIndex((l) => /^Administradores y cargos de la sociedad/i.test(l));
  if (i >= 0) { const adm = []; for (const l of L2.slice(i + 1)) { if (!l) continue; if (/^(Domicilio|Nota informativa|Certificaci|Volver)/i.test(l)) break; const m = CARGO.exec(l); if (!m || m.index < 3) continue; adm.push({ nombre: l.slice(0, m.index).replace(/^[•·\-\s]+/, '').trim(), cargo: m[0].trim() }); } if (adm.length) R.admins = adm; }
  Object.keys(R).forEach((k) => { if (!R[k]) delete R[k]; });
  return R;
};

export function crearRegistral(X) {
  const { S, estado, esc, pestañas, guardar, render, toast, guardarPdf, leerPdf, pdfLocal, borrarPdf, copiaDoc, AL, textoArchivo, fechaES } = X;
  const emp = () => estado.empresas[S.empresa];
  const rm = (e) => ((e.rm ||= {}), e.rm);
  const ejer = () => String((/^(\d{4})/.exec(S.sel) || [])[1] || new Date().getFullYear());
  const hoy = () => new Date().toISOString().slice(0, 10);
  let msg = '';
  const nuevoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const inp = (attr, v, o = {}) => `<input class="presin" ${o.type ? `type="${o.type}"` : ''} ${o.num ? 'inputmode="decimal"' : ''} style="text-align:left;width:${o.w || 16}ch" ${attr} value="${esc(v ?? '')}">`;
  const verArch = (a, ej) => (a ? `<a class="lnk" data-rmarch="${esc(a.id)}|${esc(a.nombre)}|${esc(a.tipo || '')}|${esc(ej || '')}">📄 ${esc(a.nombre)}</a>` : '<span class="muted">—</span>');
  const drop = (id, texto) => `<div class="drop noprint" id="${id}">${texto} <button class="btn p" data-rmelegir="${id}">Elegir archivo</button><input type="file" id="${id}F" multiple hidden></div>`;

  async function guardarArchivo(f, ej) {
    const id = nuevoId(); await guardarPdf(id, f);
    copiaDoc({ empresa: S.empresa, ej, tipo: 'REGISTRO_MERCANTIL', nombre: f.name }, f);
    return { id, nombre: f.name, tipo: f.type || '' };
  }

  // ---------- Datos registrales ----------
  function vDreg(e) {
    const r = rm(e), d = r.dreg || {}, admins = r.admins || [];
    return `${drop('dropDreg', 'Suelta aquí el <b>PDF o la captura</b> con los datos registrales (nota simple, certificado IRUS, titularidad real, ficha del Registro Mercantil…): se extraen NIF, IRUS, CNAE, tomo, folio, hoja, domicilio, cargos…')}
    <div class="card cens-aeat"><h3 style="margin-top:0">Datos registrales · ${esc(e.nombre || S.empresa)}</h3>${msg ? `<p class="muted">${esc(msg)}</p>` : ''}
      <div class="cens-wrap"><table class="dash-tab" style="width:auto"><tbody>${DREG_CAMPOS.map(([k, t]) => `<tr><td class="enun">${esc(t)}</td><td>${inp(`data-rmd="${k}"`, d[k], { w: 46 })}</td><td class="muted">${esc((r.orig || {})[k] || '')}</td></tr>`).join('')}</tbody></table></div></div>
    <div class="card cens-aeat"><h3 style="margin-top:0">Administradores y cargos</h3><div class="cens-wrap"><table class="dash-tab" style="width:auto"><thead><tr><th>Nombre</th><th>Cargo</th><th class="noprint"></th></tr></thead><tbody>
      ${admins.map((a, i) => `<tr><td>${inp(`data-rma="${i}|nombre"`, a.nombre, { w: 34 })}</td><td>${inp(`data-rma="${i}|cargo"`, a.cargo, { w: 30 })}</td><td class="noprint"><button class="btn" data-rmadel="${i}">Quitar</button></td></tr>`).join('') || '<tr><td colspan="3" class="muted">Sin cargos registrados.</td></tr>'}</tbody></table></div>
      <div class="bar noprint" style="margin-top:8px"><button class="btn" id="rmAdmAdd">+ Añadir cargo</button></div></div>`;
  }

  // ---------- listas editables (titularidad real, organigrama, escrituras) ----------
  function vLista(id, e) {
    const L = LISTAS[id], r = rm(e), datos = r[L.clave] || [];
    const celda = (x, i, [k, , t, w, ops]) => (t === 'sel' ? `<td><select class="presin" data-rml="${id}|${i}|${k}">${ops.map((o) => `<option${o === x[k] ? ' selected' : ''}>${o}</option>`).join('')}</select></td>`
      : t === 'date' ? `<td class="c">${inp(`data-rml="${id}|${i}|${k}"`, x[k], { type: 'date' })}</td>` : `<td${t === 'num' ? ' class="n"' : ''}>${inp(`data-rml="${id}|${i}|${k}"`, x[k], { w, num: t === 'num' })}</td>`);
    const tot = id === 'trl' || id === 'acc' ? `<p class="muted">Suma de % capital: ${datos.reduce((s, x) => s + (parseFloat(String(x.pct).replace(',', '.')) || 0), 0).toLocaleString('es-ES', { maximumFractionDigits: 2 })} %</p>` : '';
    return `<div class="card cens-aeat"><h3 style="margin-top:0">${esc(L.tit)} · ${esc(e.nombre || S.empresa)} <span class="muted">(${datos.length})</span></h3>
      <div class="cens-wrap" style="overflow:auto"><table class="dash-tab"><thead><tr>${L.cols.map((c) => `<th>${c[1]}</th>`).join('')}${L.archivo ? '<th>Archivo</th>' : ''}<th class="noprint"></th></tr></thead><tbody>
      ${datos.map((x, i) => `<tr>${L.cols.map((c) => celda(x, i, c)).join('')}${L.archivo ? `<td>${verArch(x.archivo, (x.fecha || '').slice(0, 4))} <button class="btn noprint" data-rmlfile="${id}|${i}">Adjuntar</button></td>` : ''}<td class="noprint"><button class="btn" data-rmldel="${id}|${i}">Quitar</button></td></tr>`).join('') || `<tr><td colspan="${L.cols.length + 2}" class="c muted">${esc(L.vacio)}</td></tr>`}</tbody></table></div>
      <div class="bar noprint" style="margin-top:8px"><button class="btn" data-rmladd="${id}">+ Añadir</button></div>${tot}</div>`;
  }

  // ---------- documentos por ejercicio ----------
  function vDocs(id, e) {
    const ej = ejer(), D = ((rm(e).docs || {})[ej] || {})[id] || {}, hecho = DOCS[id].filter(([k]) => D[k] && (D[k].fecha || D[k].ref || D[k].archivo)).length;
    return `${drop('dropDoc', 'Suelta aquí los archivos (PDF o Excel); el hueco se reconoce por el nombre: libro, instancia, acuse, nota, asiento…')}
    <div class="card cens-aeat"><h3 style="margin-top:0">${esc(RM_TABS.find((t) => t[0] === id)[1])} · ejercicio ${esc(ej)} <span class="chip">${hecho} de ${DOCS[id].length}</span></h3>
      <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Documento</th><th>Fecha</th><th>Referencia</th><th>Archivo</th><th class="noprint"></th></tr></thead><tbody>
      ${DOCS[id].map(([k, l]) => `<tr><td class="enun">${esc(l)}</td><td class="c">${inp(`data-rmdoc="${id}|${k}|fecha"`, (D[k] || {}).fecha, { type: 'date' })}</td><td>${inp(`data-rmdoc="${id}|${k}|ref"`, (D[k] || {}).ref, { w: 26 })}</td><td>${verArch((D[k] || {}).archivo, ej)}</td>
        <td class="noprint"><button class="btn" data-rmdfile="${id}|${k}">Adjuntar</button> ${D[k] ? `<button class="btn" data-rmddel="${id}|${k}">Quitar</button>` : ''}</td></tr>`).join('')}</tbody></table></div></div>`;
  }

  // ---------- plazos registrales ----------
  function vObl(e) {
    const ej = +ejer(), docs = (rm(e).docs || {}), dep = ((docs[ej] || {}).rmca || {}), lib = ((docs[ej] || {}).rmlibros || {});
    const fila = (t, f, hecho, nota) => { const d = Math.round((Date.parse(f + 'T00:00:00Z') - Date.now()) / 864e5); return `<tr><td class="enun">${esc(t)}</td><td class="c">${fechaES(f)}</td><td>${hecho ? '<span class="chip" style="background:#EAF3DE;color:#27500A">✓ hecho</span>' : d < 0 ? '<span class="chip" style="background:#FCEBEB;color:#791F1F">vencido</span>' : d <= 30 ? `<span class="chip" style="background:#FAEEDA;color:#633806">en ${d} día(s)</span>` : '<span class="chip">en plazo</span>'}</td><td class="muted">${esc(nota)}</td></tr>`; };
    return `<div class="card cens-aeat"><h3 style="margin-top:0">Plazos registrales · ejercicio ${ej} · ${esc(e.nombre || S.empresa)}</h3><p class="muted">Ejercicio natural (cierre a 31 de diciembre). Se marcan como hechos al adjuntar los documentos en sus pestañas.</p>
      <div class="cens-wrap"><table class="dash-tab"><thead><tr><th>Obligación</th><th>Fecha límite</th><th>Estado</th><th>Referencia</th></tr></thead><tbody>
      ${fila('Legalización de libros contables (diario y actas)', `${ej + 1}-04-30`, !!(lib.diario && (lib.diario.archivo || lib.diario.fecha)), 'Cuatro meses desde el cierre del ejercicio')}
      ${fila('Aprobación de las cuentas anuales por la junta general', `${ej + 1}-06-30`, false, 'Seis meses desde el cierre')}
      ${fila('Depósito de las cuentas anuales en el Registro Mercantil', `${ej + 1}-07-30`, !!(dep.cuentas && (dep.cuentas.archivo || dep.cuentas.fecha)), 'Un mes desde la aprobación de las cuentas')}</tbody></table></div></div>`;
  }

  function vistaRegistral() {
    const e = emp(); if (!e) return '<h2>Registro Mercantil</h2><div class="warn">Elige o crea una empresa.</div>';
    const tab = S.rmTab || 'dreg';
    const cuerpo = tab === 'dreg' ? vDreg(e) : LISTAS[tab] ? vLista(tab, e) : DOCS[tab] ? vDocs(tab, e) : vObl(e);
    return `<h2>Registro Mercantil · ${esc(S.empresa)}</h2>${pestañas('rm', RM_TABS, tab, 'data-rmtab')}${cuerpo}`;
  }

  // ---------- eventos ----------
  const dz = (id, fn) => { const d = document.getElementById(id); if (!d) return; d.ondragover = (ev) => { ev.preventDefault(); d.classList.add('over'); }; d.ondragleave = () => d.classList.remove('over'); d.ondrop = (ev) => { ev.preventDefault(); d.classList.remove('over'); fn([...ev.dataTransfer.files]); }; const f = document.getElementById(id + 'F'); if (f) f.onchange = () => fn([...f.files]); };
  const elegirArchivo = (fn) => { const i = document.createElement('input'); i.type = 'file'; i.onchange = () => i.files[0] && fn(i.files[0]); i.click(); };
  function enlazar() {
    const $$ = (s) => document.querySelectorAll(s), e = emp(); if (!e) return;
    $$('[data-rmtab]').forEach((a) => (a.onclick = () => { S.rmTab = a.dataset.rmtab; msg = ''; render(); }));
    $$('[data-rmelegir]').forEach((b) => (b.onclick = () => document.getElementById(b.dataset.rmelegir + 'F').click()));
    $$('[data-rmd]').forEach((i) => (i.onchange = async () => { const r = rm(e); (r.dreg ||= {})[i.dataset.rmd] = i.value.trim(); (r.orig ||= {})[i.dataset.rmd] = 'A mano'; await guardar(); render(); }));
    $$('[data-rma]').forEach((i) => (i.onchange = async () => { const [n, k] = i.dataset.rma.split('|'); rm(e).admins[+n][k] = i.value.trim(); await guardar(); render(); }));
    $$('[data-rmadel]').forEach((b) => (b.onclick = async () => { rm(e).admins.splice(+b.dataset.rmadel, 1); await guardar(); render(); }));
    const add = document.getElementById('rmAdmAdd'); if (add) add.onclick = async () => { (rm(e).admins ||= []).push({ nombre: '', cargo: '' }); await guardar(); render(); };
    dz('dropDreg', async (files) => {
      const r = rm(e), d = (r.dreg ||= {}); const nifEmp = String(e.nif || '').toUpperCase().replace(/^ES/, '');
      for (const f of files) {
        try { msg = `Leyendo ${f.name}…`; render(); const R = dregExtraer(await textoArchivo(f, (m) => { msg = m; render(); }), nifEmp);
          const { admins, ...campos } = R; Object.entries(campos).forEach(([k, v]) => { d[k] = v; (r.orig ||= {})[k] = f.name; }); if (admins) r.admins = admins;
          msg = `${f.name}: ${Object.keys(campos).length} dato(s) leídos${Object.keys(campos).length ? '' : ' · revisa el archivo'}`;
        } catch (err) { msg = `${f.name}: no se ha podido leer (${err.message})`; }
      }
      await guardar(); render();
    });
    // listas
    $$('[data-rml]').forEach((i) => (i.onchange = async () => { const [id, n, k] = i.dataset.rml.split('|'); rm(e)[LISTAS[id].clave][+n][k] = i.value.trim(); await guardar(); render(); }));
    $$('[data-rmladd]').forEach((b) => (b.onclick = async () => { const L = LISTAS[b.dataset.rmladd]; (rm(e)[L.clave] ||= []).push({ ...L.nuevo }); await guardar(); render(); }));
    $$('[data-rmldel]').forEach((b) => (b.onclick = async () => { const [id, n] = b.dataset.rmldel.split('|'), L = LISTAS[id]; if (!confirm('¿Quitar esta línea?')) return; const [q] = rm(e)[L.clave].splice(+n, 1); if (q && q.archivo) await borrarPdf(q.archivo.id); await guardar(); render(); }));
    $$('[data-rmlfile]').forEach((b) => (b.onclick = () => elegirArchivo(async (f) => { const [id, n] = b.dataset.rmlfile.split('|'), x = rm(e)[LISTAS[id].clave][+n]; x.archivo = await guardarArchivo(f, (x.fecha || '').slice(0, 4)); await guardar(); render(); })));
    // documentos por ejercicio
    const docDe = (id, create) => { const r = rm(e), ej = ejer(); if (!create) return (((r.docs || {})[ej] || {})[id]) || {}; return ((((r.docs ||= {})[ej] ||= {})[id]) ||= {}); };
    $$('[data-rmdoc]').forEach((i) => (i.onchange = async () => { const [id, k, c] = i.dataset.rmdoc.split('|'); (docDe(id, true)[k] ||= {})[c] = i.value.trim(); await guardar(); render(); }));
    $$('[data-rmddel]').forEach((b) => (b.onclick = async () => { const [id, k] = b.dataset.rmddel.split('|'), D = docDe(id, true); if (!confirm('¿Quitar este documento?')) return; if (D[k] && D[k].archivo) await borrarPdf(D[k].archivo.id); delete D[k]; await guardar(); render(); }));
    $$('[data-rmdfile]').forEach((b) => (b.onclick = () => elegirArchivo(async (f) => { const [id, k] = b.dataset.rmdfile.split('|'); (docDe(id, true)[k] ||= {}).archivo = await guardarArchivo(f, ejer()); await guardar(); render(); })));
    dz('dropDoc', async (files) => {
      const id = S.rmTab; let n = 0; const slots = DOCS[id].map(([k]) => k);
      for (const f of files) {
        const nom = f.name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
        const k = slots.find((s) => ({ libro: /libro/, instancia: /instancia/, acuse: /acuse/, nota: /nota/, asiento: /asiento/, diario: /diario/, mayor: /mayor/, sys: /sumas|\bsys\b/, bsit: /bsit|situacion/, cuentas: /cuentas|deposito/, escritura: /escritura|compraventa/, titular: /titular/ })[s]?.test(nom)) || (id === 'rmca' ? 'cuentas' : null);
        if (!k) { msg = `${f.name}: no sé en qué hueco va; usa «Adjuntar» en la fila`; continue; }
        (docDe(id, true)[k] ||= {}).archivo = await guardarArchivo(f, ejer()); n++;
      }
      if (n) msg = `${n} archivo(s) colocado(s)`; await guardar(); render();
    });
    // abrir archivos
    $$('[data-rmarch]').forEach((a) => (a.onclick = async () => {
      const [id, nombre, tipo, ej] = a.dataset.rmarch.split('|'), w = window.open('', '_blank');
      let b = await leerPdf(id); if (!b) { try { b = await pdfLocal(id); } catch {} }
      if (!b && AL.activo()) { try { b = await AL.leerDoc(AL.rutaDoc({ empresa: S.empresa, ej, tipo: 'REGISTRO_MERCANTIL', nombre })); } catch {} }
      if (!b) { if (w) w.close(); toast('No se encuentra el archivo en el destino ni en este navegador.'); return; }
      const t = tipo || (/\.pdf$/i.test(nombre) ? 'application/pdf' : ''), blob = new Blob([b], { type: t }), url = URL.createObjectURL(blob);
      if (/pdf|image/.test(t)) { if (w) w.location = url; else window.open(url, '_blank'); } else { if (w) w.close(); const l = document.createElement('a'); l.href = url; l.download = nombre; l.click(); }
    }));
  }
  return { vistaRegistral, enlazar };
}
