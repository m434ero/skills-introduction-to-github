# Eslabón Social Ecuador · sitio informativo

Sitio web sobre la **Fundación Eslabón Social Ecuador (FUNESEC)** en español, inglés y neerlandés. Es una **versión preliminar en revisión por la fundación**, hecha con fuentes públicas: cada dato lleva una etiqueta de certeza (*confirmado*, *fuente única* o *por confirmar*).

## Cómo ejecutarlo

Requiere Node.js 20 o superior.

```bash
npm install
npm start          # http://localhost:3000
npm test           # 29 pruebas automáticas
npm run mensajes   # ver los mensajes del formulario de contacto
```

Para producción, copia `.env.example` como `.env`, rellena `SESSION_SECRET` y `SITE_URL`, y arranca con:

```bash
node --env-file=.env server.js
```

El sitio debe servirse por HTTPS en producción: las cookies llevan `Secure` y el prefijo `__Host-`.

## Modo de revisión y modo público (`SITE_MODE`)

| Valor | Qué hace |
| --- | --- |
| `revision` (por defecto) | Muestra arriba la franja «Versión preliminar en revisión por Eslabón Social» (traducida). Cierra el sitio a los buscadores: `<meta name="robots" content="noindex, nofollow">` en todas las páginas, cabecera `X-Robots-Tag: noindex, nofollow` y `robots.txt` con `Disallow: /`. |
| `publico` | Sin franja y con indexación normal: `robots.txt` enlaza el `sitemap.xml` y solo excluye la API, el buscador y `/idioma/`. |

Para publicar el sitio basta definir `SITE_MODE=publico` (en `.env` o en las variables de entorno de Netlify) y volver a desplegar.

## Idiomas y páginas

El español es el idioma por defecto y vive en la raíz. El inglés está bajo `/en/` y el neerlandés bajo `/nl/`, con direcciones traducidas. La tabla completa está en `src/i18n.js` (`SLUGS`): una sola tabla relaciona cada página con su dirección en cada idioma.

| Página | Español | English | Nederlands |
| --- | --- | --- | --- |
| Inicio | `/` | `/en` | `/nl` |
| Historia | `/historia` | `/en/history` | `/nl/geschiedenis` |
| Personas | `/personas` | `/en/people` | `/nl/mensen` |
| Proyectos | `/proyectos` | `/en/projects` | `/nl/projecten` |
| Financiamiento | `/financiamiento` | `/en/funding` | `/nl/financiering` |
| Presencia | `/presencia` | `/en/locations` | `/nl/locaties` |
| Verificación | `/verificacion` | `/en/verification` | `/nl/verificatie` |
| Videos | `/videos` | `/en/videos` | `/nl/videos` |
| Preguntas frecuentes | `/preguntas` | `/en/faq` | `/nl/vragen` |
| Fuentes | `/fuentes` | `/en/sources` | `/nl/bronnen` |
| Contacto | `/contacto` | `/en/contact` | `/nl/contact` |
| Buscar | `/buscar` | `/en/search` | `/nl/zoeken` |
| Cookies | `/cookies` | `/en/cookies` | `/nl/cookies` |
| Privacidad | `/privacidad` | `/en/privacy` | `/nl/privacy` |

Cómo se elige el idioma:

- El selector **ES · EN · NL** del encabezado enlaza a `/idioma/<es|en|nl>?volver=<ruta>`, que guarda la cookie funcional `es_idioma` y redirige a la misma página en ese idioma.
- Quien ya eligió inglés o neerlandés y entra a `/` es redirigido a `/en` o `/nl`.
- **Nunca** se redirige por la cabecera `Accept-Language`. Si el navegador prefiere inglés o neerlandés y no hay cookie, las páginas en español muestran un aviso discreto que ofrece el otro idioma y que se puede descartar.
- Cada página declara `<html lang>`, `og:locale` (`es_EC`, `en_GB`, `nl_BE`), su dirección canónica y los enlaces `hreflang` (`es`, `en`, `nl`, `x-default`). El `sitemap.xml` lista cada página en cada idioma con sus alternativas.

Otras rutas:

- Acciones (con protección CSRF): `POST /cookies/consentimiento`, `POST /preferencias/tema`, y `POST` al formulario de contacto de cada idioma.
- API de solo lectura: `/api/contenido?lang=es|en|nl`, `/api/buscar?q=…&lang=es|en|nl`, `/api/videos`, `/api/salud`.
- `/sitemap.xml` y `/robots.txt`.

## Estructura

