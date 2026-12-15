'use strict';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.env.CONTACT_LIMIT = '12';
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'eslabon-'));
delete process.env.SITE_MODE;
const { createApp } = require('../src/app');
const { readAll } = require('../src/store');
const i18n = require('../src/i18n');
const content = require('../src/content');
const videoCatalog = require('../src/videos');
const { esc } = require('../src/html');

const { LANGS, PAGE_KEYS, pathFor } = i18n;

/** Catálogo de prueba: un video propio, uno de YouTube y uno de Vimeo. */
const textos = (t) => ({ es: t, en: t, nl: t });
const VIDEOS = [
  {
    id: 'propio', tipo: 'archivo', archivo: '/media/propio.mp4', poster: '/media/propio.jpg', duracion: '0:42', fecha: '2026-11',
    idiomaAudio: 'es', subtitulos: { es: '/media/propio.es.vtt', en: '/media/propio.en.vtt', nl: '/media/propio.nl.vtt' },
    destacado: true, titulo: textos('Video propio'), descripcion: textos('Descripción del video propio.'),
  },
  { id: 'en-youtube', tipo: 'youtube', youtubeId: 'abcDEF_-123', poster: '/media/yt.jpg', duracion: '3:05', fecha: '2026-10', idiomaAudio: 'es', titulo: textos('Video en YouTube'), descripcion: textos('Alojado fuera.') },
  { id: 'en-vimeo', tipo: 'vimeo', vimeoId: '123456789', poster: '/media/vm.jpg', duracion: '1:10', fecha: '2026-09', idiomaAudio: 'nl', titulo: textos('Video en Vimeo'), descripcion: textos('Alojado fuera.') },
];

const servers = {};
const start = async (name, options) => {
  const server = createApp(options).listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  servers[name] = { server, base: `http://127.0.0.1:${server.address().port}` };
};

before(async () => {
  await start('revision', {});                                   // modo por defecto, catálogo real
  await start('publico', { siteMode: 'publico', videos: VIDEOS }); // sitio abierto, catálogo de prueba
});
after(() => {
  for (const { server } of Object.values(servers)) server.close();
  fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true });
});

const get = (url, headers = {}, app = 'revision') => fetch(servers[app].base + url, { headers, redirect: 'manual' });
const text = async (url, headers, app) => (await get(url, headers, app)).text();

/** Abre una página y devuelve la cookie y el token CSRF, como haría un navegador. */
async function session(page = '/contacto', app = 'revision') {
  const res = await get(page, {}, app);
  const cookie = res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const token = /name="csrf-token" content="([^"]+)"/.exec(await res.text())[1];
  return { cookie, token };
}

function post(url, fields, cookie, app = 'revision') {
  return fetch(servers[app].base + url, {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...(cookie ? { Cookie: cookie } : {}) },
    body: new URLSearchParams(fields).toString(),
  });
}

const setCookie = (res, name) => res.headers.getSetCookie().find((c) => c.startsWith(`${name}=`));

/* ---------- Idiomas y rutas ---------- */

test('cada página responde 200 en los tres idiomas, con su lang y sus alternativas hreflang', async () => {
  for (const lang of LANGS) {
    for (const key of PAGE_KEYS) {
      const url = pathFor(lang, key);
      const res = await get(url);
      assert.equal(res.status, 200, url);
      assert.match(res.headers.get('content-type'), /text\/html/);
      const body = await res.text();
      assert.ok(body.includes(`<html lang="${lang}"`), `${url}: lang`);
      assert.ok(body.includes(`property="og:locale" content="${i18n.OG_LOCALE[lang]}"`), `${url}: og:locale`);
      assert.ok(body.includes(`<link rel="canonical" href="http://localhost:3000${url}">`), `${url}: canonical`);
      for (const alt of LANGS) {
        assert.ok(body.includes(`<link rel="alternate" hreflang="${alt}" href="http://localhost:3000${pathFor(alt, key)}">`), `${url}: hreflang ${alt}`);
      }
      assert.ok(body.includes(`<link rel="alternate" hreflang="x-default" href="http://localhost:3000${pathFor('es', key)}">`), `${url}: x-default`);
      assert.ok(body.includes(i18n.locale(lang).comun.saltar), `${url}: enlace para saltar`);
      assert.doesNotMatch(body, /undefined|\[object Object\]/, url);
    }
  }
});

