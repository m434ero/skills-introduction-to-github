'use strict';
// Regenera src/assets.json (versiones de los archivos de public/). Se ejecuta antes de las pruebas
// y, por tanto, en cada construcción de Netlify: node scripts/build-assets.js
const fs = require('node:fs');
const path = require('node:path');

const target = path.join(__dirname, '..', 'src', 'assets.json');
if (!fs.existsSync(target)) fs.writeFileSync(target, '{}\n');
const { scan } = require('../src/assets');

const next = `${JSON.stringify(scan(), null, 2)}\n`;
if (fs.readFileSync(target, 'utf8') !== next) {
  fs.writeFileSync(target, next);
  console.log('src/assets.json actualizado.');
}
