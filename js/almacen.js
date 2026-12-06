// Dónde se guarda todo (datos, PDF, Excel): en el navegador (por defecto), en una carpeta (OneDrive\CLAUDE\CONTAGESTION) o en Supabase.
//
// Estructura de carpetas / rutas de storage (igual en la carpeta y en el bucket):
//   _datos/estado.json                      todos los datos de la aplicación (empresas, libros, presentadas, nóminas…)
//   <EMPRESA>/<EJERCICIO>/PRESENTADAS/      PDF de las autoliquidaciones presentadas        (p. ej. HER/2025/PRESENTADAS/MOD_303_12.pdf)
//   <EMPRESA>/<EJERCICIO>/NOMINAS/          Excel de costes salariales
//   <EMPRESA>/<EJERCICIO>/LIBROS_IVA/       Excel de los libros de IVA (soportado y repercutido)
//   <EMPRESA>/<EJERCICIO>/CUENTAS/          PDF del mayor contable de D365 (movimientos de las cuentas)
//   <EMPRESA>/<EJERCICIO>/OTROS/            cualquier otro documento
const CLAVE = 'almacen-v1', DB = 'contabilidad-almacen', ST = 'handles';

export const RUTA_ONEDRIVE = 'OneDrive\\CLAUDE\\CONTAGESTION';
export const TIPOS = { CUENTAS: 'PDF del mayor contable (cuentas) de D365', PRESENTADAS: 'PDF de autoliquidaciones presentadas', NOMINAS: 'Excel de costes salariales', LIBROS_IVA: 'Excel de libros de IVA', OTROS: 'Otros documentos' };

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
  token = j.access_token;
  // rol del usuario (tabla perfiles, ver el SQL): sin perfil no se puede escribir
  let rol = '';
  try { const uid = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; const rp = await fetch(`${base()}/rest/v1/perfiles?select=rol&user_id=eq.${uid}`, { headers: cab() }); const jp = await rp.json(); rol = (jp[0] || {}).rol || ''; } catch { /* sin tabla perfiles */ }
  poner({ token: '', usuario: S().email, rol: rol || 'consulta', escribir: rol === 'admin' || rol === 'contable', administrar: rol === 'admin' });
  return `Sesión iniciada como ${S().email} · rol ${rol || 'sin perfil (solo consulta)'}`;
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
// sesión (usuario, rol y clave de sesión): solo dura mientras esté abierta la pestaña del navegador
const SES = 'sesion-v1';
export const sesion = () => { try { return JSON.parse(sessionStorage.getItem(SES) || 'null'); } catch { return null; } };
const poner = (s) => (s ? sessionStorage.setItem(SES, JSON.stringify(s)) : sessionStorage.removeItem(SES));
export const rolActual = () => (sesion() || {}).rol || '';
// sin sesión (servidor sin usuarios, carpeta, navegador) se puede escribir; con rol «consulta» no
export const puedeEscribir = () => { const s = sesion(); if (!s) return true; return s.escribir !== undefined ? !!s.escribir : (s.rol === 'admin' || s.rol === 'contable'); };
export const puedeAdministrar = () => { const s = sesion(); if (!s) return false; return s.administrar !== undefined ? !!s.administrar : s.rol === 'admin'; };
const cabLocal = () => { const s = sesion(); const t = (s && s.token && cfg.modo === 'local') ? s.token : cfg.local.token; return t ? { Authorization: 'Bearer ' + t } : {}; };
const urlLocal = (ruta) => `${cfg.local.url.replace(/\/+$/, '')}/api/doc?ruta=${encodeURIComponent(ruta)}`;
const baseLocal = () => cfg.local.url.replace(/\/+$/, '');
// error que pide iniciar sesión (lo recoge la aplicación para enseñar la pantalla de acceso)
const errLogin = (m = 'Hay que iniciar sesión') => Object.assign(new Error(m), { code: 'LOGIN' });
async function escribirLocal(ruta, blob) {
  let r; try { r = await fetch(urlLocal(ruta), { method: 'PUT', body: blob, headers: cabLocal() }); } catch { throw new Error('El servidor local no responde (¿está iniciado? Ejecuta iniciar-servidor.bat)'); }
  if (r.status === 401) { poner(null); throw errLogin('La sesión ha caducado: inicia sesión de nuevo'); }
  if (r.status === 403) throw new Error('Tu rol no permite guardar cambios');
  if (!r.ok) throw new Error('Servidor local: ' + (await r.text()).slice(0, 120));
}
async function leerLocal(ruta) {
  // 404 = todavía no existe (null); cualquier otro fallo se propaga para no confundir «servidor caído» con «sin datos»
  let r; try { r = await fetch(urlLocal(ruta), { headers: cabLocal() }); } catch { throw new Error('El servidor no responde (¿está iniciado?)'); }
  if (r.status === 404) return null;
  if (r.status === 401) { const t = await r.text(); if (/inicia sesi/i.test(t)) { poner(null); throw errLogin(); } throw new Error('El servidor pide una clave de acceso y no es correcta (o falta)'); }
  if (!r.ok) throw new Error('Servidor: ' + r.status);
  return await r.blob();
}
// { carpeta, login }: login = el servidor tiene usuarios y exige iniciar sesión
export async function pingLocal() {
  try {
    const r = await fetch(`${baseLocal()}/api/ping`, { headers: cabLocal() });
    if (r.status === 401) throw new Error('El servidor pide una clave de acceso y no es correcta (o falta)');
    return r.ok ? await r.json() : null;
  } catch (e) { if (/clave/.test(e.message)) throw e; return null; }
}
// Arranca solo el servidor de este equipo: Windows lo abre con el protocolo contabilidad-servidor:// (se registra una vez
// con servidor-local\registrar-arranque.bat). Devuelve true si el servidor responde (antes o después de intentarlo).
export async function arrancarLocal(intentos = 8) {
  if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/i.test(cfg.local.url)) return false;
  const vivo = async () => { try { return !!(await pingLocal()); } catch { return true; } }; // si pide clave, está en marcha
  if (await vivo()) return true;
  const a = document.createElement('a'); a.href = 'contabilidad-servidor://iniciar'; document.body.appendChild(a); a.click(); a.remove();
  for (let i = 0; i < intentos; i++) { await new Promise((r) => setTimeout(r, 700)); if (await vivo()) return true; }
  return false;
}
export async function loginLocal(usuario, clave) {
  let r; try { r = await fetch(`${baseLocal()}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario, clave }) }); } catch { throw new Error('El servidor no responde (¿está iniciado?)'); }
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo iniciar sesión');
  poner({ token: j.token, usuario: j.usuario, rol: j.rol, escribir: j.escribir, administrar: j.administrar }); return j;
}
// primer administrador (solo si el servidor todavía no tiene usuarios y se pide desde el mismo equipo)
export async function primerAdminLocal(usuario, clave) {
  let r; try { r = await fetch(`${baseLocal()}/api/primer-admin`, { method: 'POST', headers: { ...cabLocal(), 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario, clave }) }); } catch { throw new Error('El servidor no responde (¿está iniciado?)'); }
  if (r.status === 404) throw new Error('El servidor es de una versión anterior y no sabe crear usuarios: ejecuta servidor-local\\reiniciar-servidor.bat y vuelve a intentarlo.');
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'No se pudo crear el administrador');
  return loginLocal(usuario, clave);
}
export async function logoutLocal() {
  if (cfg.modo === 'supabase') { token = ''; poner(null); return; }
  try { await fetch(`${baseLocal()}/api/logout`, { method: 'POST', headers: cabLocal() }); } catch { /* da igual */ }
  poner(null);
}
async function apiUsuarios(metodo, cuerpo, query = '') {
  const r = await fetch(`${baseLocal()}/api/usuarios${query}`, { method: metodo, headers: { ...cabLocal(), 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Error ' + r.status); return j;
}
async function apiRoles(metodo, cuerpo, query = '') {
  const r = await fetch(`${baseLocal()}/api/roles${query}`, { method: metodo, headers: { ...cabLocal(), 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Error ' + r.status); return j;
}
export const rolesLocal = () => apiRoles('GET');
export const guardarRolLocal = (o) => apiRoles('POST', o);
export const borrarRolLocal = (n) => apiRoles('DELETE', null, '?rol=' + encodeURIComponent(n));
export const usuariosLocal = () => apiUsuarios('GET');
export const guardarUsuarioLocal = (o) => apiUsuarios('POST', o);
export const borrarUsuarioLocal = (n) => apiUsuarios('DELETE', null, '?usuario=' + encodeURIComponent(n));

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
// borra un documento del destino (carpeta, Supabase o servidor local); sin destino no hace nada
export async function borrarDoc(ruta) {
  if (cfg.modo === 'local') { let r; try { r = await fetch(urlLocal(ruta), { method: 'DELETE', headers: cabLocal() }); } catch { throw new Error('El servidor local no responde'); } if (!r.ok && r.status !== 404) throw new Error('Servidor local: ' + r.status); return; }
  if (cfg.modo === 'carpeta') { if (!raiz && !(await reconectarCarpeta(false))) throw new Error('La carpeta no está conectada'); try { const { d, nombre } = await dirDe(ruta, false); await d.removeEntry(nombre); } catch (e) { if (e.name !== 'NotFoundError') throw e; } return; }
  if (cfg.modo === 'supabase') { const r = await fetch(`${base()}/storage/v1/object/${S().bucket}`, { method: 'DELETE', headers: cab({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: [ruta] }) }); if (!r.ok) throw new Error('Supabase: ' + (await r.text()).slice(0, 120)); }
}// nombres de los archivos de una carpeta del almacén (solo servidor local o carpeta del equipo; en los demás modos, ninguno)
export async function listarDocs(ruta) {
  try {
    if (cfg.modo === 'local') { const r = await fetch(`${baseLocal()}/api/lista?ruta=${encodeURIComponent(ruta)}`, { headers: cabLocal() }); return r.ok ? await r.json() : []; }
    if (cfg.modo === 'carpeta') {
      if (!raiz && !(await reconectarCarpeta(false))) return [];
      let d = raiz; for (const p of ruta.split('/').filter(Boolean)) d = await d.getDirectoryHandle(p);
      const out = []; for await (const [n, h] of d.entries()) if (h.kind === 'file') out.push(n); return out;
    }
  } catch { /* la carpeta todavía no existe */ }
  return [];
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
    const p = await pingLocal(); if (!p) throw new Error('El servidor no responde: ejecuta iniciar-servidor.bat (carpeta servidor-local) o revisa la dirección');
    if (p.login && !sesion()) throw errLogin('El servidor tiene usuarios: inicia sesión para continuar');
    if (!puedeEscribir()) return `Servidor conectado (carpeta «${p.carpeta}»). Tu rol (${rolActual()}) solo permite consultar.`;
    await escribirLocal('_datos/prueba.txt', new Blob(['ok ' + new Date().toISOString()])); return `Servidor conectado: se guarda en la carpeta «${p.carpeta}»${sesion() ? ` · usuario ${sesion().usuario} (${sesion().rol})` : ''}`;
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

export const SQL_SUPABASE = `-- Ejecutar una vez en Supabase › SQL Editor.  Roles: admin (todo), contable (lee y escribe), consulta (solo lee)
create table if not exists perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null check (rol in ('admin','contable','consulta'))
);
alter table perfiles enable row level security;
create or replace function rol_actual() returns text language sql stable security definer set search_path = public
  as $$ select rol from perfiles where user_id = auth.uid() $$;
create policy "ver mi perfil" on perfiles for select to authenticated using (user_id = auth.uid() or rol_actual() = 'admin');
create policy "admin gestiona perfiles" on perfiles for all to authenticated using (rol_actual() = 'admin') with check (rol_actual() = 'admin');

create table if not exists app_estado (
  clave text primary key,
  valor jsonb not null,
  actualizado timestamptz default now()
);
alter table app_estado enable row level security;
create policy "leer datos" on app_estado for select to authenticated using (rol_actual() is not null);
create policy "escribir datos" on app_estado for insert to authenticated with check (rol_actual() in ('admin','contable'));
create policy "modificar datos" on app_estado for update to authenticated using (rol_actual() in ('admin','contable')) with check (rol_actual() in ('admin','contable'));
create policy "borrar datos" on app_estado for delete to authenticated using (rol_actual() in ('admin','contable'));

insert into storage.buckets (id, name, public) values ('documentos', 'documentos', false) on conflict (id) do nothing;
create policy "leer documentos" on storage.objects for select to authenticated using (bucket_id = 'documentos' and rol_actual() is not null);
create policy "escribir documentos" on storage.objects for insert to authenticated with check (bucket_id = 'documentos' and rol_actual() in ('admin','contable'));
create policy "modificar documentos" on storage.objects for update to authenticated using (bucket_id = 'documentos' and rol_actual() in ('admin','contable'));
create policy "borrar documentos" on storage.objects for delete to authenticated using (bucket_id = 'documentos' and rol_actual() in ('admin','contable'));

-- Después: crea los usuarios en Authentication › Users y da de alta su rol (el primero, admin):
--   insert into perfiles (user_id, rol) values ('<id del usuario>', 'admin');`;