test('las direcciones están traducidas y los títulos también', async () => {
  assert.equal(pathFor('es', 'historia'), '/historia');
  assert.equal(pathFor('en', 'historia'), '/en/history');
  assert.equal(pathFor('nl', 'historia'), '/nl/geschiedenis');
  assert.equal(pathFor('en', 'inicio'), '/en');
  assert.deepEqual(i18n.resolve('/nl/vragen/'), { lang: 'nl', key: 'preguntas' });
  assert.match(await text('/en/history'), /<title>History · /);
  assert.match(await text('/nl/financiering'), /<title>Financiering · /);
  assert.match(await text('/nl/vragen'), /Veelgestelde vragen/);
  // Las direcciones de un idioma no existen bajo el prefijo de otro.
  assert.equal((await get('/en/historia')).status, 404);
  assert.equal((await get('/history')).status, 404);
});

test('los archivos de textos y de contenido tienen la misma estructura en los tres idiomas', () => {
  assert.doesNotThrow(() => i18n.validateLocales());
  const all = content.load();
  assert.deepEqual(Object.keys(all), LANGS);
  const roto = structuredClone(all);
  delete roto.nl.historia.hitos[0].titulo;
  assert.throws(() => content.validateAll(roto), /nl\.json/);
  const sinClave = structuredClone(i18n.LOCALES);
  delete sinClave.en.nav.videos;
  assert.throws(() => i18n.validateLocales(sinClave), /locales\/en\.json/);
});

test('el selector de idioma conserva la página y guarda la cookie funcional', async () => {
  const body = await text('/historia');
  assert.match(body, /<a href="\/idioma\/en\?volver=%2Fhistoria" lang="en" hreflang="en"/);
  assert.match(body, /<a href="\/idioma\/es\?volver=%2Fhistoria" lang="es" hreflang="es"[^>]* aria-current="true"/);

  const en = await get('/idioma/en?volver=%2Fhistoria');
  assert.equal(en.status, 303);
  assert.equal(en.headers.get('location'), '/en/history');
  const cookie = setCookie(en, 'es_idioma');
  assert.match(cookie, /^es_idioma=en;/);
  assert.match(cookie, /Max-Age=15552000/);
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);

  const nl = await get('/idioma/nl?volver=' + encodeURIComponent('/en/search?q=salud'));
  assert.equal(nl.headers.get('location'), '/nl/zoeken?q=salud');
  const es = await get('/idioma/es?volver=%2Fnl%2Fvideos');
  assert.equal(es.headers.get('location'), '/videos');
  // Destinos externos o desconocidos acaban en la portada del idioma; idiomas desconocidos, en 404.
  assert.equal((await get('/idioma/en?volver=https://malo.example')).headers.get('location'), '/en');
  assert.equal((await get('/idioma/en?volver=//malo.example')).headers.get('location'), '/en');
  assert.equal((await get('/idioma/fr?volver=/')).status, 404);
});

test('la portada redirige solo a quien eligió idioma, nunca por Accept-Language', async () => {
  const en = await get('/', { Cookie: 'es_idioma=en' });
  assert.equal(en.status, 302);
  assert.equal(en.headers.get('location'), '/en');
  assert.equal((await get('/', { Cookie: 'es_idioma=nl' })).headers.get('location'), '/nl');
  assert.equal((await get('/', { Cookie: 'es_idioma=es' })).status, 200);
  assert.equal((await get('/', { Cookie: 'es_idioma=xx' })).status, 200);
  assert.equal((await get('/', { 'Accept-Language': 'nl-BE,nl;q=0.9' })).status, 200);
  // Una visita normal no crea cookies de idioma ni de tema.
  const plain = await get('/');
  assert.deepEqual(plain.headers.getSetCookie().map((c) => c.split('=')[0]), ['es_csrf']);
});

