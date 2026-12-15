'use strict';

const path = require('node:path');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const { rateLimit, ipKeyGenerator } = require('express-rate-limit');

const config = require('./config');
const security = require('./security');
const store = require('./store');
const views = require('./views');
const i18n = require('./i18n');
const videoCatalog = require('./videos');
const photoGallery = require('./galeria');
const pkg = require('../package.json');
const { load } = require('./content');
const { buildIndex, search } = require('./search');

const { LANGS, DEFAULT_LANG, pathFor } = i18n;

/** Páginas sin lógica propia: clave → vista. El resto (buscar, cookies, contacto) se declara aparte. */
const SIMPLE = ['inicio', 'historia', 'personas', 'proyectos', 'financiamiento', 'presencia', 'verificacion', 'videos', 'preguntas', 'fuentes', 'privacidad'];
/**
 * Funciones del navegador que el sitio no usa, desactivadas también para los marcos incrustados.
 * Pantalla completa, reproducción automática e imagen sobre imagen quedan con su valor por defecto:
 * los reproductores de video las necesitan.
 */
const PERMISSIONS_POLICY = [
  'accelerometer', 'browsing-topics', 'camera', 'display-capture', 'geolocation', 'gyroscope', 'hid',
  'magnetometer', 'microphone', 'midi', 'payment', 'serial', 'usb',
].map((f) => `${f}=()`).join(', ');
const YEAR = 365 * 24 * 60 * 60;
/** El buscador no se indexa, así que no entra en el mapa del sitio. */
const SITEMAP = i18n.PAGE_KEYS.filter((k) => k !== 'buscar');

/**
 * Crea la aplicación. Las opciones sirven para las pruebas:
 *   siteMode: 'revision' | 'publico' (por defecto, el de la configuración)
 *   videos:   catálogo alternativo a content/videos.json
 *   fotos:    galería alternativa a content/galeria.json
 */
