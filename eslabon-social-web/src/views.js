'use strict';

const { html, raw, paragraphs } = require('./html');
const { TIPOS } = require('./store');
const i18n = require('./i18n');
const videoCatalog = require('./videos');
const gallery = require('./galeria');
const { asset } = require('./assets');

const { LANGS, OG_LOCALE, fmt } = i18n;

const NAV = ['historia', 'personas', 'proyectos', 'financiamiento', 'presencia', 'verificacion', 'videos', 'galeria'];
const FOOT = ['preguntas', 'fuentes', 'contacto', 'buscar', 'cookies', 'privacidad'];
const THEMES = ['sistema', 'claro', 'oscuro'];

/* ---------- Piezas ---------- */

const ICONS = {
  educacion: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5"/><path d="M22 9v5"/></svg>',
  salud: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.600-7 10-7 10z"/><path d="M12 9v5M9.500 11.500h5"/></svg>',
  agricultura: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V10"/><path d="M12 13c-4 0-6-2-6-6 4 0 6 2 6 6z"/><path d="M12 10c0-3.500 2-5.500 6-5.500 0 3.500-2 5.500-6 5.500z"/><path d="M5 21h14"/></svg>',
  intercambio: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c2.500 2.600 3.800 5.600 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3z"/></svg>',
  buscar: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/></svg>',

  sistema: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
  claro: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  oscuro: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500z"/></svg>',
  reloj: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
  calendario: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
  audio: '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 8.500a5 5 0 0 1 0 7"/></svg>',
  camara: '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.500" y="6" width="13" height="12" rx="2"/><path d="M15.500 10.500l6-3.500v10l-6-3.500z"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  anterior: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  siguiente: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" focusable="false" fill="currentColor"><path d="M8 5.500v13l11-6.500z"/></svg>',
};
const icon = (name) => raw(ICONS[name] || '');

function badge(ctx, certeza) {
  const c = ctx.t.certeza[certeza] || ctx.t.certeza['por-confirmar'];
  return html`<span class="certeza certeza--${certeza}" title="${c.descripcion}">${c.etiqueta}</span>`;
}

const bullets = (items, cls = 'lista') => html`<ul class="${cls}">${items.map((i) => html`<li>${i}</li>`)}</ul>`;

const csrfField = (ctx) => html`<input type="hidden" name="_csrf" value="${ctx.csrf}">`;

/**
 * Texto de locales con enlaces internos y marcas: "Lee la [política](privacidad#ancla) o escribe a {correo}".
 * Solo se enlazan claves de página conocidas; todo lo demás se escapa como texto.
 */
function rich(ctx, text, extra = {}) {
  const out = [];
  const re = /\[([^\]]+)\]\(([a-z]+)(?:#([a-z-]+))?\)|\{(\w+)\}/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    out.push(text.slice(last, m.index));
    if (m[4]) out.push(Object.hasOwn(extra, m[4]) ? extra[m[4]] : m[0]);
    else if (i18n.PAGE_KEYS.includes(m[2])) out.push(html`<a href="${ctx.url(m[2], m[3])}">${m[1]}</a>`);
    else out.push(m[1]);
    last = re.lastIndex;
  }
  out.push(text.slice(last));
  return out;
}

function pageHead(kicker, title, intro) {
  return html`<header class="cabecera">
    <div class="contenedor">
      <p class="antetitulo">${kicker}</p>
      <h1>${title}</h1>
      ${intro ? html`<div class="cabecera__intro">${paragraphs(intro)}</div>` : ''}
    </div>
  </header>`;
}

const langHref = (ctx, lang) => `/idioma/${lang}?volver=${encodeURIComponent(ctx.returnPath)}`;

function cookieBanner(ctx) {
  if (ctx.consent || ctx.pageKey === 'cookies') return '';
  const t = ctx.t.cookies;
  return html`<section class="aviso-cookies" id="aviso-cookies" aria-label="${t.bannerAria}">
    <div class="aviso-cookies__texto">
      <h2>${t.bannerTitulo}</h2>
      <p>${t.bannerTexto} <a href="${ctx.url('cookies')}">${t.bannerEnlace}</a>.</p>
    </div>
    <form class="aviso-cookies__acciones" method="post" action="/cookies/consentimiento" data-consentimiento>
      ${csrfField(ctx)}
      <input type="hidden" name="volver" value="${ctx.returnPath}">
      <input type="hidden" name="idioma" value="${ctx.lang}">
      <button class="boton boton--secundario" type="submit" name="accion" value="rechazar">${t.soloNecesarias}</button>
      <button class="boton" type="submit" name="accion" value="aceptar">${t.aceptarTodas}</button>
    </form>
  </section>`;
}

/** Sugerencia discreta de idioma: nunca se redirige solo por Accept-Language. */
function langNotice(ctx) {
  const lang = ctx.suggestLang;
  if (!lang) return '';
  const t = i18n.locale(lang).avisoIdioma;
  return html`<aside class="aviso-idioma" lang="${lang}" aria-label="${t.etiqueta}" data-aviso-idioma>
    <div class="contenedor aviso-idioma__fila">
      <p>${t.texto}</p>
      <p class="aviso-idioma__acciones">
        <a class="boton boton--pequeno" href="${langHref(ctx, lang)}" hreflang="${lang}" rel="nofollow">${t.ver}</a>
        <a class="aviso-idioma__cerrar" href="${langHref(ctx, ctx.lang)}" rel="nofollow" data-cerrar>${t.cerrar}</a>
      </p>
    </div>
  </aside>`;
}

function langSwitcher(ctx) {
  const names = ctx.t.idiomas;
  return html`<nav class="idiomas" aria-label="${ctx.t.comun.idioma}">
    <ul>${LANGS.map((l) => html`<li><a href="${langHref(ctx, l)}" lang="${l}" hreflang="${l}" rel="nofollow" title="${names[l]}"${l === ctx.lang ? raw(' aria-current="true"') : ''}><span aria-hidden="true">${l.toUpperCase()}</span><span class="oculto">${names[l]}</span></a></li>`)}</ul>
  </nav>`;
}

