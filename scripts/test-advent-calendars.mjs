import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {derive,importKey,decipher,openedDoors,doorPositions,OPENED_KEY,ITERATIONS} from '../public/weihnachten26-test/edition/vault.mjs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const live = read('public/weihnachten26/index.html');
const test = read('public/weihnachten26-test/index.html');

class Element {
  constructor() {
    this.children = []; this.dataset = {}; this.style = { setProperty() {} };
    this.clientHeight = 844; this.listeners = {}; this.classes = new Set();
    this.classList = {
      add: s => this.classes.add(s), remove: s => this.classes.delete(s),
      toggle: (s, on) => on ? this.classes.add(s) : this.classes.delete(s),
    };
  }
  append(...items) { this.children.push(...items); }
  set innerHTML(value) { this.children = []; }
  get innerHTML() { return ''; }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  pause() {} load() {} removeAttribute() {} play() { return Promise.resolve(); }
}

function page(html, date, storage = new Map()) {
  const elements = Object.fromEntries(['.stage', '.overlay', '.story', 'audio', '.snow'].map(s => [s, new Element()]));
  const doors = Array.from({ length: 24 }, (_, i) => Object.assign(new Element(), { dataset: { day: String(i + 1) } }));
  const alerts = [];
  const document = {
    querySelector: s => elements[s], querySelectorAll: s => s === '.door' ? doors : [],
    createElement: () => new Element(), documentElement: new Element(), addEventListener() {},
  };
  const NativeDate = Date;
  const context = {
    document, ResizeObserver: class { observe() {} }, Intl,
    Date: class extends NativeDate { constructor(...args) { super(...(args.length ? args : [date])); } },
    localStorage: { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) },
    alert: message => alerts.push(message),
  };
  vm.runInNewContext(html.match(/<script[^>]*>([\s\S]*?)<\/script>/i)[1], context);
  return { elements, doors, alerts, storage };
}

let checks = 0;
for (let day = 1; day <= 24; day++) {
  const midnight = new Date(Date.UTC(2026, 11, day) - 3600000);
  const before = page(live, new Date(+midnight - 1).toISOString());
  before.doors[day - 1].onclick();
  assert.equal(before.alerts.length, 1, `Live ${day} blocked before midnight`);
  const at = page(live, midnight.toISOString());
  assert.equal(at.elements['.story'].children.length, 0, 'No automatic opening');
  at.doors[day - 1].onclick();
  assert.equal(at.alerts.length, 0);
  assert(at.elements['.story'].children.length > 0);
  const later = page(live, '2026-12-25T22:59:59Z', at.storage);
  assert(later.doors[day - 1].classes.has('opened'));
  later.doors[day - 1].onclick();
  assert.equal(later.alerts.length, 0);
  checks += 3;
}

