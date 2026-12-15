'use strict';
// Mensajes recibidos por el formulario de contacto.
//   npm run mensajes                      lista los mensajes
//   npm run mensajes -- --json            los imprime como JSON (para exportar)
//   npm run mensajes -- --borrar <id>     elimina un mensaje (por ejemplo, si la persona lo pide)
//
// Sin más variables lee el archivo local (DATA_DIR/mensajes.jsonl). Para leer los mensajes del
// sitio desplegado en Netlify (almacén «mensajes» de Netlify Blobs), define NETLIFY_SITE_ID y
// NETLIFY_API_TOKEN (un token personal de Netlify):
//   NETLIFY_SITE_ID=… NETLIFY_API_TOKEN=… npm run mensajes
// Con las credenciales de Netlify se lee el almacén del sitio desplegado, no el archivo local.
if (process.env.NETLIFY_SITE_ID && process.env.NETLIFY_API_TOKEN && !process.env.MENSAJES_ALMACEN) process.env.MENSAJES_ALMACEN = 'blobs';
const store = require('../src/store');
const tipos = require('../locales/es.json').contacto.tipos;

async function main(args) {
  const borrar = args.indexOf('--borrar');
  if (borrar >= 0) {
    const id = args[borrar + 1];
    if (!id) throw new Error('Falta el identificador: npm run mensajes -- --borrar <id>');
    console.log((await store.remove(id)) ? `Mensaje ${id} eliminado.` : `No hay ningún mensaje con el identificador ${id}.`);
    return;
  }
  const mensajes = await store.readAll();
  if (args.includes('--json')) return console.log(JSON.stringify(mensajes, null, 2));
  console.log(`Almacén: ${store.backend().name}`);
  if (!mensajes.length) return console.log('No hay mensajes.');
  for (const m of mensajes) {
    console.log(`\n[${m.fecha}] (${m.idioma || 'es'}) ${m.nombre}${m.correo ? ` <${m.correo}>` : ''} · ${tipos[m.tipo] || m.tipo}\nid: ${m.id}\n${m.mensaje}`);
  }
  console.log(`\nTotal: ${mensajes.length}`);
}

main(process.argv.slice(2)).catch((err) => {
  // Solo el motivo: nunca el contenido de los mensajes ni las credenciales.
  console.error(`No se pudieron leer los mensajes: ${err.message}`);
  process.exitCode = 1;
});