function themeControl(ctx) {
  const t = ctx.t.tema;
  const current = ctx.theme || 'sistema';
  return html`<form class="tema" method="post" action="/preferencias/tema" data-tema>
    ${csrfField(ctx)}
    <input type="hidden" name="volver" value="${ctx.returnPath}">
    <input type="hidden" name="idioma" value="${ctx.lang}">
    <div class="tema__grupo" role="group" aria-label="${ctx.t.comun.tema}">
      ${THEMES.map((th) => html`<button type="submit" name="tema" value="${th}" aria-pressed="${th === current ? 'true' : 'false'}" title="${t[`${th}Titulo`]}">${icon(th)}<span class="tema__texto">${t[th]}</span></button>`)}
    </div>
  </form>`;
}

/* ---------- Plantilla base ---------- */

/** Bloque de datos estructurados. No es un guion ejecutable: la política de contenido no lo afecta. */
const jsonLd = (data) => raw(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`);

function layout(ctx, { title, description, body, noindex, structured }) {
  const { meta } = ctx.content;
  const { t, lang } = ctx;
  const fullTitle = title ? `${title} · ${meta.nombre}` : `${meta.nombre} (${meta.sigla}) · ${t.comun.sufijoTitulo}`;
  const desc = description || meta.descripcion;
  const themeAttr = ctx.theme ? raw(` data-theme="${ctx.theme}"`) : '';
  const revision = ctx.siteMode !== 'publico';
  const abs = (l) => ctx.siteUrl + i18n.pathFor(l, ctx.pageKey);
  const robots = revision ? 'noindex, nofollow' : (noindex ? 'noindex' : '');

  const navLink = (key) => html`<li><a href="${ctx.url(key)}"${ctx.pageKey === key ? raw(' aria-current="page"') : ''}>${t.nav[key]}</a></li>`;

  return html`<!doctype html>
<html lang="${lang}"${themeAttr}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${fullTitle}</title>
<meta name="description" content="${desc}">
${robots ? html`<meta name="robots" content="${robots}">` : ''}
<meta name="csrf-token" content="${ctx.csrf}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#0a3635">
<meta name="twitter:card" content="summary_large_image">
<meta name="format-detection" content="telephone=no">
${ctx.pageKey ? html`<link rel="canonical" href="${abs(lang)}">
${LANGS.map((l) => html`<link rel="alternate" hreflang="${l}" href="${abs(l)}">\n`)}<link rel="alternate" hreflang="x-default" href="${abs(i18n.DEFAULT_LANG)}">
<meta property="og:url" content="${abs(lang)}">` : ''}
<meta property="og:type" content="website">
<meta property="og:site_name" content="${meta.nombre}">
<meta property="og:locale" content="${OG_LOCALE[lang]}">
${LANGS.filter((l) => l !== lang).map((l) => html`<meta property="og:locale:alternate" content="${OG_LOCALE[l]}">\n`)}<meta property="og:title" content="${fullTitle}">
<meta property="og:description" content="${desc}">
<meta property="og:image" content="${ctx.siteUrl}${asset(`/img/compartir-${lang}.png`)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${meta.nombre} (${meta.sigla}) · ${t.comun.sufijoTitulo}">
<link rel="icon" href="${asset('/img/favicon.png')}" type="image/png">
<link rel="apple-touch-icon" href="${asset('/img/icono-192.png')}">
<link rel="manifest" href="${asset('/manifest.webmanifest')}">
<link rel="stylesheet" href="${asset('/css/styles.css')}">
<script src="${asset('/js/app.js')}" defer></script>
${structured ? jsonLd(structured) : ''}
</head>
<body data-multimedia="${ctx.consent && ctx.consent.multimedia ? 'si' : 'no'}">
<a class="saltar" href="#contenido">${t.comun.saltar}</a>
<header class="encabezado">
  <div class="barra">
    <div class="contenedor barra__fila">
      ${revision ? html`<p class="franja"><span class="franja__punto" aria-hidden="true"></span>${t.comun.franjaRevision}</p>` : ''}
      <div class="barra__controles" role="group" aria-label="${t.comun.utilidades}">
        ${langSwitcher(ctx)}
        ${themeControl(ctx)}
      </div>
    </div>
  </div>
  <div class="contenedor encabezado__fila">
    <a class="logo" href="${ctx.url('inicio')}">
      <img class="logo__marca" src="${asset('/img/logo-112.png')}" width="59" height="56" alt="">
      <span class="logo__texto"><strong>Eslabón Social</strong> <span>Ecuador · ${meta.sigla}</span></span>
      <span class="oculto">, ${t.nav.inicio}</span>
    </a>
    <div class="encabezado__acciones">
      <a class="buscar-enlace" href="${ctx.url('buscar')}" aria-label="${t.comun.buscarSitio}"${ctx.pageKey === 'buscar' ? raw(' aria-current="page"') : ''}>${icon('buscar')}<span class="buscar-enlace__texto" aria-hidden="true">${t.comun.buscar}</span></a>
      <a class="boton boton--pequeno" href="${ctx.url('contacto')}">${t.comun.contacto}</a>
    </div>
  </div>
  <nav class="navegacion" aria-label="${t.comun.navSecciones}">
    <div class="contenedor">
      <ul>${navLink('inicio')}${NAV.map(navLink)}</ul>
    </div>
  </nav>
</header>
${langNotice(ctx)}
<main id="contenido" tabindex="-1">
${body}
</main>
<footer class="pie">
  <div class="contenedor pie__rejilla">
    <div class="pie__marca">
      <p class="pie__titulo">${meta.nombre}</p>
      <p>${meta.lema}</p>
      <p class="pie__aviso">${meta.aviso}</p>
      <p class="pie__aviso">${t.comun.avisoLogo}</p>
    </div>
    <nav aria-label="${t.comun.pieSeccionesAria}">
      <p class="pie__titulo">${t.comun.pieSecciones}</p>
      <ul>${NAV.map((k) => html`<li><a href="${ctx.url(k)}">${t.nav[k]}</a></li>`)}</ul>
    </nav>
    <nav aria-label="${t.comun.pieMasAria}">
      <p class="pie__titulo">${t.comun.pieMas}</p>
      <ul>${FOOT.map((k) => html`<li><a href="${ctx.url(k)}">${t.nav[k]}</a></li>`)}</ul>
    </nav>
  </div>
  <div class="contenedor pie__base">
    <p>${t.comun.ultimaRevision} <time datetime="${meta.actualizado}">${i18n.formatDate(lang, meta.actualizado)}</time></p>
    <p><a href="#contenido">${t.comun.volverArriba}</a></p>
  </div>
</footer>
${cookieBanner(ctx)}
</body>
</html>`.toString();
}

/* ---------- Videos ---------- */

function videoFrame(ctx, v) {
  const t = ctx.t.videos;
  const titulo = v.titulo[ctx.lang];
  const ext = videoCatalog.external(v);

  if (!ext) {
    const subs = v.subtitulos || {};
    return html`<div class="video__marco">
      <video controls preload="none" playsinline poster="${asset(v.poster)}" aria-label="${fmt(t.tituloMarco, { titulo })}">
        <source src="${asset(v.archivo)}" type="video/mp4">
        ${LANGS.filter((l) => subs[l]).map((l) => html`<track kind="subtitles" src="${asset(subs[l])}" srclang="${l}" label="${ctx.t.idiomas[l]}"${l === ctx.lang ? raw(' default') : ''}>`)}
        <p>${t.sinSoporte} <a href="${asset(v.archivo)}">${t.descargar}</a></p>
      </video>
    </div>`;
  }

  // Fachada: no se pide nada a YouTube o Vimeo hasta que la persona lo permite.
  // Sin JavaScript, la imagen es un enlace normal al video en ese servicio.
  const p = { proveedor: ext.proveedor };
  return html`<div class="video__marco video__marco--externo" data-video data-marco="${ext.marco}" data-titulo="${fmt(t.tituloMarco, { titulo })}">
      <a class="video__fachada" href="${ext.pagina}" rel="noopener noreferrer" data-reproducir>
        <img src="${asset(v.poster)}" alt="" width="1280" height="720" loading="lazy" decoding="async">
        <span class="video__play" aria-hidden="true">${icon('play')}</span>
        <span class="oculto">${fmt(t.reproducirEn, { titulo, ...p })}</span>
      </a>
      <div class="video__aviso" data-aviso tabindex="-1" hidden>
        <p class="video__aviso-titulo">${fmt(t.avisoTitulo, p)}</p>
        <p>${fmt(t.avisoTexto, p)} <a href="${ctx.url('cookies')}">${t.masCookies}</a>.</p>
        <p class="video__aviso-acciones">
          <button class="boton boton--acento" type="button" data-cargar>${t.cargar}</button>
          <a class="boton boton--fantasma" href="${ext.pagina}" rel="noopener noreferrer external">${fmt(t.verEn, p)}</a>
        </p>
      </div>
    </div>`;
}

function videoMeta(ctx, v) {
  const t = ctx.t.videos;
  const ext = videoCatalog.external(v);
  const subs = LANGS.filter((l) => v.subtitulos && v.subtitulos[l]);
  const audio = fmt(t.audio, { idioma: t.nombresIdioma[v.idiomaAudio] });
  return html`<ul class="video__meta">
    <li>${icon('reloj')}<span class="oculto">${t.duracion}: </span>${v.duracion}</li>
    <li>${icon('calendario')}<span class="oculto">${t.publicado}: </span><time datetime="${v.fecha}">${i18n.formatDate(ctx.lang, v.fecha)}</time></li>
    <li>${icon('audio')}${audio}${subs.length ? ` · ${fmt(t.subtitulos, { lista: subs.map((l) => l.toUpperCase()).join(', ') })}` : ''}</li>
    ${ext ? html`<li class="video__externo">${fmt(t.externo, { proveedor: ext.proveedor })}</li>` : ''}
  </ul>`;
}

function videoCard(ctx, v, { level = 'h2', featured = false } = {}) {
  const heading = level === 'h3' ? html`<h3>${v.titulo[ctx.lang]}</h3>` : html`<h2>${v.titulo[ctx.lang]}</h2>`;
  return html`<article class="video${featured ? ' video--destacado' : ''}" id="video-${v.id}">
    ${videoFrame(ctx, v)}
    <div class="video__texto">
      ${heading}
      <p>${v.descripcion[ctx.lang]}</p>
      ${videoMeta(ctx, v)}
    </div>
  </article>`;
}

function videos(ctx) {
  const t = ctx.t.videos;
  const list = ctx.videos;
  const main = videoCatalog.featured(list);
  const rest = list.filter((v) => v !== main);
  const soon = list.length < 3;
  const body = html`${pageHead(ctx.t.nav.videos, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor">
      ${main ? videoCard(ctx, main, { featured: true }) : html`<p class="entradilla">${t.vacio}</p>`}
      ${rest.length || soon ? html`<div class="videos__rejilla">
        ${rest.map((v) => videoCard(ctx, v))}
        ${soon ? html`<aside class="video-proximo">
          <span class="video-proximo__icono">${icon('camara')}</span>
          <div>
            <p class="etiqueta">${t.proximamenteEtiqueta}</p>
            <h2>${t.proximamenteTitulo}</h2>
            <p>${t.proximamenteTexto}</p>
          </div>
        </aside>` : ''}
      </div>` : ''}
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.videos, description: t.descripcion, body });
}

