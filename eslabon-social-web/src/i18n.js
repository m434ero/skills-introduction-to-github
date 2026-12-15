'use strict';

/** Idiomas, tabla de rutas y textos de la interfaz. */

const LANGS = ['es', 'en', 'nl'];
const DEFAULT_LANG = 'es';
const OG_LOCALE = { es: 'es_EC', en: 'en_GB', nl: 'nl_BE' };

/** Una sola tabla: clave de página → dirección en cada idioma. */
const SLUGS = {
  inicio: { es: '', en: '', nl: '' },
  historia: { es: 'historia', en: 'history', nl: 'geschiedenis' },
  personas: { es: 'personas', en: 'people', nl: 'mensen' },
  proyectos: { es: 'proyectos', en: 'projects', nl: 'projecten' },
  financiamiento: { es: 'financiamiento', en: 'funding', nl: 'financiering' },
  presencia: { es: 'presencia', en: 'locations', nl: 'locaties' },
  verificacion: { es: 'verificacion', en: 'verification', nl: 'verificatie' },
  videos: { es: 'videos', en: 'videos', nl: 'videos' },
  galeria: { es: 'galeria', en: 'gallery', nl: 'fotogalerij' },
  preguntas: { es: 'preguntas', en: 'faq', nl: 'vragen' },
  fuentes: { es: 'fuentes', en: 'sources', nl: 'bronnen' },
  contacto: { es: 'contacto', en: 'contact', nl: 'contact' },
  buscar: { es: 'buscar', en: 'search', nl: 'zoeken' },
  cookies: { es: 'cookies', en: 'cookies', nl: 'cookies' },
  privacidad: { es: 'privacidad', en: 'privacy', nl: 'privacy' },
};
const PAGE_KEYS = Object.keys(SLUGS);

const isLang = (v) => typeof v === 'string' && LANGS.includes(v);
const prefix = (lang) => (lang === DEFAULT_LANG ? '' : `/${lang}`);

/** Dirección de una página en un idioma: pathFor('en', 'historia') → /en/history */
function pathFor(lang, key, hash) {
  const slug = SLUGS[key][lang];
  const path = prefix(lang) + (slug ? `/${slug}` : '') || '/';
  return hash ? `${path}#${hash}` : path;
}

const BY_PATH = new Map();
for (const lang of LANGS) for (const key of PAGE_KEYS) BY_PATH.set(pathFor(lang, key), { lang, key });

/** Busca a qué página e idioma corresponde una ruta (sin consulta ni ancla). */
function resolve(pathname) {
  const clean = String(pathname).replace(/\/+$/, '') || '/';
  return BY_PATH.get(clean) || null;
}

/** Idioma al que pertenece una ruta cualquiera, exista o no la página. */
function langOfPath(pathname) {
  const m = /^\/(en|nl)(?:\/|$)/.exec(String(pathname));
  return m ? m[1] : DEFAULT_LANG;
}

/** Lleva una ruta interna a su equivalente en otro idioma, conservando consulta y ancla. */
function translatePath(value, lang) {
  const m = /^([^?#]*)(.*)$/.exec(String(value));
  const found = resolve(m[1]);
  return found ? pathFor(lang, found.key) + m[2] : pathFor(lang, 'inicio');
}

/** Primer idioma admitido según Accept-Language (por calidad), o null. */
function preferredLang(header) {
  if (typeof header !== 'string' || header.length > 400) return null;
  const options = header.split(',').map((part, i) => {
    const [tag, ...params] = part.trim().split(';');
    const q = params.map((p) => /^\s*q=([\d.]+)\s*$/.exec(p)).find(Boolean);
    return { lang: tag.trim().toLowerCase().split('-')[0], q: q ? Number(q[1]) : 1, i };
  }).filter((o) => o.q > 0 && isLang(o.lang));
  options.sort((a, b) => b.q - a.q || a.i - b.i);
  return options.length ? options[0].lang : null;
}

/* ---------- Textos de la interfaz ---------- */

// Se cargan con require y ruta fija para que el empaquetador de funciones los incluya.
const LOCALES = {
  es: require('../locales/es.json'),
  en: require('../locales/en.json'),
  nl: require('../locales/nl.json'),
};

function shape(value, path, out) {
  if (Array.isArray(value)) out.push(`${path}[${value.length}]`);
  else if (value && typeof value === 'object') for (const k of Object.keys(value)) shape(value[k], `${path}.${k}`, out);
  else out.push(path);
  return out;
}

/** Los tres archivos de textos deben tener exactamente las mismas claves. */
function validateLocales(locales = LOCALES) {
  const base = shape(locales[DEFAULT_LANG], '', []).sort();
  for (const lang of LANGS) {
    const keys = new Set(shape(locales[lang], '', []));
    const missing = base.filter((k) => !keys.has(k));
    if (missing.length || keys.size !== base.length) {
      throw new Error(`locales/${lang}.json no coincide con locales/${DEFAULT_LANG}.json${missing.length ? `: falta "${missing[0].slice(1)}"` : ': tiene claves de más'}`);
    }
  }
  return locales;
}

const locale = (lang) => LOCALES[isLang(lang) ? lang : DEFAULT_LANG];

/** Sustituye {marcas} en un texto: fmt('Hola {n}', { n: 3 }) */
function fmt(text, vars = {}) {
  return String(text).replace(/\{(\w+)\}/g, (m, k) => (Object.hasOwn(vars, k) ? String(vars[k]) : m));
}

/** Fechas ISO completas (2026-11-10) o de mes (2026-11), escritas en el idioma dado. */
function formatDate(lang, iso) {
  const f = locale(lang).fechas;
  const [a, m, d] = String(iso).split('-').map(Number);
  if (!a || !m || m > 12) return String(iso);
  return fmt(d ? f.completa : f.mesAnio, { d, mes: f.meses[m - 1], a });
}

module.exports = {
  LANGS, DEFAULT_LANG, OG_LOCALE, SLUGS, PAGE_KEYS,
  isLang, pathFor, resolve, langOfPath, translatePath, preferredLang,
  LOCALES, validateLocales, locale, fmt, formatDate,
};