test('con Accept-Language en inglés o neerlandés se ofrece el idioma, sin redirigir', async () => {
  const nl = await text('/historia', { 'Accept-Language': 'nl-BE,nl;q=0.9,en;q=0.8,es;q=0.5' });
  assert.match(nl, /data-aviso-idioma/);
  assert.match(nl, /Deze pagina is ook beschikbaar in het Nederlands/);
  assert.match(nl, /href="\/idioma\/nl\?volver=%2Fhistoria"/);
  assert.match(nl, /href="\/idioma\/es\?volver=%2Fhistoria"[^>]*data-cerrar/);
  assert.match(await text('/', { 'Accept-Language': 'en-GB,en;q=0.9' }), /This page is also available in English/);

  assert.doesNotMatch(await text('/', { 'Accept-Language': 'es-EC,es;q=0.9,en;q=0.8' }), /data-aviso-idioma/);
  assert.doesNotMatch(await text('/', { 'Accept-Language': 'fr-FR,fr;q=0.9' }), /data-aviso-idioma/);
  assert.doesNotMatch(await text('/'), /data-aviso-idioma/);
  // Quien ya eligió idioma no vuelve a ver la sugerencia; en las páginas traducidas tampoco aparece.
  assert.doesNotMatch(await text('/', { 'Accept-Language': 'nl', Cookie: 'es_idioma=es' }), /data-aviso-idioma/);
  assert.doesNotMatch(await text('/en', { 'Accept-Language': 'nl' }), /data-aviso-idioma/);
});

/* ---------- Seguridad ---------- */

test('envía las cabeceras de seguridad y solo permite marcos de YouTube y Vimeo', async () => {
  const res = await get('/');
  const csp = res.headers.get('content-security-policy');
  assert.match(csp, /default-src 'none'/);
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /style-src 'self'/);
  assert.match(csp, /media-src 'self'/);
  assert.match(csp, /frame-ancestors 'none'/);
  const frames = /frame-src ([^;]+)/.exec(csp)[1].trim().split(/\s+/).sort();
  assert.deepEqual(frames, ['https://player.vimeo.com', 'https://www.youtube-nocookie.com']);
  assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-powered-by'), null);
  assert.match(res.headers.get('referrer-policy'), /strict-origin/);
  assert.ok(res.headers.get('permissions-policy'));
});

test('las páginas no usan estilos ni guiones en línea', async () => {
  for (const [url, app] of [['/', 'revision'], ['/videos', 'publico'], ['/nl/videos', 'revision'], ['/en/cookies', 'revision'], ['/contacto', 'revision']]) {
    const body = await text(url, { 'Accept-Language': 'nl' }, app);
    assert.doesNotMatch(body, /<script(?![^>]*\ssrc=)/, url);
    assert.doesNotMatch(body, /<style|\sstyle="|\son\w+="/, url);
  }
});

test('la cookie CSRF es HttpOnly y SameSite', async () => {
  const cookie = setCookie(await get('/'), 'es_csrf');
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
});

test('las rutas inexistentes devuelven un 404 en el idioma de la dirección', async () => {
  const es = await get('/no-existe');
  assert.equal(es.status, 404);
  const esBody = await es.text();
  assert.match(esBody, /Página no encontrada/);
  assert.match(esBody, /<html lang="es"/);
  assert.doesNotMatch(esBody, /rel="canonical"|hreflang="x-default"/);
  const en = await text('/en/does-not-exist');
  assert.match(en, /<html lang="en"/);
  assert.match(en, /Page not found/);
  assert.match(en, /href="\/en"/);
  const nl = await text('/nl/bestaat-niet');
  assert.match(nl, /<html lang="nl"/);
  assert.match(nl, /Pagina niet gevonden/);
});

/* ---------- Buscador y API ---------- */

test('el buscador es propio de cada idioma, ignora tildes y escapa la consulta', async () => {
  const es = await (await get('/api/buscar?q=educacion')).json();
  assert.equal(es.lang, 'es');
  assert.ok(es.results.length > 0);
  assert.ok(es.results.every((r) => !/^\/(en|nl)(\/|$)/.test(r.url)));

  const en = await (await get('/api/buscar?q=education&lang=en')).json();
  assert.ok(en.results.length > 0);
  assert.ok(en.results.every((r) => r.url === '/en' || r.url.startsWith('/en/') || r.url.startsWith('/en#')));
  const nl = await (await get('/api/buscar?q=onderwijs&lang=nl')).json();
  assert.ok(nl.results.length > 0);
  assert.ok(nl.results.every((r) => r.url.startsWith('/nl')));
  assert.equal((await (await get('/api/buscar?q=onderwijs&lang=es')).json()).results.length, 0);
  assert.equal((await get('/api/buscar?q=x&lang=fr')).status, 400);

  assert.match(await text('/nl/zoeken?q=onderwijs'), /resultaten voor ‘onderwijs’|1 resultaat voor ‘onderwijs’/);
  assert.match(await text('/en/search?q=zzzzqqq'), /No results for “zzzzqqq”/);
  const xss = await text('/buscar?q=' + encodeURIComponent('<script>alert(1)</script>'));
  assert.doesNotMatch(xss, /<script>alert/);
  assert.match(xss, /&lt;script&gt;/);
});