/* ---------- Galería de fotos ---------- */

/** Lista srcset de una foto en un formato: "/img/galeria/x-480.webp?v=… 480w, /img/galeria/x-960.webp?v=… 960w" */
const srcset = (f, ext) => f.anchos.map((a) => `${asset(gallery.file(f, a, ext))} ${a}w`).join(', ');

/** Foto adaptable: WebP con JPEG de respaldo, tamaño declarado y carga diferida. */
function picture(ctx, f, sizes) {
  return html`<picture>
        <source type="image/webp" srcset="${srcset(f, 'webp')}" sizes="${sizes}">
        <img src="${asset(gallery.file(f, f.anchos[0], 'jpg'))}" srcset="${srcset(f, 'jpg')}" sizes="${sizes}" width="${f.ancho}" height="${f.alto}" alt="${f.alt[ctx.lang]}" loading="lazy" decoding="async">
      </picture>`;
}

const GRID_SIZES = '(min-width: 60em) 23rem, (min-width: 40em) 46vw, 92vw';

function photoCard(ctx, f, hidden) {
  const t = ctx.t.galeria;
  const related = gallery.page(f);
  // Sin JavaScript, el enlace abre la foto grande. Con JavaScript, la muestra en el visor.
  return html`<li class="foto" id="foto-${f.id}" data-area="${f.area}"${hidden ? raw(' hidden') : ''}>
    <figure>
      <a class="foto__enlace" href="${asset(gallery.full(f))}" data-ampliar data-webp="${srcset(f, 'webp')}" data-jpg="${srcset(f, 'jpg')}" data-ancho="${f.ancho}" data-alto="${f.alto}">
        ${picture(ctx, f, GRID_SIZES)}
        <span class="oculto">${t.ampliar}</span>
      </a>
      <figcaption>
        <p class="foto__pie">${f.pie[ctx.lang]}</p>
        <p class="foto__credito"><span data-credito>${f.credito} · <a href="${f.fuente}" rel="noopener noreferrer external">${t.origen}</a></span>${f.permiso === 'pendiente' ? html` · <span class="foto__permiso">${t.permisoPendiente}</span>` : ''}</p>
        <p class="foto__area"><span class="etiqueta">${t.areas[f.area]}</span>${related ? html` <a href="${ctx.url(related.clave, related.ancla)}">${t.masArea}</a>` : ''}</p>
      </figcaption>
    </figure>
  </li>`;
}

