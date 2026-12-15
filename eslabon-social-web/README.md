# Eslabón Social Ecuador · sitio informativo

Sitio web sobre la **Fundación Eslabón Social Ecuador (FUNESEC)** en español, inglés y neerlandés. Es una **versión preliminar en revisión por la fundación**, hecha con fuentes públicas: cada dato lleva una etiqueta de certeza (*confirmado*, *fuente única* o *por confirmar*).

## Cómo ejecutarlo

Requiere Node.js 20 o superior.

```bash
npm install
npm start          # http://localhost:3000
npm test           # pruebas automáticas (antes actualiza src/assets.json)
npm run mensajes   # ver los mensajes del formulario de contacto
npm run assets     # regenerar src/assets.json tras cambiar algo en public/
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
| Galería | `/galeria` | `/en/gallery` | `/nl/fotogalerij` |
| Preguntas frecuentes | `/preguntas` | `/en/faq` | `/nl/vragen` |
| Fuentes | `/fuentes` | `/en/sources` | `/nl/bronnen` |
| Contacto | `/contacto` | `/en/contact` | `/nl/contact` |
| Buscar | `/buscar` | `/en/search` | `/nl/zoeken` |
| Cookies | `/cookies` | `/en/cookies` | `/nl/cookies` |
| Privacidad | `/privacidad` | `/en/privacy` | `/nl/privacy` |

Cómo se elige el idioma:

- El selector **ES · EN · NL** del encabezado enlaza a `/idioma/<es|en|nl>?volver=<ruta>`, que guarda la cookie funcional `es_idioma` y redirige a la misma página en ese idioma, conservando la consulta (`?q=…`, `?area=…`) y, con JavaScript, también el ancla (`#salud`).
- Quien ya eligió inglés o neerlandés y entra a `/` es redirigido a `/en` o `/nl`.
- **Nunca** se redirige por la cabecera `Accept-Language`. Si el navegador prefiere inglés o neerlandés y no hay cookie, las páginas en español muestran un aviso discreto que ofrece el otro idioma y que se puede descartar.
- Cada página declara `<html lang>`, `og:locale` (`es_EC`, `en_GB`, `nl_BE`), su dirección canónica y los enlaces `hreflang` (`es`, `en`, `nl`, `x-default`). El `sitemap.xml` lista cada página en cada idioma con sus alternativas.

Otras rutas:

- Acciones (con protección CSRF): `POST /cookies/consentimiento`, `POST /preferencias/tema`, y `POST` al formulario de contacto de cada idioma.
- API de solo lectura: `/api/contenido?lang=es|en|nl`, `/api/buscar?q=…&lang=es|en|nl`, `/api/videos`, `/api/galeria`.
- Comprobación de salud para monitores: `/salud` (y `/api/salud`) responde `{"ok":true,"version":"…"}` con `Cache-Control: no-store`.
- `/sitemap.xml`, `/robots.txt`, `/.well-known/security.txt` (contacto para avisos de seguridad; usa `CONTACT_EMAIL` si está definido y renueva sola su fecha de caducidad) y `/manifest.webmanifest`.

## Estructura

```
content/es.json      Texto del sitio en español. Los tres idiomas se validan al arrancar.
content/en.json      Traducción al inglés: misma estructura que es.json.
content/nl.json      Traducción al neerlandés: misma estructura que es.json.
content/videos.json  Catálogo de videos (ver «Videos»).
content/galeria.json Fotos de la galería (ver «Galería de fotos»).
locales/*.json       Textos de la interfaz por idioma: menús, botones, formularios, errores, cookies, privacidad.
src/app.js           Rutas, cabeceras de seguridad y manejo de errores
src/i18n.js          Idiomas, tabla de rutas, textos de interfaz y fechas
src/security.js      CSRF, consentimiento de cookies, tema e idioma
src/views.js         Plantillas HTML con escape automático (src/html.js)
src/videos.js        Carga y validación del catálogo de videos
src/galeria.js       Carga y validación de la galería de fotos
src/search.js        Índice y búsqueda, uno por idioma
src/store.js         Validación y guardado de mensajes (archivo local o Netlify Blobs)
src/assets.js        Versión de cada archivo de public/ para la caché (src/assets.json)
public/              CSS, JavaScript, imágenes, videos propios y manifiesto de la aplicación web
scripts/             mensajes.js (leer mensajes), build-assets.js, optimizar-fotos.py e imagenes-sitio.py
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

## Galería de fotos

La página **Galería** (`/galeria`, `/en/gallery`, `/nl/fotogalerij`) y la muestra de la portada salen de `content/galeria.json`. La portada enseña hasta cuatro fotos con `"destacada": true` (o las cuatro primeras).

```json
{
  "id": "riego",
  "archivo": "/img/galeria/riego",
  "anchos": [480, 960],
  "ancho": 960,
  "alto": 539,
  "area": "agricultura",
  "pagina": "proyectos#agricultura",
  "credito": "Foto: Eslabonsocial België",
  "fuente": "https://www.eslabonsocial.be/project/irrigatie",
  "permiso": "pendiente",
  "alt": { "es": "…", "en": "…", "nl": "…" },
  "pie": { "es": "…", "en": "…", "nl": "…" }
}
```

| Campo | Regla |
| --- | --- |
| `id` | Único; minúsculas, números y guiones. Es el ancla de la foto (`/galeria#foto-<id>`). |
| `archivo` | Base de los archivos en `public/img/galeria/`, sin ancho ni extensión. Por cada ancho deben existir `<archivo>-<ancho>.webp` y `<archivo>-<ancho>.jpg`. |
| `anchos` | Anchos disponibles en píxeles, de menor a mayor (normalmente `[480, 960]`; uno solo si el original es pequeño). |
| `ancho`, `alto` | Tamaño de la versión más grande. `ancho` debe ser el último de `anchos`. |
| `area` | `educacion`, `salud`, `agricultura`, `comunidad` o `casita`. Es el filtro; los nombres visibles están en `locales/*.json` (`galeria.areas`). |
| `pagina` | Página de este sitio que trata el mismo proyecto (`"proyectos#salud"`, `"financiamiento#casita-belga"`) o `null` si no hay ninguna. |
| `destacada` | Opcional: `true` para mostrarla en la portada. |
| `credito`, `fuente` | Crédito visible y dirección `https://` de la página de donde salió la foto. |
| `permiso` | `pendiente` (se muestra «Uso pendiente de confirmación») o `confirmado`. |
| `alt`, `pie` | Texto alternativo (qué se ve) y pie de foto, en los tres idiomas. Sin nombres, fechas ni lugares que la fuente no dé. |

