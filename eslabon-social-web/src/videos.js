'use strict';

/** Catálogo de videos (content/videos.json): carga y validación al arrancar. */

const LANGS = ['es', 'en', 'nl'];
const TIPOS = ['archivo', 'youtube', 'vimeo'];
const LOCAL = /^\/media\/[A-Za-z0-9][A-Za-z0-9._-]*$/;
const PROVEEDOR = { youtube: 'YouTube', vimeo: 'Vimeo' };

function validate(list) {
  const fail = (i, msg) => { throw new Error(`content/videos.json inválido: videos[${i}] ${msg}`); };
  if (!Array.isArray(list)) throw new Error('content/videos.json inválido: debe ser una lista');
  const ids = new Set();

  list.forEach((v, i) => {
    if (!v || typeof v !== 'object') fail(i, 'debe ser un objeto');
    if (typeof v.id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v.id)) fail(i, '"id" solo admite minúsculas, números y guiones');
    if (ids.has(v.id)) fail(i, `"id" repetido: ${v.id}`);
    ids.add(v.id);
    if (!TIPOS.includes(v.tipo)) fail(i, `"tipo" debe ser ${TIPOS.join(', ')}`);

    const local = (value, name) => {
      if (typeof value !== 'string' || !LOCAL.test(value) || value.includes('..')) fail(i, `"${name}" debe ser un archivo dentro de /media/`);
    };
    if (v.tipo === 'archivo') {
      local(v.archivo, 'archivo');
      if (!/\.mp4$/.test(v.archivo)) fail(i, '"archivo" debe ser un .mp4');
    }
    if (v.tipo === 'youtube' && !(typeof v.youtubeId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(v.youtubeId))) fail(i, '"youtubeId" debe tener 11 caracteres (letras, números, - o _)');
    if (v.tipo === 'vimeo' && !(typeof v.vimeoId === 'string' && /^\d{1,12}$/.test(v.vimeoId))) fail(i, '"vimeoId" solo admite números (escríbelo entre comillas)');

    local(v.poster, 'poster');
    if (typeof v.duracion !== 'string' || !/^(\d{1,2}:)?\d{1,2}:\d{2}$/.test(v.duracion)) fail(i, '"duracion" debe tener la forma m:ss');
    if (typeof v.fecha !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])(-\d{2})?$/.test(v.fecha)) fail(i, '"fecha" debe tener la forma AAAA-MM');
    if (!LANGS.includes(v.idiomaAudio)) fail(i, `"idiomaAudio" debe ser ${LANGS.join(', ')}`);

    if (v.subtitulos !== undefined) {
      if (!v.subtitulos || typeof v.subtitulos !== 'object' || Array.isArray(v.subtitulos)) fail(i, '"subtitulos" debe ser un objeto');
      for (const [lang, url] of Object.entries(v.subtitulos)) {
        if (!LANGS.includes(lang)) fail(i, `"subtitulos.${lang}" no es un idioma admitido`);
        local(url, `subtitulos.${lang}`);
        if (!/\.vtt$/.test(url)) fail(i, `"subtitulos.${lang}" debe ser un .vtt`);
      }
    }
    if (v.destacado !== undefined && typeof v.destacado !== 'boolean') fail(i, '"destacado" debe ser true o false');
    for (const campo of ['titulo', 'descripcion']) {
      for (const lang of LANGS) {
        if (!v[campo] || typeof v[campo][lang] !== 'string' || !v[campo][lang].trim()) fail(i, `falta "${campo}.${lang}"`);
      }
    }
  });
  return list;
}

/** Se carga con require y ruta fija para que el empaquetador de funciones incluya el archivo. */
function load() {
  return validate(require('../content/videos.json'));
}

/** El video de la portada: el primero marcado como destacado o, si no hay, el primero. */
const featured = (list) => list.find((v) => v.destacado) || list[0] || null;

/** Direcciones de un video alojado fuera: página pública y reproductor para incrustar. */
function external(v) {
  if (v.tipo === 'youtube') {
    return {
      proveedor: PROVEEDOR.youtube,
      pagina: `https://www.youtube.com/watch?v=${v.youtubeId}`,
      marco: `https://www.youtube-nocookie.com/embed/${v.youtubeId}?autoplay=1&rel=0`,
    };
  }
  if (v.tipo === 'vimeo') {
    return {
      proveedor: PROVEEDOR.vimeo,
      pagina: `https://vimeo.com/${v.vimeoId}`,
      marco: `https://player.vimeo.com/video/${v.vimeoId}?dnt=1&autoplay=1`,
    };
  }
  return null;
}

module.exports = { load, validate, featured, external, TIPOS };
