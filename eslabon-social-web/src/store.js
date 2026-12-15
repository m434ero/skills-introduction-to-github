'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const config = require('./config');

const MAX_FILE_BYTES = 5 * 1024 * 1024;
/** Tope diario del almacén de Netlify Blobs, contra el llenado automático del buzón. */
const MAX_PER_DAY = 500;
const STORE_NAME = 'mensajes';
// Las etiquetas visibles de cada motivo están en locales/*.json (contacto.tipos).
const TIPOS = ['correccion', 'aporte', 'otro'];
const IDIOMAS = ['es', 'en', 'nl'];

/** Quita caracteres de control y espacios sobrantes. */
function clean(value, max) {
  return String(value == null ? '' : value)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/\r\n?/g, '\n')
    .trim()
    .slice(0, max);
}

/** Devuelve los datos limpios y, por cada campo con problema, errors[campo] = true.
 *  El texto del error se elige después según el idioma (locales: contacto.errores). */
function validate(body) {
  const data = {
    nombre: clean(body.nombre, 200).replace(/\s+/g, ' '),
    correo: clean(body.correo, 200),
    tipo: clean(body.tipo, 20),
    mensaje: clean(body.mensaje, 5000),
    acepto: body.acepto === 'on' || body.acepto === true,
  };
  const errors = {};
  if (data.nombre.length < 2 || data.nombre.length > 80) errors.nombre = true;
  if (data.correo && (data.correo.length > 120 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(data.correo))) {
    errors.correo = true;
  }
  if (!TIPOS.includes(data.tipo)) errors.tipo = true;
  if (data.mensaje.length < 10 || data.mensaje.length > 2000) errors.mensaje = true;
  if (!data.acepto) errors.acepto = true;
  return { data, errors, ok: Object.keys(errors).length === 0 };
}

function full() {
  const err = new Error('El buzón está lleno por ahora. Inténtalo más tarde.');
  err.status = 503;
  return err;
}

/* ---------- Almacén en archivo: desarrollo, pruebas y servidores Node normales ---------- */

function fileBackend(dir = config.dataDir) {
  const file = path.join(dir, 'mensajes.jsonl');
  const readAll = async () => {
    const raw = await fs.promises.readFile(file, 'utf8').catch(() => '');
    return raw.split('\n').filter(Boolean).map((line) => JSON.parse(line));
  };
  return {
    name: 'archivo',
    async save(record) {
      await fs.promises.mkdir(dir, { recursive: true, mode: 0o700 });
      const stat = await fs.promises.stat(file).catch(() => null);
      if (stat && stat.size > MAX_FILE_BYTES) throw full();
      await fs.promises.appendFile(file, JSON.stringify(record) + '\n', { mode: 0o600 });
    },
    readAll,
    async remove(id) {
      const all = await readAll();
      const rest = all.filter((m) => m.id !== id);
      if (rest.length === all.length) return false;
      await fs.promises.writeFile(file, rest.map((m) => JSON.stringify(m) + '\n').join(''), { mode: 0o600 });
      return true;
    },
  };
}

/* ---------- Almacén en Netlify Blobs: duradero, para el sitio desplegado como función ---------- */

/**
 * Cada mensaje es un objeto propio, con clave «AAAA-MM-DD/HH-MM-SS-mmm_<id>»: no hay archivo
 * compartido que dos envíos simultáneos puedan pisar, y las claves salen ya en orden de fecha.
 * `getBlobStore` devuelve el almacén de @netlify/blobs (o uno equivalente en las pruebas).
 */
function blobsBackend(getBlobStore) {
  const keyOf = (record) => `${record.fecha.slice(0, 10)}/${record.fecha.slice(11, 23).replace(/[:.]/g, '-')}_${record.id}`;
  const keys = async (prefix) => {
    const { blobs } = await getBlobStore().list(prefix ? { prefix } : undefined);
    return blobs.map((b) => b.key).sort();
  };
  return {
    name: 'netlify-blobs',
    async save(record) {
      const today = await keys(`${record.fecha.slice(0, 10)}/`);
      if (today.length >= MAX_PER_DAY) throw full();
      await getBlobStore().setJSON(keyOf(record), record);
    },
    async readAll() {
      const store = getBlobStore();
      const all = [];
      for (const key of await keys()) {
        const record = await store.get(key, { type: 'json' });
        if (record) all.push(record);
      }
      return all;
    },
    async remove(id) {
      const key = (await keys()).find((k) => k.endsWith(`_${id}`));
      if (!key) return false;
      await getBlobStore().delete(key);
      return true;
    },
  };
}