**Estado de los permisos:** las doce fotos actuales las publicó la propia organización en eslabonsocial.be. Se muestran con crédito y enlace a su página de origen, con `"permiso": "pendiente"` y un aviso visible en la página, hasta que la fundación confirme formalmente su uso. Cuando lo haga, basta cambiar el campo a `"confirmado"` (y ajustar el aviso `galeria.aviso` en `locales/*.json`). Varias fotos muestran a niñas y niños reconocibles: conviene que la confirmación los cubra expresamente.

**Añadir fotos:** deja los originales (`.jpg` o `.png`, con el `id` como nombre) en una carpeta y ejecuta:

```bash
python3 scripts/optimizar-fotos.py carpeta-con-originales   # requiere Pillow
```

El guion escribe en `public/img/galeria/` las versiones WebP y JPEG de 480 y 960 px (nunca amplía un original más pequeño), sin metadatos EXIF, e imprime `anchos`, `ancho` y `alto` de cada foto para copiarlos al JSON. Después ejecuta `npm test`: valida el archivo, comprueba que los archivos existen, que no pesan demasiado, que no llevan EXIF y que el tamaño declarado es el real.

Cómo se muestra:

- Cada foto es un `<picture>` con WebP y JPEG de respaldo, `srcset`/`sizes`, `width` y `height` (sin saltos de diseño), `loading="lazy"` y `decoding="async"`.
- **Filtro por área:** son enlaces normales (`/galeria?area=salud`), así que funciona sin JavaScript; con JavaScript filtra sin recargar y actualiza la dirección.
- **Visor:** con JavaScript, la foto se abre en un `<dialog>` modal (Esc o «Cerrar» para salir, flechas ← → e Inicio/Fin para moverse, el foco queda dentro y al cerrar vuelve a la miniatura). Sin JavaScript, la miniatura enlaza a la foto grande.
- Las fotos entran en el buscador (por su pie, su texto alternativo y su área) y la página en el mapa del sitio.

Las imágenes para compartir en redes (`public/img/compartir-<idioma>.png`, una por idioma) y los iconos de la aplicación web (`icono-192.png`, `icono-512.png`) se regeneran con `python3 scripts/imagenes-sitio.py`.

## Mensajes del formulario

`src/store.js` elige solo dónde guardar los mensajes:

| Dónde corre el sitio | Almacén |
| --- | --- |
| Local, pruebas o servidor Node normal | Archivo `DATA_DIR/mensajes.jsonl` (por defecto `data/`), con tope de 5 MB. |
| Función de Netlify | **Netlify Blobs**, almacén `mensajes` del sitio: duradero entre despliegues. Cada mensaje es un objeto con clave `AAAA-MM-DD/HH-MM-SS-mmm_<id>`, así que dos envíos simultáneos no se pisan. Tope de 500 mensajes al día. |

En Netlify no hay que configurar nada: las credenciales de Blobs llegan con cada petición y `netlify/functions/server.js` las conecta (`connectNetlify`). Si Blobs no estuviera disponible, el sitio avisa en el registro y usa un archivo temporal en `/tmp` (que no se conserva). Con `MENSAJES_ALMACEN=archivo` o `MENSAJES_ALMACEN=blobs` se fuerza uno u otro.

Sobre la coherencia: el almacén pide coherencia fuerte (leer siempre lo último escrito) cuando Netlify da a la función la dirección sin caché, y coherencia eventual en caso contrario, porque en el modo de funciones compatible con Lambda `@netlify/blobs` rechaza las operaciones «fuertes» si falta esa dirección. Las escrituras son igual de duraderas en los dos casos; solo la lectura puede tardar unos segundos en ver un mensaje nuevo. `npm run mensajes` lee por la API de Netlify, siempre al día.