test('la API entrega el contenido de cada idioma', async () => {
  assert.deepEqual(await (await get('/api/salud')).json(), { ok: true });
  const es = await (await get('/api/contenido')).json();
  const en = await (await get('/api/contenido?lang=en')).json();
  const nl = await (await get('/api/contenido?lang=nl')).json();
  assert.equal(es.meta.sigla, 'FUNESEC');
  assert.equal(en.meta.sigla, 'FUNESEC');
  assert.notEqual(en.inicio.titular, es.inicio.titular);
  assert.notEqual(nl.inicio.titular, en.inicio.titular);
  assert.equal((await get('/api/contenido?lang=de')).status, 400);
  assert.ok(Array.isArray(await (await get('/api/videos')).json()));
});

/* ---------- Formulario de contacto ---------- */

test('el formulario rechaza envíos sin token o desde otro origen', async () => {
  const fields = { nombre: 'Ana', tipo: 'correccion', mensaje: 'Un mensaje de prueba válido.', acepto: 'on' };
  assert.equal((await post('/contacto', fields)).status, 403);
  const { cookie, token } = await session();
  assert.equal((await post('/contacto', { ...fields, _csrf: 'falso.token' }, cookie)).status, 403);
  const cross = await fetch(servers.revision.base + '/contacto', {
    method: 'POST', redirect: 'manual',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Cookie: cookie, Origin: 'https://malo.example' },
    body: new URLSearchParams({ ...fields, _csrf: token }).toString(),
  });
  assert.equal(cross.status, 403);
  // El error de un formulario caducado sale en el idioma de la página.
  const en = await post('/en/contact', fields);
  assert.equal(en.status, 403);
  assert.match(await en.text(), /Action not allowed/);
});

test('el formulario valida los campos con mensajes en cada idioma', async () => {
  const { cookie, token } = await session();
  const malo = { _csrf: token, nombre: 'A', correo: 'no-es-correo', tipo: 'x', mensaje: 'corto' };

  const es = await post('/contacto', malo, cookie);
  assert.equal(es.status, 422);
  const esBody = await es.text();
  assert.match(esBody, /Revisa el formulario/);
  assert.match(esBody, /Escribe tu nombre \(entre 2 y 80 caracteres\)\./);
  assert.match(esBody, /debes aceptar la política de privacidad/);

  const en = await post('/en/contact', malo, cookie);
  assert.equal(en.status, 422);
  const enBody = await en.text();
  assert.match(enBody, /<html lang="en"/);
  assert.match(enBody, /Please check the form/);
  assert.match(enBody, /Enter your name \(between 2 and 80 characters\)\./);
  assert.match(enBody, /Choose a reason from the list\./);
  assert.match(enBody, /action="\/en\/contact"/);

  const nl = await post('/nl/contact', malo, cookie);
  assert.equal(nl.status, 422);
  const nlBody = await nl.text();
  assert.match(nlBody, /Kijk het formulier even na/);
  assert.match(nlBody, /Vul uw naam in \(tussen 2 en 80 tekens\)\./);
  assert.match(nlBody, /Het bericht moet tussen 10 en 2000 tekens lang zijn\./);
});

test('un mensaje correcto se guarda con su idioma y sin dirección IP', async () => {
  const { cookie, token } = await session();
  const good = await post('/contacto', { _csrf: token, nombre: 'Ana <b>Pérez</b>', correo: 'ana@example.org', tipo: 'aporte', mensaje: 'La escuela sigue abierta según su sitio.', acepto: 'on' }, cookie);
  assert.equal(good.status, 303);
  assert.equal(good.headers.get('location'), '/contacto?enviado=1');
  const nl = await post('/nl/contact', { _csrf: token, nombre: 'Jan Peeters', tipo: 'correccion', mensaje: 'De school is nog altijd open.', acepto: 'on' }, cookie);
  assert.equal(nl.headers.get('location'), '/nl/contact?enviado=1');
  assert.match(await text('/nl/contact?enviado=1'), /Bericht ontvangen/);

  const saved = await readAll();
  assert.equal(saved.length, 2);
  assert.equal(saved[0].correo, 'ana@example.org');
  assert.equal(saved[0].idioma, 'es');
  assert.equal(saved[1].idioma, 'nl');
  assert.equal(saved[0].ip, undefined);
});