/** Contexto de Netlify Blobs del entorno (dirección y credenciales temporales), o {} si no hay. */
function blobsContext() {
  try {
    const raw = globalThis.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT || '';
    return raw ? JSON.parse(Buffer.from(raw, 'base64').toString('utf8')) : {};
  } catch {
    return {};
  }
}

/**
 * Conecta Netlify Blobs en una función en modo compatible con Lambda: las credenciales llegan
 * en cada petición, en `event.blobs`. Hace lo mismo que `connectLambda` de @netlify/blobs y
 * además conserva la dirección sin caché, necesaria para las lecturas con coherencia fuerte.
 * Devuelve true si el almacén quedó disponible. Nunca lanza: sin Blobs se usa el archivo de respaldo.
 */
function connectNetlify(event) {
  try {
    if (!event || !event.blobs) return false;
    const data = JSON.parse(Buffer.from(event.blobs, 'base64').toString('utf8'));
    if (!data.url || !data.token) return false;
    const headers = event.headers || {};
    const { setEnvironmentContext } = require('@netlify/blobs');
    setEnvironmentContext({
      deployID: headers['x-nf-deploy-id'],
      siteID: headers['x-nf-site-id'],
      edgeURL: data.url,
      uncachedEdgeURL: data.url_uncached,
      primaryRegion: data.primary_region,
      token: data.token,
    });
    return true;
  } catch (err) {
    console.error(`Netlify Blobs no disponible: ${err.message}`);
    return false;
  }
}

/**
 * Almacén «mensajes» del sitio. La coherencia fuerte (leer siempre lo último escrito) solo se pide
 * cuando el entorno da la dirección sin caché: sin ella, @netlify/blobs rechazaría toda operación.
 * Con coherencia eventual las escrituras son igual de duraderas; solo las lecturas pueden tardar
 * unos segundos en ver un mensaje nuevo. Con siteID y token (scripts) se usa la API, siempre al día.
 */
function netlifyStore(credentials = {}) {
  // Se carga solo cuando hace falta: en local y en las pruebas no se usa.
  const { getStore } = require('@netlify/blobs');
  const strong = Boolean(credentials.token || blobsContext().uncachedEdgeURL);
  return getStore({ name: STORE_NAME, consistency: strong ? 'strong' : 'eventual', ...credentials });
}

/** En una función de Netlify, el contexto de Blobs llega con cada petición (ver netlify/functions/server.js). */
const blobsContextAvailable = () => Boolean(blobsContext().token);

let override = null;
let fileStore = null;
let blobStore = null;
let warned = false;

/**
 * Elige dónde se guardan los mensajes:
 *  - Netlify Blobs, si el sitio corre como función de Netlify y el entorno da las credenciales;
 *  - Netlify Blobs por API, con MENSAJES_ALMACEN=blobs más NETLIFY_SITE_ID y NETLIFY_API_TOKEN
 *    (así lee scripts/mensajes.js los mensajes del sitio desplegado);
 *  - un archivo en DATA_DIR en los demás casos (o siempre, con MENSAJES_ALMACEN=archivo).
 */
function backend() {
  if (override) return override;
  const forced = process.env.MENSAJES_ALMACEN;
  const siteID = process.env.NETLIFY_SITE_ID;
  const token = process.env.NETLIFY_API_TOKEN;
  const remote = Boolean(siteID && token);
  const wantsBlobs = forced ? forced === 'blobs' : (config.serverless && blobsContextAvailable());
  if (wantsBlobs) {
    if (!blobStore) blobStore = blobsBackend(() => netlifyStore(remote ? { siteID, token } : {}));
    return blobStore;
  }
  if (config.serverless && !warned) {
    warned = true;
    console.warn('Aviso: Netlify Blobs no está disponible; los mensajes se guardan en un archivo temporal y no se conservan.');
  }
  if (!fileStore) fileStore = fileBackend();
  return fileStore;
}

/** Solo para las pruebas: sustituye el almacén (null vuelve al automático). */
function useBackend(b) {
  override = b;
}

async function save(data, idioma) {
  const record = {
    id: crypto.randomUUID(),
    fecha: new Date().toISOString(),
    idioma: IDIOMAS.includes(idioma) ? idioma : 'es',
    nombre: data.nombre,
    correo: data.correo,
    tipo: data.tipo,
    mensaje: data.mensaje,
  };
  await backend().save(record);
  return record.id;
}

const readAll = () => backend().readAll();
const remove = (id) => backend().remove(String(id));

module.exports = {
  validate, save, readAll, remove, backend, useBackend, fileBackend, blobsBackend, connectNetlify, netlifyStore,
  TIPOS, MAX_PER_DAY, STORE_NAME,
};
