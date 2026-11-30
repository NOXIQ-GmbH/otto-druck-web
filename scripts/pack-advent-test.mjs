// Only private inputs belong outside the checkout. The shareable test build
// contains authenticated ciphertext, never plaintext photos, letters or a key.
// node scripts/pack-advent-test.mjs /private/input.json /private/pass.txt
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomBytes,pbkdf2Sync,createCipheriv} from 'node:crypto';
import {ITERATIONS} from '../public/weihnachten26-test/edition/vault.mjs';
const out=fileURLToPath(new URL('../public/weihnachten26-test/edition/',import.meta.url));
const [inputFile,passFile]=process.argv.slice(2);
if(!inputFile||!passFile)throw Error('Expected private manifest and password file');
const {catalog,assets}=JSON.parse(fs.readFileSync(inputFile,'utf8'));
const absolute=path.resolve(passFile);
if(absolute.startsWith(fileURLToPath(new URL('../',import.meta.url))))throw Error('Keep passphrase outside repository');
if(!fs.existsSync(absolute))fs.writeFileSync(absolute,randomBytes(16).toString('base64url'),{mode:0o600,flag:'wx'});
const pass=fs.readFileSync(absolute,'utf8').trim();
if(pass.length<18)throw Error('A high-entropy passphrase of at least 18 characters is required');
const descriptor=path.join(out,'edition.json');
const salt=fs.existsSync(descriptor)?Buffer.from(JSON.parse(fs.readFileSync(descriptor,'utf8')).salt,'base64'):randomBytes(16);
const key=pbkdf2Sync(pass,salt,ITERATIONS,32,'sha256');
function seal(name,buf){if(!/^[a-z0-9-]+\.bin$/.test(name))throw Error('Invalid asset name');
  const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',key,iv);
  c.setAAD(Buffer.from(name));fs.writeFileSync(path.join(out,name),Buffer.concat([iv,c.update(buf),c.final(),c.getAuthTag()]));}
for(const [name,file] of Object.entries(assets))seal(name,fs.readFileSync(file));
seal('calendar.bin',Buffer.from(JSON.stringify(catalog)));
fs.writeFileSync(descriptor,JSON.stringify({format:1,iterations:ITERATIONS,salt:salt.toString('base64'),catalog:'calendar.bin'})+'\n');
console.log('Sealed '+Object.keys(assets).length+' images and 24-day catalog.');
