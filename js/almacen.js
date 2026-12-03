// Dónde se guarda todo (datos, PDF, Excel): en el navegador (por defecto), en una carpeta (OneDrive\CLAUDE\CONTAGESTION) o en Supabase.
//
// Estructura de carpetas / rutas de storage (igual en la carpeta y en el bucket):
//   _datos/estado.json                      todos los datos de la aplicación (empresas, libros, presentadas, nóminas…)
//   <EMPRESA>/<EJERCICIO>/PRESENTADAS/      PDF de las autoliquidaciones presentadas        (p. ej. HER/2025/PRESENTADAS/MOD_303_12.pdf)
//   <EMPRESA>/<EJERCICIO>/NOMINAS/          Excel de costes salariales
//   <EMPRESA>/<EJERCICIO>/LIBROS_IVA/       Excel de los libros de IVA (soportado y repercutido)
//   <EMPRESA>/<EJERCICIO>/OTROS/            cualquier otro documento
const CLAVE = 'almacen-v1', DB = 'contabilidad-almacen', ST = 'handles';

export const RUTA_ONEDRIVE = 'OneDrive\\CLAUDE\\CONTAGESTION';
export const TIPOS = { PRESENTADAS: 'PDF de autoliquidaciones presentadas', NOMINAS: 'Excel de costes salariales', LIBROS_IVA: 'Excel de libros de IVA', OTROS: 'Otros documentos' };

