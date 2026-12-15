'use strict';
// Muestra los mensajes recibidos por el formulario de contacto: npm run mensajes
const { readAll } = require('../src/store');
const tipos = require('../locales/es.json').contacto.tipos;

readAll().then((mensajes) => {
  if (!mensajes.length) return console.log('No hay mensajes.');
  for (const m of mensajes) {
    console.log(`\n[${m.fecha}] (${m.idioma || 'es'}) ${m.nombre}${m.correo ? ` <${m.correo}>` : ''} · ${tipos[m.tipo] || m.tipo}\n${m.mensaje}`);
  }
  console.log(`\nTotal: ${mensajes.length}`);
});
