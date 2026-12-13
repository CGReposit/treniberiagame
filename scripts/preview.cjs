// Regenerate the README illustration with the same drawing code as the live map.
const fs = require('node:fs');
const path = require('node:path');
const createAtlas = require('../map.js');
const atlas = createAtlas(require('../geography.js'));
const docs = path.join(__dirname, '..', 'docs');
fs.mkdirSync(docs, { recursive: true });
fs.writeFileSync(path.join(docs,'network.svg'), atlas.preview()+'\n');
