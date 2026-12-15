'use strict';

/** Galería de fotos (content/galeria.json): carga y validación al arrancar. */

const { PAGE_KEYS } = require('./i18n');

const LANGS = ['es', 'en', 'nl'];
/** Áreas por las que se filtra la galería. Sus nombres visibles están en locales/*.json (galeria.areas). */
const AREAS = ['educacion', 'salud', 'agricultura', 'comunidad', 'casita'];
const PERMISOS = ['pendiente', 'confirmado'];
const BASE = /^\/img\/galeria\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FORMATOS = ['webp', 'jpg'];

function validate(list) {
  const fail = (i, msg) => { throw new Error(`content/galeria.json inválido: fotos[${i}] ${msg}`); };
  if (!Array.isArray(list)) throw new Error('content/galeria.json inválido: debe ser una lista');
  const ids = new Set();

  list.forEach((f, i) => {
    if (!f || typeof f !== 'object') fail(i, 'debe ser un objeto');
    if (typeof f.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(f.id)) fail(i, '"id" solo admite minúsculas, números y guiones');
    if (ids.has(f.id)) fail(i, `"id" repetido: ${f.id}`);
    ids.add(f.id);
    if (typeof f.archivo !== 'string' || !BASE.test(f.archivo)) fail(i, '"archivo" debe ser la base de un archivo dentro de /img/galeria/, sin ancho ni extensión');
    if (!Array.isArray(f.anchos) || !f.anchos.length || f.anchos.length > 4
      || f.anchos.some((a, n) => !Number.isInteger(a) || a < 100 || a > 4000 || (n > 0 && a <= f.anchos[n - 1]))) {
      fail(i, '"anchos" debe ser una lista de anchos en píxeles, de menor a mayor');
    }
    for (const lado of ['ancho', 'alto']) {
      if (!Number.isInteger(f[lado]) || f[lado] < 1 || f[lado] > 4000) fail(i, `"${lado}" debe ser un número entero de píxeles`);
    }
    if (f.ancho !== f.anchos[f.anchos.length - 1]) fail(i, '"ancho" debe coincidir con el mayor de "anchos"');
    if (!AREAS.includes(f.area)) fail(i, `"area" debe ser ${AREAS.join(', ')}`);
    if (f.pagina !== null && f.pagina !== undefined) {
      const m = typeof f.pagina === 'string' ? /^([a-z]+)(?:#([a-z]+(?:-[a-z]+)*))?$/.exec(f.pagina) : null;
      if (!m || !PAGE_KEYS.includes(m[1])) fail(i, '"pagina" debe ser una página del sitio, como "proyectos#salud", o null');
    }
    if (f.destacada !== undefined && typeof f.destacada !== 'boolean') fail(i, '"destacada" debe ser true o false');
    if (typeof f.credito !== 'string' || !f.credito.trim()) fail(i, 'falta "credito"');
    if (typeof f.fuente !== 'string' || !/^https:\/\/[^\s"<>]+$/.test(f.fuente)) fail(i, '"fuente" debe ser una dirección https://');
    if (!PERMISOS.includes(f.permiso)) fail(i, `"permiso" debe ser ${PERMISOS.join(' o ')}`);
    for (const campo of ['alt', 'pie']) {
      for (const lang of LANGS) {
        if (!f[campo] || typeof f[campo][lang] !== 'string' || !f[campo][lang].trim()) fail(i, `falta "${campo}.${lang}"`);
      }
    }
  });
  return list;
}

/** Se carga con require y ruta fija para que el empaquetador de funciones incluya el archivo. */
function load() {
  return validate(require('../content/galeria.json'));
}

/** Dirección de una versión de la foto: file(f, 480, 'webp') → /img/galeria/riego-480.webp */
const file = (f, ancho, formato) => `${f.archivo}-${ancho}.${formato}`;

/** Todos los archivos que debe tener una foto en public/. */
const files = (f) => f.anchos.flatMap((a) => FORMATOS.map((ext) => file(f, a, ext)));

/** La versión más grande en JPEG: destino del enlace cuando no hay JavaScript. */
const full = (f) => file(f, f.ancho, 'jpg');

/** Página del sitio relacionada con la foto: { clave, ancla } o null. */
function page(f) {
  if (!f.pagina) return null;
  const [clave, ancla] = f.pagina.split('#');
  return { clave, ancla };
}

/** Fotos de la portada: las marcadas como destacadas o, si no hay, las primeras. */
function featured(list, max = 4) {
  const marked = list.filter((f) => f.destacada);
  return (marked.length ? marked : list).slice(0, max);
}

/** Áreas que tienen al menos una foto, en el orden de AREAS. */
const areasIn = (list) => AREAS.filter((a) => list.some((f) => f.area === a));

module.exports = { load, validate, file, files, full, page, featured, areasIn, AREAS, PERMISOS, FORMATOS };