/** Visor de fotos: un <dialog> vacío que el JavaScript rellena. Sin JavaScript nunca se abre. */
function viewer(ctx) {
  const t = ctx.t.galeria;
  return html`<dialog class="visor" id="visor" aria-label="${t.visorTitulo}" data-visor data-posicion="${t.posicion}">
    <div class="visor__barra">
      <p class="visor__posicion" data-posicion-texto aria-live="polite"></p>
      <button class="visor__boton" type="button" data-cerrar>${icon('cerrar')}<span>${t.cerrar}</span></button>
    </div>
    <figure class="visor__figura">
      <div class="visor__imagen" data-imagen></div>
      <figcaption>
        <p class="visor__pie" data-pie></p>
        <p class="visor__credito" data-credito-visor></p>
      </figcaption>
    </figure>
    <div class="visor__nav">
      <button class="visor__boton" type="button" data-anterior>${icon('anterior')}<span>${t.anterior}</span></button>
      <button class="visor__boton" type="button" data-siguiente><span>${t.siguiente}</span>${icon('siguiente')}</button>
    </div>
  </dialog>`;
}

const photoCount = (ctx, n) => (n === 1 ? ctx.t.galeria.unaFoto : fmt(ctx.t.galeria.variasFotos, { n }));

function galeria(ctx, { area = null } = {}) {
  const t = ctx.t.galeria;
  const list = ctx.fotos;
  const areas = gallery.areasIn(list);
  const active = areas.includes(area) ? area : null;
  const shown = active ? list.filter((f) => f.area === active) : list;
  const here = ctx.url('galeria');
  const filter = (id, label, n) => html`<li><a href="${id ? `${here}?area=${id}` : here}" data-filtro="${id}"${id === (active || '') ? raw(' aria-current="true"') : ''}>${label} <span class="filtros__n" aria-hidden="true">${n}</span></a></li>`;
  const body = html`${pageHead(ctx.t.nav.galeria, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor">
      <aside class="nota galeria__aviso" aria-labelledby="aviso-fotos">
        <h2 id="aviso-fotos">${t.avisoTitulo}</h2>
        <p>${t.aviso}</p>
        <p>${t.avisoMas}</p>
      </aside>
      ${list.length ? html`<nav class="filtros" aria-label="${t.filtroTitulo}" data-filtros>
        <ul>
          ${filter('', t.todas, list.length)}
          ${areas.map((a) => filter(a, t.areas[a], list.filter((f) => f.area === a).length))}
        </ul>
      </nav>
      <p class="galeria__cuenta" role="status" data-cuenta data-una="${t.unaFoto}" data-varias="${t.variasFotos}">${photoCount(ctx, shown.length)}</p>
      <ul class="galeria" data-galeria>
        ${list.map((f) => photoCard(ctx, f, Boolean(active) && f.area !== active))}
      </ul>` : html`<p class="entradilla">${t.vacio}</p>`}
    </div>
  </section>
  ${list.length ? viewer(ctx) : ''}`;
  return layout(ctx, { title: ctx.t.nav.galeria, description: t.descripcion, body });
}

/** Muestra de la galería en la portada: cada foto lleva a su ficha en la página de la galería. */
function galleryTeaser(ctx) {
  const t = ctx.t.inicio;
  const list = gallery.featured(ctx.fotos);
  if (!list.length) return '';
  return html`<section class="seccion seccion--seguida" id="fotos">
    <div class="contenedor">
      <div class="muestra__cabeza">
        <div>
          <p class="antetitulo">${t.galeriaAntetitulo}</p>
          <h2>${t.galeriaTitulo}</h2>
          <p class="entradilla">${t.galeriaTexto}</p>
        </div>
        <p><a class="boton boton--secundario" href="${ctx.url('galeria')}">${t.galeriaTodas}</a></p>
      </div>
      <ul class="muestra">
        ${list.map((f) => html`<li><a class="muestra__foto" href="${ctx.url('galeria', `foto-${f.id}`)}">
          ${picture(ctx, f, '(min-width: 60em) 17rem, (min-width: 40em) 46vw, 92vw')}
          <span class="muestra__pie">${ctx.t.galeria.areas[f.area]}</span>
        </a></li>`)}
      </ul>
    </div>
  </section>`;
}