test('la página de contacto dice a quién llega el formulario', async () => {
  assert.match(await text('/contacto'), /llega al equipo que prepara este sitio junto con la fundación/);
  assert.match(await text('/en/contact'), /reaches the team preparing this site together with the foundation/);
  assert.match(await text('/nl/contact'), /het team dat deze website samen met de stichting voorbereidt/);
  assert.match(await text('/en/contact'), /Messages are stored for review/);
});

test('el campo trampa descarta robots sin guardar nada', async () => {
  const { cookie, token } = await session();
  const antes = (await readAll()).length;
  const res = await post('/contacto', { _csrf: token, nombre: 'Robot', tipo: 'otro', mensaje: 'Publicidad no deseada.', acepto: 'on', empresa: 'spam' }, cookie);
  assert.equal(res.status, 303);
  assert.equal((await readAll()).length, antes);
});

/* ---------- Cookies: consentimiento v2, tema ---------- */

test('el consentimiento usa el formato v2 y el aviso desaparece', async () => {
  const { cookie, token } = await session();
  const con = await text('/', { Cookie: cookie });
  assert.match(con, /id="aviso-cookies"/);
  assert.match(con, /<body data-multimedia="no">/);
  assert.match(await text('/nl', { Cookie: cookie }), /Alleen noodzakelijke/);

  const no = await post('/cookies/consentimiento', { _csrf: token, accion: 'rechazar', volver: 'https://malo.example' }, cookie);
  assert.equal(no.status, 303);
  assert.equal(no.headers.get('location'), '/');
  const rechazo = setCookie(no, 'es_consent');
  assert.match(rechazo, /es_consent=v2%3Am0/);
  assert.match(rechazo, /HttpOnly/);
  assert.match(rechazo, /Max-Age=15552000/);
  const sin = await text('/', { Cookie: `${cookie}; ${rechazo.split(';')[0]}` });
  assert.doesNotMatch(sin, /id="aviso-cookies"/);
  assert.match(sin, /<body data-multimedia="no">/);

  const si = await post('/cookies/consentimiento', { _csrf: token, accion: 'aceptar', volver: '/en/videos' }, cookie);
  assert.equal(si.headers.get('location'), '/en/videos');
  assert.match(setCookie(si, 'es_consent'), /es_consent=v2%3Am1/);
  assert.match(await text('/', { Cookie: `${cookie}; es_consent=v2%3Am1` }), /<body data-multimedia="si">/);

  // El panel de la página de cookies: casilla marcada o no.
  const panelSi = await post('/cookies/consentimiento', { _csrf: token, accion: 'guardar', multimedia: 'on', volver: '/nl/cookies?guardado=1' }, cookie);
  assert.match(setCookie(panelSi, 'es_consent'), /v2%3Am1/);
  assert.equal(panelSi.headers.get('location'), '/nl/cookies?guardado=1');
  const panelNo = await post('/cookies/consentimiento', { _csrf: token, accion: 'guardar' }, cookie);
  assert.match(setCookie(panelNo, 'es_consent'), /v2%3Am0/);
  assert.match(await text('/nl/cookies?guardado=1'), /Voorkeuren opgeslagen/);
  assert.match(await text('/cookies', { Cookie: 'es_consent=v2%3Am1' }), /id="multimedia" name="multimedia" type="checkbox" checked/);

  // Respuesta JSON para la página (botón «Cargar el video»).
  const json = await fetch(servers.revision.base + '/cookies/consentimiento', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Cookie: cookie, 'X-CSRF-Token': token },
    body: JSON.stringify({ accion: 'multimedia' }),
  });
  assert.deepEqual(await json.json(), { ok: true, multimedia: true });
  assert.match(setCookie(json, 'es_consent'), /v2%3Am1/);
});