```
content/es.json      Texto del sitio en español. Los tres idiomas se validan al arrancar.
content/en.json      Traducción al inglés: misma estructura que es.json.
content/nl.json      Traducción al neerlandés: misma estructura que es.json.
content/videos.json  Catálogo de videos (ver «Videos»).
locales/*.json       Textos de la interfaz por idioma: menús, botones, formularios, errores, cookies, privacidad.
src/app.js           Rutas, cabeceras de seguridad y manejo de errores
src/i18n.js          Idiomas, tabla de rutas, textos de interfaz y fechas
src/security.js      CSRF, consentimiento de cookies, tema e idioma
src/views.js         Plantillas HTML con escape automático (src/html.js)
src/videos.js        Carga y validación del catálogo de videos
src/search.js        Índice y búsqueda, uno por idioma
src/store.js         Validación y guardado de mensajes (data/mensajes.jsonl)
public/              CSS, JavaScript, imágenes y videos propios
test/                Pruebas con el ejecutor integrado de Node
```

Para cambiar el contenido basta editar los archivos de `content/`; no hace falta tocar el código. Reglas que se comprueban al arrancar (si fallan, el sitio no arranca y el mensaje dice qué falta):

- `content/en.json` y `content/nl.json` deben tener **las mismas claves y el mismo número de elementos** que `content/es.json`. Los campos que no se traducen (`sigla`, `actualizado`, `certeza`, `id` de las áreas y `url` de las fuentes) deben ser idénticos.
- `locales/es.json`, `locales/en.json` y `locales/nl.json` deben tener exactamente las mismas claves. En los textos, `{nombre}` es un dato que se sustituye y `[texto](pagina)` o `[texto](pagina#ancla)` es un enlace a una página del sitio (por su clave: `contacto`, `cookies`, `privacidad`…).
- Todos los JSON se cargan con `require('../content/…')` de ruta fija para que el empaquetador de funciones de Netlify los incluya. No usar `fs` para leerlos.

## Videos

La página **Videos** y la sección de video de la portada salen de `content/videos.json`, una lista de objetos. La portada muestra el primer video con `"destacado": true` (o el primero de la lista). Si hay menos de tres videos, la página añade una tarjeta «Próximamente: más videos grabados por la fundación».

```json
{
  "id": "presentacion",
  "tipo": "archivo",
  "archivo": "/media/presentacion.mp4",
  "poster": "/media/presentacion.jpg",
  "duracion": "0:42",
  "fecha": "2026-11",
  "idiomaAudio": "es",
  "subtitulos": { "es": "/media/presentacion.es.vtt", "en": "/media/presentacion.en.vtt", "nl": "/media/presentacion.nl.vtt" },
  "destacado": true,
  "titulo": { "es": "…", "en": "…", "nl": "…" },
  "descripcion": { "es": "…", "en": "…", "nl": "…" }
}
```

| Campo | Regla |
| --- | --- |
| `id` | Único; minúsculas, números y guiones. Se usa como ancla (`/videos#video-<id>`). |
| `tipo` | `archivo`, `youtube` o `vimeo`. |
| `archivo` | Solo con `tipo: "archivo"`: un `.mp4` dentro de `/media/`. |
| `youtubeId` | Solo con `tipo: "youtube"`: los 11 caracteres del identificador (lo que va tras `watch?v=`). |
| `vimeoId` | Solo con `tipo: "vimeo"`: el número del video, **entre comillas**. |
| `poster` | Obligatorio siempre: imagen local dentro de `/media/` (idealmente 1280 × 720). |
| `duracion`, `fecha` | `m:ss` y `AAAA-MM` (o `AAAA-MM-DD`). |
| `idiomaAudio` | `es`, `en` o `nl`. |
| `subtitulos` | Opcional: archivos `.vtt` locales por idioma. |
| `titulo`, `descripcion` | Obligatorios en los tres idiomas. |

**Añadir un video propio:** copia el `.mp4` (H.264 + AAC, para que funcione en todos los navegadores), la imagen de portada y los subtítulos `.vtt` a `public/media/`, y añade un objeto con `"tipo": "archivo"`. Se muestra con el reproductor nativo (`<video controls preload="none" playsinline>`): no se descarga nada hasta pulsar reproducir, y la pista de subtítulos del idioma de la página queda activada por defecto.

**Añadir un video de YouTube o Vimeo:** guarda una imagen de portada en `public/media/` (no se usa la miniatura del proveedor, para no hacer peticiones a terceros) y añade:

```json
{ "id": "visita-escuela", "tipo": "youtube", "youtubeId": "XXXXXXXXXXX", "poster": "/media/visita-escuela.jpg",
  "duracion": "3:05", "fecha": "2026-12", "idiomaAudio": "es",
  "titulo": { "es": "…", "en": "…", "nl": "…" }, "descripcion": { "es": "…", "en": "…", "nl": "…" } }
```

Para Vimeo, usa `"tipo": "vimeo"` y `"vimeoId": "123456789"`. Estos videos se muestran con una **fachada**: solo la imagen local y un botón de reproducir. No se pide nada a YouTube ni a Vimeo hasta que la persona lo permite:

- Si ya aceptó el «contenido multimedia externo», al pulsar se carga el reproductor (`youtube-nocookie.com` o `player.vimeo.com` con `dnt=1`).
- Si no, aparece un aviso que explica que el proveedor puede crear cookies, con los botones «Cargar el video» (guarda el permiso y lo carga) y «Ver en YouTube/Vimeo».
- Sin JavaScript, la imagen es un enlace normal al video en el sitio del proveedor.

Después de editar el catálogo, ejecuta `npm test`: valida el archivo y comprueba que los archivos locales existen.

## Seguridad

- Política de seguridad de contenido estricta (`default-src 'none'`), sin estilos ni guiones en línea. Los únicos marcos permitidos (`frame-src`) son `https://www.youtube-nocookie.com` y `https://player.vimeo.com`; el audio y video (`media-src`) solo salen de este servidor.
- HSTS, `nosniff`, `frame-ancestors 'none'`, `Referrer-Policy` y `Permissions-Policy`.
- Protección CSRF con token firmado (HMAC), más comprobación de `Origin` y `Sec-Fetch-Site`.
- Cookies `HttpOnly`, `SameSite=Lax` y, en producción, `Secure` con prefijo `__Host-`.
- Límite de peticiones global y uno más estricto para el formulario.
- Validación en el servidor, campo trampa contra robots y cuerpo máximo de 10 kB.
- Todo el HTML se genera con escape automático.
- Los mensajes se guardan sin dirección IP, con el idioma de la página desde la que se enviaron.
- Las redirecciones tras cambiar idioma, tema o cookies solo aceptan rutas internas.

## Cookies

| Cookie | Tipo | Uso | Duración |
| --- | --- | --- | --- |
| `es_csrf` | Necesaria | Protege los formularios | Sesión |
| `es_consent` | Necesaria | Recuerda la elección sobre cookies (formato `v2:m0` / `v2:m1`) | 180 días |
| `es_tema` | Funcional | Tema claro u oscuro. Solo se crea al elegir uno; «Sistema» la borra | 180 días |
| `es_idioma` | Funcional | Idioma elegido. Solo se crea al cambiar de idioma en el encabezado | 180 días |
| Cookies de YouTube o Vimeo | Opcional, con permiso | Las crean esos servicios al cargar su reproductor | Según el servicio |

- Las **funcionales** solo se crean cuando la persona elige algo de forma explícita (personalización de la interfaz, exenta de consentimiento previo según las directrices europeas); igualmente se declaran en la página de cookies.
- La única categoría **opcional** es el «Contenido multimedia externo». El aviso ofrece «Solo necesarias» y «Aceptar todas», y la página de cookies tiene el interruptor y la tabla completa.
- Las cookies de consentimiento con el formato anterior (`v1`) se ignoran: se vuelve a preguntar.
- Todas las cookies propias son `HttpOnly`, `SameSite=Lax` y, en producción, `Secure` con prefijo `__Host-`. El JavaScript de la página no lee cookies: recibe el estado del permiso en un atributo generado por el servidor (`<body data-multimedia="si|no">`).

No hay analítica ni publicidad.

## Tema

El control del encabezado ofrece **Sistema** (por defecto, sigue al sistema operativo), **Claro** y **Oscuro**. Sin JavaScript es un formulario de tres botones que envía `POST /preferencias/tema`; con JavaScript cambia al instante y guarda la elección en segundo plano. El servidor escribe `data-theme` en `<html>` a partir de la cookie, así que no hay parpadeo al cargar.

## Compatibilidad

El sitio funciona completo sin JavaScript. Usa HTML y CSS estándar (flexbox y grid), tipografías del sistema, y respeta las preferencias de movimiento reducido, alto contraste y colores forzados. Tiene estilos de impresión y no se desborda en pantallas de 320 px.

## Desplegar en Netlify

El repositorio incluye `netlify.toml` (en la raíz) y un adaptador en `netlify/functions/server.js` que ejecuta la misma aplicación como función.

1. En Netlify: **Add new site → Import an existing project → GitHub** y elige este repositorio.
2. En **Branch to deploy** elige la rama que quieras probar. El resto de la configuración se lee de `netlify.toml`.
3. En **Environment variables** añade `SESSION_SECRET` con un valor aleatorio de 32 caracteres o más. Para abrir el sitio al público añade también `SITE_MODE=publico` (sin ella, el sitio queda en modo de revisión y cerrado a los buscadores).
4. Pulsa **Deploy**. Netlify da una dirección `https://…netlify.app` para probar.

Límites en Netlify: los mensajes del formulario se escriben en `/tmp` y **no se conservan**, y el límite de peticiones se cuenta por instancia. Para uso real conviene guardar los mensajes en un almacén persistente o usar un servidor Node normal.
