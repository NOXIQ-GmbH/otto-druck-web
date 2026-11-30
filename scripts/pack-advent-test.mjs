// Build the edition that opens directly at the test URL.
// The embedded edition key is public by design. Never use a private password
// or a key from a password-protected edition for this format.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes, createCipheriv} from 'node:crypto';

const directory = fileURLToPath(new URL('../public/weihnachten26-test/edition/', import.meta.url));
const [manifestPath] = process.argv.slice(2);
if (!manifestPath) throw Error('Expected the source manifest path');
const {catalog, assets} = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const descriptorPath = path.join(directory, 'edition.json');
const previous = fs.existsSync(descriptorPath) ? JSON.parse(fs.readFileSync(descriptorPath, 'utf8')) : null;
const reuse = previous?.format === 2;
const key = reuse ? Buffer.from(previous.editionKey, 'base64') : randomBytes(32);
const names = new Set(JSON.stringify(catalog).match(/[a-z0-9-]+\.bin/g) || []);
for (const name of names) {
  if (!assets[name] && !(reuse && fs.existsSync(path.join(directory, name)))) throw Error('Missing source for ' + name);
}
function encode(name, bytes) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(name));
  return Buffer.concat([iv, cipher.update(bytes), cipher.final(), cipher.getAuthTag()]);
}
const files = new Map();
for (const [name, source] of Object.entries(assets)) {
  if (!names.has(name) || !/^[a-z0-9-]+\.bin$/.test(name)) throw Error('Unexpected asset ' + name);
  files.set(name, encode(name, fs.readFileSync(source)));
}
files.set('calendar.bin', encode('calendar.bin', Buffer.from(JSON.stringify(catalog))));
for (const [name, bytes] of files) fs.writeFileSync(path.join(directory, name), bytes);
fs.writeFileSync(descriptorPath, JSON.stringify({format: 2, catalog: 'calendar.bin', editionKey: key.toString('base64')}) + '\n');
console.log('Packed the direct-access test calendar.');