/* ---------- Páginas ---------- */

function inicio(ctx) {
  const c = ctx.content;
  const t = ctx.t.inicio;
  const video = videoCatalog.featured(ctx.videos);
  const body = html`
  <section class="portada">
    <div class="contenedor portada__rejilla">
      <div>
        <p class="antetitulo antetitulo--claro">${c.meta.lema}</p>
        <h1>${c.inicio.titular}</h1>
        <p class="portada__bajada">${c.inicio.bajada}</p>
        <p class="portada__acciones">
          <a class="boton boton--acento" href="${ctx.url('historia')}">${t.botonHistoria}</a>
          <a class="boton boton--fantasma" href="${ctx.url('verificacion')}">${t.botonVerificado}</a>
        </p>
      </div>
      <figure class="portada__dibujo">
        <img src="${asset('/img/logo.png')}" width="380" height="363" alt="${t.logoAlt}">
        <figcaption>${t.ciudadA} <span aria-hidden="true">·····</span> ${t.ciudadB}</figcaption>
      </figure>
    </div>
  </section>

  <section class="seccion seccion--ajustada" aria-label="${t.cifrasAria}">
    <div class="contenedor">
      <ul class="cifras">
        ${c.inicio.cifras.map((n) => html`<li class="cifra"><span class="cifra__valor">${n.valor}</span><span class="cifra__etiqueta">${n.etiqueta}</span>${badge(ctx, n.certeza)}</li>`)}
      </ul>
    </div>
  </section>

  <section class="seccion">
    <div class="contenedor">
      <h2>${t.resumenTitulo}</h2>
      <div class="rejilla rejilla--3">
        ${c.inicio.resumen.map((r) => html`<article class="tarjeta"><h3>${r.titulo}</h3>${paragraphs(r.texto)}</article>`)}
      </div>
    </div>
  </section>

  ${video ? html`<section class="seccion seccion--oscura" id="video">
    <div class="contenedor video-portada">
      <div class="video-portada__texto">
        <p class="antetitulo antetitulo--claro">${t.videoAntetitulo}</p>
        <h2>${t.videoTitulo}</h2>
        <p>${t.videoTexto}</p>
        <h3>${video.titulo[ctx.lang]}</h3>
        <p>${video.descripcion[ctx.lang]}</p>
        ${videoMeta(ctx, video)}
        <p><a class="boton boton--fantasma" href="${ctx.url('videos')}">${t.videoTodos}</a></p>
      </div>
      ${videoFrame(ctx, video)}
    </div>
  </section>` : ''}

  <section class="seccion${video ? '' : ' seccion--tinte'}">
    <div class="contenedor">
      <h2>${t.areasTitulo}</h2>
      <p class="entradilla">${c.proyectos.intro.split(/\n{2,}/)[0]}</p>
      <div class="rejilla rejilla--4">
        ${c.proyectos.areas.map((a) => html`<a class="tarjeta tarjeta--enlace" href="${ctx.url('proyectos', a.id)}">
          <span class="tarjeta__icono">${icon(a.id)}</span>
          <h3>${a.titulo}</h3>
          <p>${a.resumen}</p>
          <span class="tarjeta__mas">${ctx.t.comun.verDetalle}</span>
        </a>`)}
      </div>
    </div>
  </section>

  ${galleryTeaser(ctx)}

  <section class="seccion seccion--tinte">
    <div class="contenedor rejilla rejilla--2">
      <div>
        <h2>${t.leerTitulo}</h2>
        <p>${t.leerTexto}</p>
        <dl class="leyenda">
          ${Object.entries(ctx.t.certeza).map(([k, x]) => html`<div><dt>${badge(ctx, k)}</dt><dd>${x.descripcion}</dd></div>`)}
        </dl>
      </div>
      <aside class="llamada">
        <h2>${t.llamadaTitulo}</h2>
        <p>${t.llamadaTexto}</p>
        <p><a class="boton boton--acento" href="${ctx.url('contacto')}">${t.llamadaBoton}</a></p>
      </aside>
    </div>
  </section>`;
  // Datos estructurados: este sitio web y la organización de la que trata, solo con datos confirmados.
  const structured = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: c.meta.nombre,
    url: ctx.siteUrl + ctx.url('inicio'),
    inLanguage: ctx.lang,
    description: c.meta.descripcion,
    about: {
      '@type': 'NGO',
      name: c.meta.nombre,
      alternateName: c.meta.sigla,
      logo: `${ctx.siteUrl}/img/logo.png`,
      address: { '@type': 'PostalAddress', addressLocality: 'Guayaquil', addressCountry: 'EC' },
    },
  };
  return layout(ctx, { body, structured });
}

function historia(ctx) {
  const h = ctx.content.historia;
  const body = html`${pageHead(ctx.t.nav.historia, ctx.t.historia.titulo, h.intro)}
  <section class="seccion">
    <div class="contenedor contenedor--estrecho">
      <ol class="linea">
        ${h.hitos.map((x) => html`<li class="hito">
          <p class="hito__fecha">${x.fecha}</p>
          <div class="hito__cuerpo"><h2>${x.titulo}</h2>${paragraphs(x.texto)}${badge(ctx, x.certeza)}</div>
        </li>`)}
      </ol>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.historia, description: firstSentence(h.intro), body });
}

const initials = (name) => name.split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const firstSentence = (t) => String(t).split(/\n/)[0].slice(0, 158);

function personas(ctx) {
  const p = ctx.content.personas;
  const body = html`${pageHead(ctx.t.nav.personas, ctx.t.personas.titulo, p.intro)}
  <section class="seccion">
    <div class="contenedor">
      <h2>${ctx.t.personas.fundadores}</h2>
      <div class="rejilla rejilla--3">
        ${p.fundadores.map((f) => html`<article class="tarjeta persona">
          <span class="persona__sigla" aria-hidden="true">${initials(f.nombre)}</span>
          <h3>${f.nombre}</h3>
          <p class="persona__rol">${f.rol}</p>
          ${paragraphs(f.texto)}
          ${badge(ctx, f.certeza)}
        </article>`)}
      </div>
    </div>
  </section>
  <section class="seccion seccion--tinte" id="gobernanza">
    <div class="contenedor rejilla rejilla--2">
      <div><h2>${p.gobernanza.titulo}</h2>${paragraphs(p.gobernanza.texto)}</div>
      <div class="tarjeta">${bullets(p.gobernanza.puntos, 'lista lista--marcas')}</div>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.personas, description: firstSentence(p.intro), body });
}