// ---- configuración (localStorage; la contraseña de Supabase NO se guarda) ----
export const cfg = (() => { try { return JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch { return {}; } })();
cfg.modo ||= 'navegador';
cfg.supabase ||= { url: '', key: '', bucket: 'documentos', email: '' };
export const guardarCfg = () => localStorage.setItem(CLAVE, JSON.stringify(cfg));

// ---- ruta de un documento ----
const limpia = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
export const rutaDoc = ({ empresa, ej, tipo = 'OTROS', nombre }) => [limpia(empresa || 'SIN_EMPRESA'), String(ej || 'SIN_EJERCICIO'), tipo, limpia(nombre)].join('/');

// ---- carpeta (File System Access API; en Chrome/Edge) ----
const idb = () => new Promise((ok, ko) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
const idbOp = async (modo, f) => { const db = await idb(); return new Promise((ok, ko) => { const t = db.transaction(ST, modo), q = f(t.objectStore(ST)); t.oncomplete = () => ok(q && q.result); t.onerror = () => ko(t.error); }); };
let raiz = null; // FileSystemDirectoryHandle
export const soportaCarpeta = () => typeof window.showDirectoryPicker === 'function';
export async function elegirCarpeta() {
  const h = await window.showDirectoryPicker({ mode: 'readwrite', id: 'claude-contabilidad', startIn: 'documents' });
  raiz = h; cfg.carpeta = h.name; guardarCfg();
  await idbOp('readwrite', (s) => s.put(h, 'raiz'));
  return h;
}
export async function reconectarCarpeta(pedir = true) {
  const h = raiz || await idbOp('readonly', (s) => s.get('raiz'));
  if (!h) return null;
  let p = await h.queryPermission({ mode: 'readwrite' });
  if (p !== 'granted' && pedir) p = await h.requestPermission({ mode: 'readwrite' });
  if (p !== 'granted') return null;
  raiz = h; return h;
}
export const usarRaiz = (h) => { raiz = h; }; // para pruebas (OPFS)
async function dirDe(ruta, crear) {
  let d = raiz; const partes = ruta.split('/').filter(Boolean); const nombre = partes.pop();
  for (const p of partes) d = await d.getDirectoryHandle(p, { create: crear });
  return { d, nombre };
}
async function escribirCarpeta(ruta, blob) {
  const { d, nombre } = await dirDe(ruta, true);
  const w = await (await d.getFileHandle(nombre, { create: true })).createWritable();
  await w.write(blob); await w.close();
}
async function leerCarpeta(ruta) {
  try { const { d, nombre } = await dirDe(ruta, false); return await (await d.getFileHandle(nombre)).getFile(); } catch { return null; }
}

// ---- Supabase (REST, sin librerías) ----
let token = '';
const S = () => cfg.supabase;
const base = () => S().url.replace(/\/+$/, '');
const cab = (extra = {}) => ({ apikey: S().key, Authorization: `Bearer ${token || S().key}`, ...extra });
export async function loginSupabase(password) {
  if (!S().email) { token = ''; return 'Sin usuario: se usa la clave pública (anon) como acceso.'; }
  const r = await fetch(`${base()}/auth/v1/token?grant_type=password`, { method: 'POST', headers: { apikey: S().key, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: S().email, password }) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error_description || j.msg || 'No se pudo iniciar sesión');
  token = j.access_token; return 'Sesión iniciada como ' + S().email;
}
const rutaSb = (ruta) => ruta.split('/').map(encodeURIComponent).join('/');
async function escribirSupabase(ruta, blob) {
  const r = await fetch(`${base()}/storage/v1/object/${S().bucket}/${rutaSb(ruta)}`, { method: 'POST', headers: cab({ 'x-upsert': 'true', 'Content-Type': blob.type || 'application/octet-stream' }), body: blob });
  if (!r.ok) throw new Error('Supabase (archivos): ' + (await r.text()).slice(0, 160));
}
async function leerSupabase(ruta) {
  const r = await fetch(`${base()}/storage/v1/object/authenticated/${S().bucket}/${rutaSb(ruta)}`, { headers: cab() });
  return r.ok ? await r.blob() : null;
}
async function guardarEstadoSupabase(obj) {
  const r = await fetch(`${base()}/rest/v1/app_estado?on_conflict=clave`, { method: 'POST', headers: cab({ 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' }), body: JSON.stringify([{ clave: 'estado', valor: obj, actualizado: new Date().toISOString() }]) });
  if (!r.ok) throw new Error('Supabase (datos): ' + (await r.text()).slice(0, 160));
}
async function cargarEstadoSupabase() {
  const r = await fetch(`${base()}/rest/v1/app_estado?clave=eq.estado&select=valor`, { headers: cab() });
  if (!r.ok) throw new Error('Supabase (datos): ' + (await r.text()).slice(0, 160));
  const j = await r.json(); return j[0] ? j[0].valor : null;
}

// ---- servidor local en este equipo (sin permisos que repetir): servidor-local/servidor.js ----
cfg.local ||= { url: 'http://127.0.0.1:8787', token: '' };
const cabLocal = () => (cfg.local.token ? { Authorization: 'Bearer ' + cfg.local.token } : {});
const urlLocal = (ruta) => `${cfg.local.url.replace(/\/+$/, '')}/api/doc?ruta=${encodeURIComponent(ruta)}`;
async function escribirLocal(ruta, blob) {
  let r; try { r = await fetch(urlLocal(ruta), { method: 'PUT', body: blob, headers: cabLocal() }); } catch { throw new Error('El servidor local no responde (¿está iniciado? Ejecuta iniciar-servidor.bat)'); }
  if (!r.ok) throw new Error('Servidor local: ' + (await r.text()).slice(0, 120));
}
async function leerLocal(ruta) {
  // 404 = todavía no existe (null); cualquier otro fallo se propaga para no confundir «servidor caído» con «sin datos»
  let r; try { r = await fetch(urlLocal(ruta), { headers: cabLocal() }); } catch { throw new Error('El servidor no responde (¿está iniciado?)'); }
  if (r.status === 404) return null;
  if (r.status === 401) throw new Error('El servidor pide una clave de acceso y no es correcta (o falta)');
  if (!r.ok) throw new Error('Servidor: ' + r.status);
  return await r.blob();
}
export async function pingLocal() {
  try {
    const r = await fetch(`${cfg.local.url.replace(/\/+$/, '')}/api/ping`, { headers: cabLocal() });
    if (r.status === 401) throw new Error('El servidor pide una clave de acceso y no es correcta (o falta)');
    return r.ok ? (await r.json()).carpeta : null;
  } catch (e) { if (/clave/.test(e.message)) throw e; return null; }
}

// ---- interfaz común ----
export const activo = () => ['carpeta', 'supabase', 'local'].includes(cfg.modo);
export async function guardarDoc(ruta, blob) {
  if (cfg.modo === 'local') return escribirLocal(ruta, blob);
  if (cfg.modo === 'carpeta') { if (!raiz && !(await reconectarCarpeta(false))) throw new Error('La carpeta no está conectada (pulsa «Reconectar»)'); return escribirCarpeta(ruta, blob); }
  if (cfg.modo === 'supabase') return escribirSupabase(ruta, blob);
}
export async function leerDoc(ruta) {
  if (cfg.modo === 'local') return leerLocal(ruta);
  if (cfg.modo === 'carpeta') { if (!raiz && !(await reconectarCarpeta(false))) return null; return leerCarpeta(ruta); }
  if (cfg.modo === 'supabase') return leerSupabase(ruta);
  return null;
}
export async function guardarEstadoRemoto(estado) {
  if (cfg.modo === 'local') return escribirLocal('_datos/estado.json', new Blob([JSON.stringify(estado)], { type: 'application/json' }));
  if (cfg.modo === 'carpeta') return guardarDoc('_datos/estado.json', new Blob([JSON.stringify(estado)], { type: 'application/json' }));
  if (cfg.modo === 'supabase') return guardarEstadoSupabase(estado);
}
export async function cargarEstadoRemoto() {
  if (cfg.modo === 'local') { const f = await leerLocal('_datos/estado.json'); return f ? JSON.parse(await f.text()) : null; }
  if (cfg.modo === 'carpeta') { const f = await leerDoc('_datos/estado.json'); return f ? JSON.parse(await f.text()) : null; }
  if (cfg.modo === 'supabase') return cargarEstadoSupabase();
  return null;
}
export async function probar() {
  if (cfg.modo === 'local') {
    const c = await pingLocal(); if (!c) throw new Error('El servidor local no responde: ejecuta iniciar-servidor.bat (carpeta servidor-local)');
    await escribirLocal('_datos/prueba.txt', new Blob(['ok ' + new Date().toISOString()])); return `Servidor local conectado: se guarda en la carpeta «${c}»`;
  }
  if (cfg.modo === 'carpeta') {
    if (!raiz && !(await reconectarCarpeta(true))) throw new Error('No hay carpeta conectada');
    await escribirCarpeta('_datos/prueba.txt', new Blob(['ok ' + new Date().toISOString()])); return `Carpeta «${raiz.name}»: escritura correcta`;
  }
  if (cfg.modo === 'supabase') {
    if (!S().url || !S().key) throw new Error('Faltan la URL y la clave');
    await escribirSupabase('_datos/prueba.txt', new Blob(['ok ' + new Date().toISOString()], { type: 'text/plain' }));
    const r = await fetch(`${base()}/rest/v1/app_estado?select=clave&limit=1`, { headers: cab() });
    if (!r.ok) throw new Error('La tabla app_estado no responde (¿has ejecutado el SQL?): ' + (await r.text()).slice(0, 120));
    return 'Supabase: archivos y datos correctos';
  }
  return 'Se guarda solo en este navegador';
}

export const SQL_SUPABASE = `-- Ejecutar una vez en Supabase › SQL Editor
create table if not exists app_estado (
  clave text primary key,
  valor jsonb not null,
  actualizado timestamptz default now()
);
alter table app_estado enable row level security;
create policy "usuarios autenticados" on app_estado for all to authenticated using (true) with check (true);

insert into storage.buckets (id, name, public) values ('documentos', 'documentos', false) on conflict (id) do nothing;
create policy "documentos de usuarios autenticados" on storage.objects for all to authenticated
  using (bucket_id = 'documentos') with check (bucket_id = 'documentos');
-- Crea también un usuario en Authentication › Users (correo y contraseña) y ponlo en la aplicación.`;