test('una cookie de consentimiento con el formato anterior (v1) se ignora', async () => {
  const body = await text('/', { Cookie: 'es_consent=v1%3Ap1' });
  assert.match(body, /id="aviso-cookies"/);
  assert.match(body, /<body data-multimedia="no">/);
});

test('el tema admite sistema, claro y oscuro sin pedir permiso', async () => {
  const { cookie, token } = await session();
  const inicial = await text('/', { Cookie: cookie });
  assert.match(inicial, /<html lang="es">/);
  assert.match(inicial, /name="tema" value="sistema" aria-pressed="true"/);
  assert.match(inicial, /name="tema" value="oscuro" aria-pressed="false"/);

  for (const tema of ['oscuro', 'claro']) {
    const res = await post('/preferencias/tema', { _csrf: token, tema, volver: '/historia' }, cookie);
    assert.equal(res.status, 303);
    assert.equal(res.headers.get('location'), '/historia');
    const guardada = setCookie(res, 'es_tema');
    assert.match(guardada, new RegExp(`^es_tema=${tema};`));
    assert.match(guardada, /Max-Age=15552000/);
    assert.match(guardada, /HttpOnly/);
    const body = await text('/', { Cookie: `${cookie}; es_tema=${tema}` });
    assert.ok(body.includes(`<html lang="es" data-theme="${tema}">`));
    assert.ok(body.includes(`name="tema" value="${tema}" aria-pressed="true"`));
    assert.match(body, /name="tema" value="sistema" aria-pressed="false"/);
  }
  assert.match(await text('/nl/videos', { Cookie: 'es_tema=oscuro' }), /<html lang="nl" data-theme="oscuro">/);

  // «sistema» borra la cookie: vuelve a decidir el navegador.
  const sistema = await post('/preferencias/tema', { _csrf: token, tema: 'sistema', volver: '/en/videos' }, `${cookie}; es_tema=oscuro`);
  assert.equal(sistema.headers.get('location'), '/en/videos');
  assert.match(setCookie(sistema, 'es_tema'), /^es_tema=;.*Expires=Thu, 01 Jan 1970/);

  assert.equal((await post('/preferencias/tema', { _csrf: token, tema: 'rosa' }, cookie)).status, 400);
  assert.equal((await post('/preferencias/tema', { tema: 'oscuro' }, cookie)).status, 403);
  assert.match(await text('/', { Cookie: 'es_tema=rosa' }), /<html lang="es">/);

  const json = await fetch(servers.revision.base + '/preferencias/tema', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', Cookie: cookie, 'X-CSRF-Token': token },
    body: JSON.stringify({ tema: 'oscuro' }),
  });
  assert.deepEqual(await json.json(), { ok: true, tema: 'oscuro' });
});

test('la página de cookies describe el modelo completo en los tres idiomas', async () => {
  const es = await text('/cookies');
  for (const nombre of ['es_csrf', 'es_consent', 'es_tema', 'es_idioma']) assert.ok(es.includes(`<code>${nombre}</code>`), nombre);
  assert.match(es, /Contenido multimedia externo/);
  assert.match(es, /Funcional/);
  assert.doesNotMatch(es, /id="preferencias"/);
  assert.match(await text('/en/cookies'), /External media/);
  assert.match(await text('/nl/cookies'), /Externe media/);
  assert.match(await text('/en/privacy'), /YouTube or Vimeo/);
  assert.match(await text('/nl/privacy'), /Algemene Verordening Gegevensbescherming/);
});

/* ---------- Videos ---------- */