function proyectos(ctx) {
  const p = ctx.content.proyectos;
  const body = html`${pageHead(ctx.t.nav.proyectos, ctx.t.proyectos.titulo, p.intro)}
  <section class="seccion">
    <div class="contenedor">
      <nav class="indice" aria-label="${ctx.t.proyectos.indiceAria}">
        ${p.areas.map((a) => html`<a href="#${a.id}">${a.titulo}</a>`)}
      </nav>
      ${p.areas.map((a) => html`<article class="area" id="${a.id}">
        <div class="area__cabeza">
          <span class="tarjeta__icono">${icon(a.id)}</span>
          <div><h2>${a.titulo}</h2><p class="entradilla">${a.resumen}</p></div>
        </div>
        <div class="rejilla rejilla--2">
          <div>${paragraphs(a.texto)}${badge(ctx, a.certeza)}</div>
          <div class="tarjeta">${bullets(a.puntos, 'lista lista--marcas')}</div>
        </div>
      </article>`)}
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.proyectos, description: firstSentence(p.intro), body });
}

function financiamiento(ctx) {
  const f = ctx.content.financiamiento;
  const t = ctx.t.financiamiento;
  const body = html`${pageHead(ctx.t.nav.financiamiento, t.titulo, f.intro)}
  <section class="seccion">
    <div class="contenedor">
      <h2>${t.fuentes}</h2>
      <div class="rejilla rejilla--3">
        ${f.fuentes.map((x) => html`<article class="tarjeta"><h3>${x.titulo}</h3>${paragraphs(x.texto)}${badge(ctx, x.certeza)}</article>`)}
      </div>
    </div>
  </section>
  <section class="seccion seccion--tinte" id="casita-belga">
    <div class="contenedor rejilla rejilla--2">
      <div><p class="antetitulo">${t.motor}</p><h2>${f.casitaBelga.titulo}</h2>${paragraphs(f.casitaBelga.texto)}</div>
      <div class="tarjeta"><h3>${t.ganancias}</h3>${bullets(f.casitaBelga.puntos, 'lista lista--marcas')}</div>
    </div>
  </section>
  <section class="seccion" id="asunto-abierto">
    <div class="contenedor contenedor--estrecho">
      <aside class="nota nota--duda">
        <p class="antetitulo">${t.asuntoAbierto} ${badge(ctx, 'por-confirmar')}</p>
        <h2>${f.asuntoAbierto.titulo}</h2>
        ${paragraphs(f.asuntoAbierto.texto)}
        ${bullets(f.asuntoAbierto.puntos)}
        <p><a href="${ctx.url('verificacion', 'no-confundir')}">${t.verParecidas}</a></p>
      </aside>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.financiamiento, description: firstSentence(f.intro), body });
}

function hostOf(url) {
  try { return new URL(url).host.replace(/^www\./, ''); } catch { return url; }
}

const external = (url, label) => html`<a href="${url}" rel="noopener noreferrer external">${label || hostOf(url)}</a>`;

function presencia(ctx) {
  const c = ctx.content;
  const t = ctx.t.presencia;
  const paises = [...new Set(c.lugares.map((l) => l.pais))];
  const propios = c.fuentes.filter((f) => /eslabonsocial\.|casitabelga\.be\/index/i.test(f.url));
  const body = html`${pageHead(ctx.t.nav.presencia, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor rejilla rejilla--2">
      ${paises.map((pais) => html`<div>
        <h2>${pais}</h2>
        ${c.lugares.filter((l) => l.pais === pais).map((l) => html`<article class="tarjeta tarjeta--lugar"><h3>${l.lugar}</h3><p>${l.texto}</p>${badge(ctx, l.certeza)}</article>`)}
      </div>`)}
    </div>
  </section>
  <section class="seccion seccion--tinte">
    <div class="contenedor">
      <h2>${t.sitiosTitulo}</h2>
      <p class="entradilla">${t.sitiosTexto}</p>
      <div class="rejilla rejilla--3">
        ${propios.map((f) => html`<article class="tarjeta"><h3>${external(f.url)}</h3><p>${f.nota}</p><p class="etiqueta">${f.idioma}</p></article>`)}
      </div>
      <p class="nota">${rich(ctx, t.nota)}</p>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.presencia, description: t.descripcion, body });
}

function verificacion(ctx) {
  const v = ctx.content.verificacion;
  const t = ctx.t.verificacion;
  const body = html`${pageHead(ctx.t.nav.verificacion, t.titulo, v.intro)}
  <section class="seccion">
    <div class="contenedor rejilla rejilla--2">
      <article class="tarjeta tarjeta--ok"><h2>${t.confirmado}</h2>${bullets(v.confirmado, 'lista lista--marcas')}</article>
      <article class="tarjeta tarjeta--duda" id="por-confirmar"><h2>${t.porConfirmar}</h2>${bullets(v.porConfirmar, 'lista lista--dudas')}</article>
    </div>
  </section>
  <section class="seccion seccion--tinte" id="como-verificar">
    <div class="contenedor">
      <h2>${t.comoVerificar}</h2>
      <ol class="pasos">
        ${v.comoVerificar.map((p) => html`<li class="tarjeta"><h3>${p.titulo}</h3><p>${p.texto}</p></li>`)}
      </ol>
    </div>
  </section>
  <section class="seccion" id="no-confundir">
    <div class="contenedor">
      <h2>${t.noConfundir}</h2>
      <div class="rejilla rejilla--2">
        ${v.noConfundir.map((n) => html`<article class="nota nota--duda"><h3>${n.nombre}</h3>${paragraphs(n.texto)}</article>`)}
      </div>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.verificacion, description: firstSentence(v.intro), body });
}