assert.equal(OPENED_KEY,'emi-2026-test-opened');
assert.deepEqual([...openedDoors('[1,3,3,27,null]')],[1,3]);
assert.deepEqual([...openedDoors('oops')],[]);
assert(!test.includes('data:image')&&!test.includes('const data='));
const prefix='public/weihnachten26-test/';
const meta=JSON.parse(read(prefix+'edition/edition.json'));
const enc=f=>fs.readFileSync(new URL(prefix+'edition/'+f,root));
assert.equal(meta.iterations,ITERATIONS);
const wrong=await importKey(await derive('deliberately-not-the-passphrase',meta.salt));
await assert.rejects(decipher(wrong,meta.catalog,enc(meta.catalog)));
for(const mobile of [false,true]){
  const cells=doorPositions(mobile);assert.equal(cells.length,24);assert.equal(new Set(cells.map(p=>p.day)).size,24);
  for(let i=0;i<24;i++){const a=cells[i];assert(a.x>=0&&a.y>=0&&a.x+a.w<=100&&a.y+a.h<=100);
    for(const b of cells.slice(i+1))assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,'Doors overlap');checks++;}
}
const testJs=read(prefix+'edition/winter.mjs');
assert(!testJs.includes("'emi-2026-opened'")&&!testJs.includes('new Date('));
const args=process.argv.slice(2);
if(args[0]){
  const key=await importKey(await derive(fs.readFileSync(args[0],'utf8').trim(),meta.salt));
  const cat=JSON.parse(new TextDecoder().decode(await decipher(key,meta.catalog,enc(meta.catalog))));
  assert.equal(cat.days.length,24);
  assert(!/youtu(?:be|\.be)/i.test(JSON.stringify(cat)), 'Video links in the private edition');
  const hashes=new Set();
  const privateTracks = new Map([[9, "Alles aus Liebe"], [13, "Steh auf, wenn du am Boden bist"], [19, "Lift Me Up"]]);
  for(const [i,d] of cat.days.entries()){assert.equal(d.day,i+1);assert.equal(d.text[0],'Meine liebe Emi,');assert(d.images.length||d.missing);
    for(const img of d.images){const bytes=img.file?new Uint8Array(await decipher(key,img.file,enc(img.file))):fs.readFileSync(new URL(prefix+img.publicURL,root));
      assert.equal(Buffer.from(bytes).subarray(8,12).toString(),'WEBP');assert(img.w>0&&img.h>0);
      const digest=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');assert(!hashes.has(digest),'Repeated motif');hashes.add(digest);
    }
    const track = d.music;
    if (d.day === 4) {
      assert.equal(track.kind, 'pending');
      assert(!track.url && !track.source, 'Pending track must not send visitors elsewhere');
    } else if (privateTracks.has(d.day)) {
      assert.equal(track.kind, 'audio');
      assert.equal(track.title, privateTracks.get(d.day));
      assert.equal(track.file, 'ton-' + String(d.day).padStart(2, '0') + '.bin');
      assert(!track.url && !track.source);
      const audio = new Uint8Array(await decipher(key,track.file,enc(track.file)));
      assert(audio.length > 50000 && (audio[0] === 255 || Buffer.from(audio.subarray(0,3)).toString() === 'ID3'));
    } else {
      assert.equal(track.kind, 'audio');
      assert.match(track.url, /^\.\/music\/[a-z0-9-]+\.mp3$/);
      assert(track.credit && track.licenseUrl, 'Missing recording credit for day ' + d.day);
      assert(fs.statSync(new URL(prefix + track.url, root)).size > 50000);
    }
    checks++;
  }
  assert.equal(cat.days[3].music.start, 260);
  assert.equal(cat.days[23].music.lang, 'zxx');
  assert.equal(cat.days[23].music.url, './music/24-zuercher-glocken.mp3');
  assert.equal(cat.days[23].music.source, 'https://pixabay.com/sound-effects/city-zurich-sunday-9am-61514/');
  for(const c of Object.values(cat.covers))assert((await decipher(key,c.file,enc(c.file))).byteLength>50000);
  assert(cat.days.every(d=>d.images.length > 0),'A day is missing its picture');
  console.log('Private edition checked: covers, distinct pictures, 24 music assignments and local audio sources.');
}

const delayed = page(live, '2026-12-03T11:00:00Z');
delayed.doors[0].onclick(); assert.equal(delayed.alerts.length, 0); checks++;
assert(test.includes('name="robots" content="noindex,nofollow,noarchive,noimageindex"'));
assert(!test.includes('/weihnachten26/'));
assert(read('public/_headers').includes('/weihnachten26-test/*\n  X-Robots-Tag: noindex, nofollow, noarchive, noimageindex'));
for (const prefix of ['weihnachten26', 'weihnachten26-test']) {
  const manifest = JSON.parse(read(`public/${prefix}/manifest.webmanifest`));
  assert.equal(manifest.scope, `/${prefix}/`);
  assert.equal(manifest.start_url, `/${prefix}/`);
  assert.equal(manifest.id, `/${prefix}/`);
  assert(manifest.icons.every(i => i.src.startsWith(`/${prefix}/`)));
}
console.log(`PASS ${checks} calendar scenarios: live date gates, persistence, the private test gate, nonoverlapping doors, independent state, noindex and app scopes.`);