test('la página de videos muestra el video propio con subtítulos y el aviso de próximamente', async () => {
  const real = videoCatalog.load();
  const propio = real.find((v) => v.tipo === 'archivo');
  assert.ok(propio, 'el catálogo real debe tener al menos un video propio');
  for (const lang of LANGS) {
    const body = await text(pathFor(lang, 'videos'));
    assert.match(body, /<video controls preload="none" playsinline poster="\/media\/[\w.-]+"/);
    assert.ok(body.includes(`<source src="${propio.archivo}" type="video/mp4">`));
    for (const [sub, url] of Object.entries(propio.subtitulos || {})) {
      const esperado = `<track kind="subtitles" src="${url}" srclang="${sub}" label="${i18n.locale(lang).idiomas[sub]}"${sub === lang ? ' default' : ''}>`;
      assert.ok(body.includes(esperado), `${lang}: pista ${sub}`);
    }
    assert.equal((body.match(/<track [^>]* default>/g) || []).length, propio.subtitulos && propio.subtitulos[lang] ? 1 : 0);
    assert.ok(body.includes(esc(propio.titulo[lang])));
    assert.doesNotMatch(body, /<iframe/);
    if (real.length < 3) assert.ok(body.includes(esc(i18n.locale(lang).videos.proximamenteTitulo)), `${lang}: próximamente`);
  }
  assert.match(await text('/videos'), /Audio en español · Subtítulos: ES, EN, NL/);
  assert.match(await text('/en/videos'), /Audio in Spanish · Subtitles: ES, EN, NL/);
  assert.match(await text('/videos'), /noviembre de 2026/);
  // Navegación principal y portada.
  assert.match(await text('/'), /<li><a href="\/videos">Videos<\/a><\/li>/);
  assert.match(await text('/nl'), /<li><a href="\/nl\/videos">Video&#39;s<\/a><\/li>/);
  const portada = await text('/en');
  assert.match(portada, /See the foundation at work/);
  assert.match(portada, /<video controls preload="none" playsinline/);
});

test('los archivos del video real existen en public/videos', () => {
  for (const v of videoCatalog.load()) {
    const files = [v.poster, v.archivo, ...Object.values(v.subtitulos || {})].filter(Boolean);
    for (const f of files) assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', f)), `falta public${f}`);
  }
});

test('los videos de YouTube y Vimeo usan una fachada sin marcos ni peticiones a terceros', async () => {
  for (const consent of ['', 'es_consent=v2%3Am1']) {
    const body = await text('/en/videos', consent ? { Cookie: consent } : {}, 'publico');
    assert.doesNotMatch(body, /<iframe/);
    // Nada se carga desde fuera: las únicas direcciones externas son enlaces.
    assert.doesNotMatch(body, /(?:src|poster|srcset)="https?:/);
    assert.match(body, /data-video data-marco="https:\/\/www\.youtube-nocookie\.com\/embed\/abcDEF_-123\?autoplay=1&amp;rel=0" data-titulo="Video: Video en YouTube"/);
    assert.match(body, /data-video data-marco="https:\/\/player\.vimeo\.com\/video\/123456789\?dnt=1&amp;autoplay=1"/);
    assert.match(body, /<a class="video__fachada" href="https:\/\/www\.youtube\.com\/watch\?v=abcDEF_-123" rel="noopener noreferrer" data-reproducir>/);
    assert.match(body, /<a class="video__fachada" href="https:\/\/vimeo\.com\/123456789"/);
    assert.match(body, /<img src="\/media\/yt\.jpg" alt=""/);
    assert.match(body, /YouTube receives your IP address and may set cookies/);
    assert.match(body, /data-cargar>Load video<\/button>/);
    assert.match(body, /Watch on Vimeo/);
    assert.match(body, /<video controls/);
    assert.doesNotMatch(body, /Coming soon/);
  }
  assert.match(await text('/nl/videos', {}, 'publico'), /Video laden/);
  assert.match(await text('/videos', {}, 'publico'), /Cargar el video/);
  assert.match(await text('/en/search?q=vimeo', {}, 'publico'), /href="\/en\/videos#video-en-vimeo"/);
});

test('el catálogo de videos se valida al arrancar', () => {
  const base = VIDEOS[1];
  const invalid = (cambio, re) => assert.throws(() => videoCatalog.validate([{ ...base, ...cambio }]), re);
  assert.doesNotThrow(() => videoCatalog.validate(structuredClone(VIDEOS)));
  invalid({ id: 'Con Espacios' }, /"id"/);
  invalid({ tipo: 'tiktok' }, /"tipo"/);
  invalid({ youtubeId: 'corto' }, /youtubeId/);
  invalid({ youtubeId: 'abc"><script>' }, /youtubeId/);
  invalid({ tipo: 'vimeo', vimeoId: '12a' }, /vimeoId/);
  invalid({ tipo: 'archivo' }, /"archivo"/);
  invalid({ tipo: 'archivo', archivo: 'https://malo.example/v.mp4' }, /"archivo"/);
  invalid({ poster: '/img/logo.png' }, /"poster"/);
  invalid({ poster: '/media/../secreto.jpg' }, /"poster"/);
  invalid({ subtitulos: { fr: '/media/a.vtt' } }, /subtitulos/);
  invalid({ subtitulos: { en: 'https://malo.example/a.vtt' } }, /subtitulos/);
  invalid({ titulo: { es: 'Solo español' } }, /titulo\.en/);
  invalid({ duracion: 'un rato' }, /duracion/);
  invalid({ fecha: 'ayer' }, /fecha/);
  assert.throws(() => videoCatalog.validate([base, base]), /repetido/);
  assert.throws(() => createApp({ videos: [{ ...base, youtubeId: 'x' }] }), /videos\.json/);
});

/* ---------- Modo de revisión y buscadores ---------- */

test('en revisión el sitio se anuncia como versión preliminar y se cierra a los buscadores', async () => {
  const franjas = { es: 'Versión preliminar en revisión por Eslabón Social', en: 'Preliminary version under review by Eslabón Social', nl: 'Voorlopige versie, ter nalezing door Eslabón Social' };
  for (const lang of LANGS) {
    for (const key of ['inicio', 'videos', 'contacto']) {
      const res = await get(pathFor(lang, key));
      assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
      const body = await res.text();
      assert.match(body, /<meta name="robots" content="noindex, nofollow">/);
      assert.ok(body.includes(`<p class="franja">`) && body.includes(franjas[lang]), `${lang}/${key}: franja`);
    }
  }
  assert.match(await text('/no-existe'), /<meta name="robots" content="noindex, nofollow">/);
  const robots = await get('/robots.txt');
  assert.equal(await robots.text(), 'User-agent: *\nDisallow: /\n');
  assert.equal(robots.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal((await get('/css/styles.css')).headers.get('x-robots-tag'), 'noindex, nofollow');
});

test('en modo público se permite indexar y la franja desaparece', async () => {
  for (const lang of LANGS) {
    const res = await get(pathFor(lang, 'historia'), {}, 'publico');
    assert.equal(res.headers.get('x-robots-tag'), null);
    const body = await res.text();
    assert.doesNotMatch(body, /name="robots"/);
    assert.doesNotMatch(body, /class="franja"/);
    assert.match(body, /class="idiomas"/);
  }
  // El buscador y los errores siguen sin indexarse.
  assert.match(await text('/en/search', {}, 'publico'), /<meta name="robots" content="noindex">/);
  assert.match(await text('/nada', {}, 'publico'), /<meta name="robots" content="noindex">/);
  const robots = await text('/robots.txt', {}, 'publico');
  assert.match(robots, /Sitemap: http:\/\/localhost:3000\/sitemap\.xml/);
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Disallow: \/nl\/zoeken/);
  assert.doesNotMatch(robots, /Disallow: \/\n/);
});

test('el mapa del sitio lista cada página en cada idioma con sus alternativas', async () => {
  const res = await get('/sitemap.xml');
  assert.match(res.headers.get('content-type'), /xml/);
  const xml = await res.text();
  assert.match(xml, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
  const keys = PAGE_KEYS.filter((k) => k !== 'buscar');
  assert.equal((xml.match(/<url>/g) || []).length, keys.length * LANGS.length);
  for (const key of keys) {
    for (const lang of LANGS) {
      assert.ok(xml.includes(`<loc>http://localhost:3000${pathFor(lang, key)}</loc>`), `${lang}/${key}`);
    }
  }
  assert.equal((xml.match(/hreflang="x-default"/g) || []).length, keys.length * LANGS.length);
  assert.ok(xml.includes('<xhtml:link rel="alternate" hreflang="nl" href="http://localhost:3000/nl/geschiedenis"/>'));
  assert.doesNotMatch(xml, /zoeken|\/search|\/buscar/);
});

/* ---------- Límite de envíos (al final: agota el cupo del formulario) ---------- */

test('el formulario limita los envíos repetidos', async () => {
  const { cookie, token } = await session();
  let last = 0;
  for (let i = 0; i < 13; i += 1) {
    last = (await post('/contacto', { _csrf: token, nombre: 'Robot', tipo: 'otro', mensaje: 'x', empresa: 'spam' }, cookie)).status;
  }
  assert.equal(last, 429);
  const en = await post('/en/contact', { _csrf: token, nombre: 'Robot', tipo: 'otro', mensaje: 'x', empresa: 'spam' }, cookie);
  assert.match(await en.text(), /Too many requests/);
});