function preguntas(ctx) {
  const t = ctx.t.preguntas;
  const body = html`${pageHead(ctx.t.nav.preguntas, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor contenedor--estrecho">
      ${ctx.content.preguntas.map((p) => html`<details class="pregunta"><summary>${p.pregunta}</summary><div>${paragraphs(p.respuesta)}</div></details>`)}
      <p class="nota">${rich(ctx, t.nota)}</p>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.preguntas, description: t.descripcion, body });
}

function fuentes(ctx) {
  const t = ctx.t.fuentes;
  const body = html`${pageHead(ctx.t.nav.fuentes, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor contenedor--estrecho">
      <ol class="fuentes">
        ${ctx.content.fuentes.map((f) => html`<li>
          <h2>${external(f.url, f.titulo)}</h2>
          <p>${f.nota}</p>
          <p class="fuentes__meta"><span class="etiqueta">${f.idioma}</span> <span class="fuentes__url">${hostOf(f.url)}</span></p>
        </li>`)}
      </ol>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.fuentes, description: t.descripcion, body });
}

function contacto(ctx, { values = {}, errors = {}, sent = false } = {}) {
  const t = ctx.t.contacto;
  const hasErrors = Object.keys(errors).length > 0;
  const field = (name) => (errors[name] ? html`<p class="campo__error" id="error-${name}">${t.errores[name]}</p>` : '');
  const aria = (name) => (errors[name] ? raw(` aria-invalid="true" aria-describedby="error-${name}"`) : '');
  const body = html`${pageHead(ctx.t.nav.contacto, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor rejilla rejilla--2">
      <div>
        ${sent ? html`<div class="alerta alerta--ok" role="status"><h2>${t.enviadoTitulo}</h2><p>${t.enviadoTexto}</p></div>` : ''}
        ${hasErrors ? html`<div class="alerta alerta--error" role="alert"><h2>${t.erroresTitulo}</h2><p>${t.erroresTexto}</p></div>` : ''}
        <form class="formulario" method="post" action="${ctx.url('contacto')}" novalidate data-contacto data-llevas="${t.llevas}" data-enviando="${t.enviando}">
          ${csrfField(ctx)}
          <div class="campo">
            <label for="nombre">${t.nombre}</label>
            <input id="nombre" name="nombre" type="text" required minlength="2" maxlength="80" autocomplete="name" value="${values.nombre || ''}"${aria('nombre')}>
            ${field('nombre')}
          </div>
          <div class="campo">
            <label for="correo">${t.correo} <span class="campo__opcional">${t.opcional}</span></label>
            <input id="correo" name="correo" type="email" maxlength="120" autocomplete="email" inputmode="email" value="${values.correo || ''}"${aria('correo')}>
            <p class="campo__ayuda">${t.correoAyuda}</p>
            ${field('correo')}
          </div>
          <div class="campo">
            <label for="tipo">${t.tipo}</label>
            <select id="tipo" name="tipo" required${aria('tipo')}>
              ${TIPOS.map((k) => html`<option value="${k}"${values.tipo === k ? raw(' selected') : ''}>${t.tipos[k]}</option>`)}
            </select>
            ${field('tipo')}
          </div>
          <div class="campo">
            <label for="mensaje">${t.mensaje}</label>
            <textarea id="mensaje" name="mensaje" rows="7" required minlength="10" maxlength="2000"${aria('mensaje')}>${values.mensaje || ''}</textarea>
            <p class="campo__ayuda">${t.mensajeAyuda}</p>
            ${field('mensaje')}
          </div>
          <div class="campo campo--trampa" aria-hidden="true">
            <label for="empresa">${t.trampa}</label>
            <input id="empresa" name="empresa" type="text" tabindex="-1" autocomplete="off">
          </div>
          <div class="campo campo--casilla">
            <input id="acepto" name="acepto" type="checkbox" required${values.acepto ? raw(' checked') : ''}${aria('acepto')}>
            <label for="acepto">${rich(ctx, t.acepto)}</label>
            ${field('acepto')}
          </div>
          <button class="boton" type="submit">${t.enviar}</button>
        </form>
      </div>
      <aside class="lateral">
        <div class="nota">
          <h2>${t.destinoTitulo}</h2>
          <p>${t.destinoTexto}</p>
        </div>
        <div class="nota">
          <h2>${t.fundacionTitulo}</h2>
          <p>${t.fundacionTexto}</p>
          <p><a href="${ctx.url('presencia')}">${t.fundacionEnlace}</a></p>
        </div>
      </aside>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.contacto, description: t.descripcion, body });
}

function buscar(ctx, { query, results }) {
  const t = ctx.t.buscar;
  const count = results.length === 0 ? t.sinResultados : (results.length === 1 ? t.unResultado : t.variosResultados);
  const body = html`${pageHead(ctx.t.nav.buscar, t.titulo, '')}
  <section class="seccion">
    <div class="contenedor contenedor--estrecho">
      <form class="buscador" method="get" action="${ctx.url('buscar')}" role="search">
        <label for="q">${t.etiqueta}</label>
        <div class="buscador__fila">
          <input id="q" name="q" type="search" maxlength="80" value="${query}" placeholder="${t.ejemplo}" autocomplete="off">
          <button class="boton" type="submit">${t.boton}</button>
        </div>
      </form>
      ${query ? html`<p class="buscador__cuenta" role="status">${fmt(count, { n: results.length, q: query })}</p>` : ''}
      <ol class="resultados">
        ${results.map((r) => html`<li>
          <p class="etiqueta">${r.seccion}</p>
          <h2><a href="${r.url}">${r.titulo}</a></h2>
          <p>${r.extracto.antes}${r.extracto.marca ? html`<mark>${r.extracto.marca}</mark>` : ''}${r.extracto.despues}${r.extracto.corte ? '…' : ''}</p>
        </li>`)}
      </ol>
    </div>
  </section>`;
  return layout(ctx, { title: query ? fmt(t.tituloConsulta, { q: query }) : ctx.t.nav.buscar, body, noindex: true });
}

function cookies(ctx, { saved = false } = {}) {
  const t = ctx.t.cookies;
  const media = Boolean(ctx.consent && ctx.consent.multimedia);
  const n = ctx.cookieNames;
  const row = (name, tipo, uso, dur) => html`<tr><th scope="row">${name}</th><td>${tipo}</td><td>${uso}</td><td>${dur}</td></tr>`;
  const code = (name) => html`<code>${name}</code>`;
  const body = html`${pageHead(ctx.t.nav.cookies, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor contenedor--estrecho">
      ${saved ? html`<div class="alerta alerta--ok" role="status"><h2>${t.guardadoTitulo}</h2><p>${t.guardadoTexto}</p></div>` : ''}
      <h2>${t.eleccion}</h2>
      <form class="formulario" method="post" action="/cookies/consentimiento">
        ${csrfField(ctx)}
        <input type="hidden" name="volver" value="${ctx.url('cookies')}?guardado=1">
        <input type="hidden" name="idioma" value="${ctx.lang}">
        <div class="opcion">
          <input id="necesarias" type="checkbox" checked disabled>
          <label for="necesarias"><strong>${t.necesariasNombre}</strong> ${t.necesariasTexto}</label>
        </div>
        <div class="opcion">
          <input id="funcionales" type="checkbox" checked disabled>
          <label for="funcionales"><strong>${t.funcionalesNombre}</strong> ${t.funcionalesTexto}</label>
        </div>
        <div class="opcion">
          <input id="multimedia" name="multimedia" type="checkbox"${media ? raw(' checked') : ''}>
          <label for="multimedia"><strong>${t.multimediaNombre}</strong>. ${t.multimediaTexto}</label>
        </div>
        <button class="boton" type="submit" name="accion" value="guardar">${t.guardar}</button>
      </form>

      <h2>${t.tablaTitulo}</h2>
      <div class="tabla-envoltura" tabindex="0" role="region" aria-label="${t.tablaTitulo}">
        <table class="tabla">
          <thead><tr><th scope="col">${t.colCookie}</th><th scope="col">${t.colTipo}</th><th scope="col">${t.colUso}</th><th scope="col">${t.colDuracion}</th></tr></thead>
          <tbody>
            ${row(code(n.csrf), t.tipoNecesaria, t.usoCsrf, t.durSesion)}
            ${row(code(n.consent), t.tipoNecesaria, t.usoConsent, t.dur180)}
            ${row(code(n.theme), t.tipoFuncional, t.usoTema, t.dur180)}
            ${row(code(n.lang), t.tipoFuncional, t.usoIdioma, t.dur180)}
            ${row(t.nombreTerceros, t.tipoOpcional, t.usoTerceros, t.durTerceros)}
          </tbody>
        </table>
      </div>

      <h2>${t.noHaceTitulo}</h2>
      ${bullets(t.noHace, 'lista lista--marcas')}
      <p>${t.cierre}</p>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.cookies, description: t.descripcion, body });
}

