'use strict';

// Adaptador para Netlify: ejecuta la misma aplicación Express como función.
// Las variables de netlify.toml solo existen durante la construcción, así que
// los valores por defecto de ejecución se fijan aquí.
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.TRUST_PROXY = process.env.TRUST_PROXY || '1';
process.env.SERVERLESS = '1';
// Respaldo si Netlify Blobs no estuviera disponible: en Netlify solo se puede escribir en /tmp,
// y su contenido no se conserva. Los mensajes se guardan normalmente en Netlify Blobs (src/store.js).
process.env.DATA_DIR = process.env.DATA_DIR || '/tmp/eslabon';

const serverless = require('serverless-http');
const { connectNetlify } = require('../../src/store');

const BOOT_ERROR = [
  'El sitio no pudo arrancar. Revisa que la variable SESSION_SECRET (32 caracteres o más) esté definida en Netlify: Site configuration > Environment variables.',
  'The site could not start. Check that the SESSION_SECRET variable (32 characters or more) is set in Netlify: Site configuration > Environment variables.',
  'De website kon niet starten. Controleer of de variabele SESSION_SECRET (32 tekens of meer) is ingesteld in Netlify: Site configuration > Environment variables.',
].join('\n\n');

let handler;
let bootError;
try {
  handler = serverless(require('../../src/app').createApp());
} catch (err) {
  bootError = err;
  console.error(err);
}

exports.handler = async (event, context) => {
  if (bootError) {
    return {
      statusCode: 500,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
      body: BOOT_ERROR,
    };
  }
  // Las funciones en modo compatible con Lambda reciben las credenciales de Netlify Blobs en el
  // evento: se conectan en cada petición para que src/store.js guarde los mensajes de forma duradera.
  connectNetlify(event);
  return handler(event, context);
};
