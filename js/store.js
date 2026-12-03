// Almacén local en el navegador (IndexedDB). Cada empresa tiene sus lotes de líneas importadas por libro y mes.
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

const VACIO = () => ({ empresas: {}, lotes: {}, terceros: {}, extras: {}, nominas: {} });
export const estado = VACIO();

export async function cargar() {
  const e = await op('readonly', (s) => s.get('estado'));
  Object.assign(estado, VACIO(), e || {});
}
// hooks.alGuardar: lo rellena la aplicación para copiar los datos al destino elegido (carpeta o Supabase)
export const hooks = { alGuardar: null };
export const guardar = async () => { const r = await op('readwrite', (s) => s.put(JSON.parse(JSON.stringify(estado)), 'estado')); if (hooks.alGuardar) hooks.alGuardar(); return r; };
export async function borrarTodo() {
  Object.assign(estado, VACIO());
  await op('readwrite', (s) => s.delete('estado'));
}

// PDFs de autoliquidaciones presentadas: se guardan como Blob en el mismo almacén, aparte del estado
export const guardarPdf = (id, blob) => op('readwrite', (s) => s.put(blob, 'pdf:' + id));
export const leerPdf = (id) => op('readonly', (s) => s.get('pdf:' + id));
export const borrarPdf = (id) => op('readwrite', (s) => s.delete('pdf:' + id));

export function ponerLote(empresa, origen, periodo, archivo, lineas) {
  if (!estado.empresas[empresa]) estado.empresas[empresa] = { nombre: empresa };
  estado.lotes[`${empresa}|${origen}|${periodo}`] = { empresa, origen, periodo, archivo, lineas, importado: new Date().toISOString() };
}

// Todas las líneas de una empresa en uno o varios meses (periodos = ['2022-01'])
export function lineasDe(empresa, periodos) {
  const out = [];
  for (const l of Object.values(estado.lotes)) {
    if (l.empresa === empresa && periodos.includes(l.periodo)) out.push(...l.lineas);
  }
  return out;
}
export const periodosDe = (empresa) =>
  [...new Set(Object.values(estado.lotes).filter((l) => l.empresa === empresa).map((l) => l.periodo))].sort();