Leer los mensajes:

```bash
npm run mensajes                      # archivo local
npm run mensajes -- --json            # como JSON, para exportar
npm run mensajes -- --borrar <id>     # eliminar un mensaje (por ejemplo, si la persona lo pide)

# Los del sitio desplegado en Netlify (almacén «mensajes» de Netlify Blobs):
NETLIFY_SITE_ID=<id del sitio> NETLIFY_API_TOKEN=<token personal> npm run mensajes
```

El identificador del sitio está en Netlify, en **Site configuration → General → Site details → Site ID**; el token personal se crea en **User settings → Applications → Personal access tokens**. No guardes el token en el repositorio. Los mensajes nunca se escriben en el registro del servidor, y se guardan sin dirección IP.

## Caché de archivos

Las páginas piden cada archivo de `public/` con una versión que es un resumen de su contenido (`/css/styles.css?v=1a2b3c4d5e`), calculada en `src/assets.js`. Por eso esos archivos pueden guardarse en caché un año como `immutable` (lo declaran `netlify.toml` para `/css`, `/js`, `/img` y `/media`, y Express para cualquier petición con `?v=` en producción) y cada cambio estrena dirección. Las páginas HTML no se guardan en caché.

En un servidor Node normal las versiones se calculan al arrancar. En la función de Netlify la carpeta `public/` no viaja con el código, así que se usa `src/assets.json`, que `npm test` (el comando de construcción) regenera antes de las pruebas; una prueba falla si ese archivo queda desactualizado. Si cambias algo en `public/` y despliegas sin pasar por `npm test`, ejecuta `npm run assets`.

## Seguridad

- Política de seguridad de contenido estricta (`default-src 'none'`), sin estilos ni guiones en línea. Los únicos marcos permitidos (`frame-src`) son `https://www.youtube-nocookie.com` y `https://player.vimeo.com`; el audio y video (`media-src`) solo salen de este servidor.
- HSTS, `nosniff`, `frame-ancestors 'none'` y `X-Frame-Options: DENY`, `Referrer-Policy`, `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy: same-origin`, y una `Permissions-Policy` que desactiva cámara, micrófono, geolocalización, pagos, sensores y demás funciones que el sitio no usa.
- El único `<script>` en línea admitido es el bloque de datos estructurados JSON-LD de la portada (`type="application/ld+json"`), que el navegador no ejecuta; `script-src` sigue siendo `'self'` y una prueba comprueba que no aparezca ningún otro.
- Protección CSRF con token firmado (HMAC), más comprobación de `Origin` y `Sec-Fetch-Site`.
- Cookies `HttpOnly`, `SameSite=Lax` y, en producción, `Secure` con prefijo `__Host-`.
- Límite de peticiones global (`RATE_LIMIT`, 300 cada 15 minutos por IP) y uno más estricto para el formulario (`CONTACT_LIMIT`, 5 envíos aceptados por hora). Al superarlos se responde 429 con su página traducida.
- Los errores del servidor muestran una página 500 en el idioma de la dirección, sin detalles internos; si la propia plantilla fallara, hay una página fija de último recurso en los tres idiomas.
- `/.well-known/security.txt` indica cómo avisar de un fallo de seguridad.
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

El sitio funciona completo sin JavaScript. Usa HTML y CSS estándar (flexbox y grid), tipografías del sistema, y respeta las preferencias de movimiento reducido, alto contraste y colores forzados. Tiene estilos de impresión y no se desborda en pantallas de 320 px (el buscador sigue en el encabezado también ahí). Se ha revisado con axe-core en todas las páginas, idiomas, temas y tres anchos de pantalla, sin infracciones.

Incluye datos estructurados (JSON-LD `WebSite` + `NGO`) en la portada, una imagen para compartir por idioma, manifiesto de aplicación web e iconos.

## Desplegar en Netlify

El repositorio incluye `netlify.toml` (en la raíz) y un adaptador en `netlify/functions/server.js` que ejecuta la misma aplicación como función.

1. En Netlify: **Add new site → Import an existing project → GitHub** y elige este repositorio.
2. En **Branch to deploy** elige la rama que quieras probar. El resto de la configuración se lee de `netlify.toml`.
3. En **Environment variables** añade `SESSION_SECRET` con un valor aleatorio de 32 caracteres o más. Para abrir el sitio al público añade también `SITE_MODE=publico` (sin ella, el sitio queda en modo de revisión y cerrado a los buscadores). Opcionales: `SITE_URL` (si usas un dominio propio), `CONTACT_EMAIL`, `CONTACT_LIMIT` y `RATE_LIMIT`.
4. Pulsa **Deploy**. Netlify da una dirección `https://…netlify.app` para probar.

Los mensajes del formulario se guardan en Netlify Blobs sin configuración adicional (ver «Mensajes del formulario»).

Límite en Netlify: el límite de peticiones se cuenta por instancia de la función, así que es aproximado. Para un control estricto conviene un servidor Node normal o las reglas de límite de la propia plataforma.
