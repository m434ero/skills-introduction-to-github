'use strict';

/**
 * Versiones de los archivos de public/ para romper la caché: asset('/css/styles.css') → /css/styles.css?v=1a2b3c4d
 * La versión es un resumen del contenido, así que los archivos pueden guardarse en caché un año
 * («immutable») y cada cambio estrena dirección.
 *
 * En un servidor Node normal las versiones se calculan al arrancar, leyendo public/. En la función
 * de Netlify esa carpeta no viaja con el código: se usa src/assets.json, que `npm test` (el comando
 * de construcción) regenera con scripts/build-assets.js.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// Ruta fija, para que el empaquetador de funciones incluya el archivo.
const built = require('./assets.json');

const PUBLIC = path.join(__dirname, '..', 'public');

/** Recorre public/ y devuelve { '/css/styles.css': '1a2b3c4d', … }, con las claves en orden. */
function scan(dir = PUBLIC) {
  const out = {};
  const walk = (folder, prefix) => {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      if (entry.name.startsWith('.')) continue;
      const url = `${prefix}/${entry.name}`;
      if (entry.isDirectory()) walk(path.join(folder, entry.name), url);
      else if (entry.isFile()) out[url] = crypto.createHash('sha256').update(fs.readFileSync(path.join(folder, entry.name))).digest('hex').slice(0, 10);
    }
  };
  walk(dir, '');
  return out;
}

let manifest = built;
try {
  // Solo se confía en la carpeta si es la del sitio (tiene la hoja de estilos).
  if (fs.existsSync(path.join(PUBLIC, 'css', 'styles.css'))) manifest = scan();
} catch {
  manifest = built;
}

/** Añade la versión a la dirección de un archivo de public/. Los desconocidos quedan igual. */
function asset(url) {
  const v = manifest[url];
  return v ? `${url}?v=${v}` : url;
}

module.exports = { asset, scan, built, PUBLIC };
