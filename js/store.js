// Almacén de datos. Cada empresa tiene sus lotes de líneas importadas por libro y mes.
import { activo, guardarEstadoRemoto, cargarEstadoRemoto } from './almacen.js?v=2';
const DB = 'contabilidad-v2', ST = 'kv';
const abrir = () => new Promise((ok, ko) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(ST);
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
});
async function op(modo, f) {
  const db = await abrir();
  return new Promise((ok, ko) => {
    const t = db.transaction(ST, modo), s = t.objectStore(ST), q = f(s);
    t.oncomplete = () => ok(q && q.result);
    t.onerror = () => ko(t.error);
  });
}

const VACIO = () => ({ empresas: {}, lotes: {}, terceros: {}, extras: {}, nominas: {}, mayor: {}, sii: {} });
export const estado = VACIO();

// Con un destino activo (OneDrive o Supabase) NADA se guarda de forma persistente en el navegador: los datos y los PDF
// van solo al destino (protección de datos). Sin destino se usa IndexedDB como antes.
export const estadoCarga = { fallo: '', login: false }; // mensaje si no se pudieron leer los datos del destino
export async function cargar() {
  estadoCarga.fallo = ''; estadoCarga.login = false;
  try { navigator.storage?.persist?.(); } catch { /* da igual */ } // pide que el navegador no borre los datos guardados por falta de espacio o limpieza
  if (activo()) {
    try { const o = await cargarEstadoRemoto(); Object.assign(estado, VACIO(), o || {}); }
    catch (e) { Object.assign(estado, VACIO()); estadoCarga.fallo = e.message; estadoCarga.login = e.code === 'LOGIN'; }
    return;
  }
  const e = await op('readonly', (s) => s.get('estado'));
  Object.assign(estado, VACIO(), e || {});
}
// los guardados se hacen de uno en uno (cola): dos a la vez sobre el mismo archivo podían dejar restos del anterior
let colaGuardado = Promise.resolve();
const guardarAhora = async () => {
  if (activo()) { if (estadoCarga.fallo) return; await guardarEstadoRemoto(estado); return; }
  return op('readwrite', (s) => s.put(JSON.parse(JSON.stringify(estado)), 'estado'));
};
export const guardar = () => (colaGuardado = colaGuardado.then(guardarAhora, guardarAhora));
export async function borrarTodo() {
  Object.assign(estado, VACIO());
  await op('readwrite', (s) => s.delete('estado'));
}
// borra TODO lo que haya guardado en este navegador (datos y PDF), para usarlo tras pasar los datos al destino
export async function borrarDatosDelNavegador() {
  await op('readwrite', (s) => s.clear());
}
// lecturas directas del navegador (para pasar lo que hay a un destino)
export const estadoLocal = () => op('readonly', (s) => s.get('estado'));
export const pdfLocal = (id) => op('readonly', (s) => s.get('pdf:' + id));
export const hayDatosEnNavegador = async () => !!(await op('readonly', (s) => s.get('estado')));

// PDFs de autoliquidaciones presentadas: en el navegador se guardan como Blob; con destino activo van solo al destino
export const guardarPdf = (id, blob) => (activo() ? Promise.resolve() : op('readwrite', (s) => s.put(blob, 'pdf:' + id)));
export const leerPdf = (id) => (activo() ? Promise.resolve(null) : op('readonly', (s) => s.get('pdf:' + id)));
export const borrarPdf = (id) => (activo() ? Promise.resolve() : op('readwrite', (s) => s.delete('pdf:' + id)));
export function ponerLote(empresa, origen, periodo, archivo, lineas) {
  if (!estado.empresas[empresa]) estado.empresas[empresa] = { nombre: empresa };
  estado.lotes[`${empresa}|${origen}|${periodo}`] = { empresa, origen, periodo, archivo, lineas, importado: new Date().toISOString() };
}

// Todas las líneas de una empresa en uno o varios meses (periodos = ['2022-01'])
export function lineasDe(empresa, periodos) {
  const out = [];
  for (const [k, l] of Object.entries(estado.lotes)) {
    if (l.empresa === empresa && periodos.includes(l.periodo)) for (const ln of l.lineas) out.push({ ...ln, _k: k }); // _k: lote de origen (para poder editar la línea)
  }
  return out;
}export const periodosDe = (empresa) =>
  [...new Set(Object.values(estado.lotes).filter((l) => l.empresa === empresa).map((l) => l.periodo))].sort();