function createApp(options = {}) {
  const siteMode = options.siteMode || config.siteMode;
  const revision = siteMode !== 'publico';
  const contents = load();
  i18n.validateLocales();
  const videos = options.videos ? videoCatalog.validate(options.videos) : videoCatalog.load();
  const fotos = options.fotos ? photoGallery.validate(options.fotos) : photoGallery.load();
  const indexes = Object.fromEntries(LANGS.map((l) => [l, buildIndex(contents[l], l, videos, fotos)]));
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.set('query parser', 'simple');

  /* ---------- Cabeceras de seguridad ---------- */
  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        defaultSrc: ["'none'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'"],
        connectSrc: ["'self'"],
        mediaSrc: ["'self'"],
        // Únicos marcos permitidos: los reproductores de video, y solo tras el permiso del visitante.
        frameSrc: ['https://www.youtube-nocookie.com', 'https://player.vimeo.com'],
        manifestSrc: ["'self'"],
        formAction: ["'self'"],
        baseUri: ["'none'"],
        frameAncestors: ["'none'"],
        objectSrc: ["'none'"],
        ...(config.prod ? { upgradeInsecureRequests: [] } : {}),
      },
    },
    strictTransportSecurity: config.prod ? { maxAge: 31536000, includeSubDomains: true } : false,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    frameguard: { action: 'deny' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    crossOriginResourcePolicy: { policy: 'same-origin' },
  }));
  app.use((req, res, next) => {
    res.set('Permissions-Policy', PERMISSIONS_POLICY);
    // En revisión, ningún buscador debe indexar el sitio (páginas, archivos ni API).
    if (revision) res.set('X-Robots-Tag', 'noindex, nofollow');
    next();
  });

  if (config.forceHttps) {
    app.use((req, res, next) => {
      if (req.secure) return next();
      res.redirect(308, `https://${req.get('host')}${req.originalUrl}`);
    });
  }

  // En modo función, la red de Netlify ya comprime las respuestas.
  if (!config.serverless) app.use(compression());

  /* ---------- Archivos estáticos ---------- */
  app.use(express.static(path.join(__dirname, '..', 'public'), {
    maxAge: config.prod ? '1h' : 0,
    index: false,
    // Sin redirección de carpetas: /videos es una página, aunque exista la carpeta public/videos.
    redirect: false,
    dotfiles: 'ignore',
    setHeaders: (res) => {
      res.set('X-Content-Type-Options', 'nosniff');
      // Las direcciones con versión (?v=resumen del contenido) cambian con cada cambio del archivo:
      // pueden guardarse un año. Las demás se revalidan pronto.
      if (config.prod && res.req.query.v) res.set('Cache-Control', `public, max-age=${YEAR}, immutable`);
    },
  }));
  app.get('/favicon.ico', (req, res) => res.redirect(301, '/img/favicon.png'));

  /* ---------- Límites y lectura de peticiones ---------- */
  const limiter = (limit, windowMs, extra = {}) => rateLimit({
    windowMs,
    limit,
    ...extra,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    // En modo función no hay conexión directa: la IP llega en una cabecera de Netlify.
    keyGenerator: (req) => {
      const ip = req.ip || req.get('x-nf-client-connection-ip');
      return ip ? ipKeyGenerator(ip) : 'desconocido';
    },
    handler: (req, res, next) => {
      const err = new Error('Demasiadas peticiones.');
      err.status = 429;
      next(err);
    },
  });
  // Las cookies se leen antes que los límites y el cuerpo: la página de error (429, 400, 413) también las necesita.
  app.use(cookieParser());
  app.use(limiter(config.globalLimit, 15 * 60 * 1000));
  app.use(express.urlencoded({ extended: false, limit: '10kb', parameterLimit: 20 }));
  app.use(express.json({ limit: '10kb' }));
  app.use(security.csrfToken);

  /* ---------- Contexto común de las vistas ---------- */

  /** Idioma de la petición: el de la ruta; en las acciones sin ruta propia, el que declara el formulario. */
  function requestLang(req) {
    const fromPath = i18n.langOfPath(req.path);
    if (fromPath !== DEFAULT_LANG) return fromPath;
    const declared = req.body && req.body.idioma;
    return i18n.isLang(declared) ? declared : DEFAULT_LANG;
  }

  function context(req, res, pageKey = null, lang = requestLang(req)) {
    const langCookie = security.readLang(req);
    const preferred = i18n.preferredLang(req.get('accept-language'));
    // Dirección a la que volver tras cambiar idioma, tema o cookies: la actual, si es segura.
    const back = security.safeReturnPath(req.method === 'GET' ? req.originalUrl : req.path);
    return {
      lang,
      t: i18n.locale(lang),
      content: contents[lang],
      videos,
      fotos,
      pageKey,
      path: req.path,
      returnPath: back === '/' && req.path !== '/' ? req.path : back,
      url: (key, hash) => pathFor(lang, key, hash),
      csrf: res.locals.csrf || '',
      consent: security.readConsent(req),
      theme: security.readTheme(req),
      // Solo se sugiere otro idioma en las páginas en español y a quien aún no eligió ninguno.
      suggestLang: lang === DEFAULT_LANG && !langCookie && preferred && preferred !== DEFAULT_LANG ? preferred : null,
      siteMode,
      siteUrl: config.siteUrl,
      contactEmail: config.contactEmail,
      cookieNames: security.NAMES,
    };
  }

  const page = (res, markup, status = 200) => {
    res.status(status).set('Cache-Control', 'private, no-cache').vary('Cookie').vary('Accept-Language').type('html').send(markup);
  };
  const wantsJson = (req) => req.is('json') || (req.get('accept') || '').includes('application/json');
  const queryLang = (req) => {
    if (req.query.lang === undefined) return DEFAULT_LANG;
    if (i18n.isLang(req.query.lang)) return req.query.lang;
    const err = new Error('Idioma no admitido.');
    err.status = 400;
    throw err;
  };

  /* ---------- Idioma ---------- */

  // Elegir idioma en el encabezado guarda la cookie funcional es_idioma y lleva a la misma página traducida.
  app.get('/idioma/:lang', (req, res, next) => {
    const { lang } = req.params;
    if (!i18n.isLang(lang)) return next();
    security.writeLang(res, lang);
    const back = security.safeReturnPath(req.query.volver);
    res.set('Cache-Control', 'no-store').redirect(303, i18n.translatePath(back, lang));
  });

  // Quien ya eligió inglés o neerlandés entra directo a su portada. Nunca se redirige por Accept-Language.
  app.get('/', (req, res, next) => {
    const chosen = security.readLang(req);
    if (!chosen || chosen === DEFAULT_LANG) return next();
    res.set('Cache-Control', 'private, no-store').vary('Cookie').redirect(302, pathFor(chosen, 'inicio'));
  });

  /* ---------- Páginas, en cada idioma ---------- */
  // Un solo contador para el formulario: el cupo no se multiplica por idioma.
  // Solo cuentan los envíos aceptados: equivocarse en un campo no gasta el cupo (el límite general sí cuenta).
  const contactLimiter = limiter(config.contactLimit, 60 * 60 * 1000, { skipFailedRequests: true });
  for (const lang of LANGS) {
    const at = (key) => pathFor(lang, key);
    const ctx = (req, res, key) => context(req, res, key, lang);

    for (const key of SIMPLE) {
      app.get(at(key), (req, res) => page(res, views[key](ctx(req, res, key))));
    }

    app.get(at('buscar'), (req, res) => {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      page(res, views.buscar(ctx(req, res, 'buscar'), search(indexes[lang], q)));
    });

    app.get(at('galeria'), (req, res) => {
      // El filtro por área funciona sin JavaScript: ?area=salud. Un área desconocida muestra todo.
      const area = typeof req.query.area === 'string' ? req.query.area : null;
      page(res, views.galeria(ctx(req, res, 'galeria'), { area }));
    });

    app.get(at('cookies'), (req, res) => {
      page(res, views.cookies(ctx(req, res, 'cookies'), { saved: req.query.guardado === '1' }));
    });

    app.get(at('contacto'), (req, res) => {
      page(res, views.contacto(ctx(req, res, 'contacto'), { sent: req.query.enviado === '1' }));
    });

    app.post(at('contacto'), contactLimiter, security.csrfProtect, async (req, res, next) => {
      try {
        const done = `${at('contacto')}?enviado=1`;
        // Campo trampa: los robots lo rellenan. Se responde como si todo fuera bien, sin guardar nada.
        if (req.body.empresa) return res.redirect(303, done);
        const { data, errors, ok } = store.validate(req.body);
        if (!ok) return page(res, views.contacto(ctx(req, res, 'contacto'), { values: data, errors }), 422);
        await store.save(data, lang);
        res.redirect(303, done);
      } catch (err) {
        next(err);
      }
    });
  }

  /* ---------- Acciones comunes ---------- */

  // Consentimiento v2: una sola categoría opcional, el contenido multimedia externo.
  app.post('/cookies/consentimiento', security.csrfProtect, (req, res) => {
    const { accion, multimedia } = req.body;
    const allow = accion === 'aceptar' || accion === 'multimedia' || (accion === 'guardar' && (multimedia === 'on' || multimedia === true));
    security.writeConsent(res, allow);
    if (wantsJson(req)) return res.set('Cache-Control', 'no-store').json({ ok: true, multimedia: allow });
    res.redirect(303, security.safeReturnPath(req.body.volver));
  });

  // Tema: «claro» y «oscuro» guardan la cookie funcional es_tema; «sistema» la borra.
  app.post('/preferencias/tema', security.csrfProtect, (req, res, next) => {
    const { tema } = req.body;
    if (!security.THEME_CHOICES.includes(tema)) {
      const err = new Error('Tema no admitido.');
      err.status = 400;
      return next(err);
    }
    security.writeTheme(res, tema);
    if (wantsJson(req)) return res.set('Cache-Control', 'no-store').json({ ok: true, tema });
    res.redirect(303, security.safeReturnPath(req.body.volver));
  });

  /* ---------- API pública de solo lectura ---------- */
  // Comprobación de salud para monitores: sin caché y fuera de los buscadores.
  const health = (req, res) => res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }).json({ ok: true, version: pkg.version });
  app.get('/salud', health);
  app.get('/api/salud', health);
  app.get('/api/contenido', (req, res) => {
    res.set('Cache-Control', 'public, max-age=300').json(contents[queryLang(req)]);
  });
  app.get('/api/videos', (req, res) => res.set('Cache-Control', 'public, max-age=300').json(videos));
  app.get('/api/galeria', (req, res) => res.set('Cache-Control', 'public, max-age=300').json(fotos));
  app.get('/api/buscar', (req, res) => {
    const lang = queryLang(req);
    res.set('Cache-Control', 'no-store').json({ lang, ...search(indexes[lang], typeof req.query.q === 'string' ? req.query.q : '') });
  });

  /* ---------- Buscadores ---------- */
  app.get('/robots.txt', (req, res) => {
    const lines = revision
      ? ['User-agent: *', 'Disallow: /']
      : ['User-agent: *', 'Disallow: /api/', 'Disallow: /idioma/', 'Disallow: /salud', ...LANGS.map((l) => `Disallow: ${pathFor(l, 'buscar')}`), `Sitemap: ${config.siteUrl}/sitemap.xml`];
    res.type('text/plain').send(`${lines.join('\n')}\n`);
  });
  // Contacto para avisos de seguridad (RFC 9116). La fecha de caducidad se renueva sola.
  app.get('/.well-known/security.txt', (req, res) => {
    const expires = new Date(Date.now() + 180 * 24 * 60 * 60 * 1000);
    expires.setUTCHours(0, 0, 0, 0);
    const lines = [
      ...(config.contactEmail ? [`Contact: mailto:${config.contactEmail}`] : []),
      ...LANGS.map((l) => `Contact: ${config.siteUrl}${pathFor(l, 'contacto')}`),
      `Expires: ${expires.toISOString()}`,
      `Preferred-Languages: ${LANGS.join(', ')}`,
      `Canonical: ${config.siteUrl}/.well-known/security.txt`,
    ];
    res.set('Cache-Control', 'public, max-age=86400').type('text/plain').send(`${lines.join('\n')}\n`);
  });
  app.get('/security.txt', (req, res) => res.redirect(301, '/.well-known/security.txt'));

  app.get('/sitemap.xml', (req, res) => {
    const abs = (lang, key) => config.siteUrl + pathFor(lang, key);
    const urls = SITEMAP.flatMap((key) => LANGS.map((lang) => [
      '  <url>',
      `    <loc>${abs(lang, key)}</loc>`,
      `    <lastmod>${contents[lang].meta.actualizado}</lastmod>`,
      ...LANGS.map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt}" href="${abs(alt, key)}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${abs(DEFAULT_LANG, key)}"/>`,
      '  </url>',
    ].join('\n'))).join('\n');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`);
  });

  /* ---------- Errores ---------- */
  app.use((req, res, next) => {
    const err = new Error('No encontrado');
    err.status = 404;
    next(err);
  });

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    let status = err.status || err.statusCode || 500;
    if (status < 400 || status > 599) status = 500;
    if (status >= 500) console.error(err);
    // Si la respuesta ya empezó, solo queda cortar la conexión.
    if (res.headersSent) return res.destroy();

    try {
      const lang = requestLang(req);
      const texts = i18n.locale(lang).errores;
      const { titulo } = texts[status] || texts.generico;

      if (req.path.startsWith('/api/') || wantsJson(req)) {
        return res.status(status).set('Cache-Control', 'no-store').json({ ok: false, error: titulo });
      }
      page(res, views.error(context(req, res, null, lang), { status }), status);
    } catch (fatal) {
      // La página de error no debe poder fallar: último recurso, sin plantillas ni detalles internos.
      console.error(fatal);
      res.status(status).set('Cache-Control', 'no-store').type('html').send(views.fallbackError(status));
    }
  });

  return app;
}

module.exports = { createApp };