function privacidad(ctx) {
  const t = ctx.t.privacidad;
  const contact = ctx.contactEmail
    ? rich(ctx, t.contactoConCorreo, { correo: html`<a href="mailto:${ctx.contactEmail}">${ctx.contactEmail}</a>` })
    : rich(ctx, t.contactoSinCorreo);
  const body = html`${pageHead(ctx.t.nav.privacidad, t.titulo, t.intro)}
  <section class="seccion">
    <div class="contenedor contenedor--estrecho prosa">
      <h2>${t.responsableTitulo}</h2>
      <p>${t.responsableTexto} ${contact}</p>
      <h2>${t.datosTitulo}</h2>
      ${bullets(t.datos)}
      <h2>${t.usoTitulo}</h2>
      <p>${t.usoTexto}</p>
      <h2>${t.plazoTitulo}</h2>
      <p>${t.plazoTexto}</p>
      <h2>${t.videosTitulo}</h2>
      <p>${t.videosTexto}</p>
      <h2>${t.derechosTitulo}</h2>
      <p>${t.derechosTexto} ${contact}</p>
      <h2>${t.enlacesTitulo}</h2>
      <p>${t.enlacesTexto}</p>
      <p class="nota">${rich(ctx, t.nota)}</p>
    </div>
  </section>`;
  return layout(ctx, { title: ctx.t.nav.privacidad, description: t.descripcion, body });
}

function error(ctx, { status }) {
  const e = ctx.t.errores[status] || ctx.t.errores.generico;
  const body = html`<section class="seccion error">
    <div class="contenedor contenedor--estrecho">
      <p class="error__codigo">${status}</p>
      <h1>${e.titulo}</h1>
      <p>${e.mensaje}</p>
      <p class="error__acciones"><a class="boton" href="${ctx.url('inicio')}">${ctx.t.comun.irInicio}</a> <a class="boton boton--secundario" href="${ctx.url('buscar')}">${ctx.t.comun.buscarSitio}</a></p>
    </div>
  </section>`;
  return layout(ctx, { title: e.titulo, body, noindex: true });
}

/** Último recurso si falla la propia página de error: texto fijo en los tres idiomas, sin plantillas. */
function fallbackError(status) {
  const code = Number.isInteger(status) ? status : 500;
  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Error ${code}</title>
</head>
<body>
<h1>Error ${code}</h1>
<p lang="es">Algo salió mal. Inténtalo de nuevo en unos minutos. <a href="/">Ir al inicio</a></p>
<p lang="en">Something went wrong. Please try again in a few minutes. <a href="/en">Go to the home page</a></p>
<p lang="nl">Er is iets misgelopen. Probeer het over enkele minuten opnieuw. <a href="/nl">Naar de startpagina</a></p>
</body>
</html>`;
}

module.exports = {
  NAV, FOOT, inicio, historia, personas, proyectos, financiamiento, presencia, verificacion,
  videos, galeria, preguntas, fuentes, contacto, buscar, cookies, privacidad, error, fallbackError,
};
