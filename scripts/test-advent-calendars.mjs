import fs from 'node:fs';
import {serveAdvent, releaseState} from '../lib/advent-release.mjs';
import {OPENED_KEY as LIVE_OPENED_KEY} from '../public/weihnachten26/edition/vault.mjs';
import {marketView, marketDoors} from '../public/weihnachten26/edition/grossbild.mjs';
import assert from 'node:assert/strict';
import {un64,importKey,decipher,openedDoors,doorPositions,OPENED_KEY} from '../public/weihnachten26-test/edition/vault.mjs';

const root = new URL('../', import.meta.url);
const read = path => fs.readFileSync(new URL(path, root), 'utf8');
const live = read('public/weihnachten26/index.html');
const test = read('public/weihnachten26-test/index.html');

const livePrefix = 'public/weihnachten26/';
const liveEdition = JSON.parse(read(livePrefix + 'edition/edition.json'));
const liveKey = await importKey(un64(liveEdition.editionKey));
// A viewport wider than the original illustration used to put the outer
// columns over colour bands. Verify the cover and hit boxes together.
for (const [width, height] of [[1882,836], [1920,1080], [1440,900], [1024,768], [744,1133], [768,1024], [3440,1440]]) {
  const view = marketView(width, height, liveEdition.covers);
  const {image, board} = view;
  assert(image.x <= .01 && image.y <= .01);
  assert(image.x + image.w >= width - .01 && image.y + image.h >= height - .01);
  assert(board.left >= 0 && board.top >= 0 && board.left + board.width <= width && board.top + board.height <= height);
  if (width === 1882) assert(board.left > 200 && board.width < 1400);
  const cells = marketDoors(view, doorPositions(true));
  assert.equal(new Set(cells.map(cell => cell.day)).size, 24);
  for (const [index, a] of cells.entries()) {
    assert(a.x >= 0 && a.y >= 0 && a.x + a.w <= 100.001 && a.y + a.h <= 100.001);
    for (const b of cells.slice(index + 1)) {
      assert(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y);
    }
  }
}
const liveJs = read(livePrefix + 'edition/winter.mjs');
const url = 'https://otto-druck.de/weihnachten26/';
const fetchAt = (path, time, options) => serveAdvent(new Request(url + path, options), time);
let checks = 0;
assert.equal(LIVE_OPENED_KEY, 'emi-2026-opened');
assert.equal(liveEdition.format, 3);
assert.deepEqual(Object.keys(liveEdition).sort(), ['covers', 'editionKey', 'format']);
assert(!fs.existsSync(new URL(livePrefix + 'edition/calendar.bin', root)));
assert(!liveJs.includes('weihnachten26-test') && !live.includes('Testfassung'));
assert(live.includes('name="robots" content="noindex,nofollow,noarchive,noimageindex"'));

for (let day = 1; day <= 24; day++) {
  const number = String(day).padStart(2, '0');
  const folder = 'tage/' + number + '/';
  const midnight = Date.parse('2026-12-' + number + 'T00:00:00+01:00');
  const before = await fetchAt('freigaben', midnight - 1).json();
  assert.equal(before.availableThrough, day - 1);
  assert.equal(before.nextReleaseAt, midnight);
  const state = await fetchAt('freigaben', midnight).json();
  assert.equal(state.availableThrough, day);
  assert.equal(state.serverNow, midnight);
  assert.equal(state.nextReleaseAt, day === 24 ? null : midnight + 86400000);
  const destination = path => {
    const response = fetchAt(path, midnight);
    assert.equal(response.status, 307);
    const location = response.headers.get('Location');
    assert.match(location, /^\/weihnachten26\/archiv\/[a-f0-9]{36}\/[a-z0-9.-]+$/);
    return new URL('public' + location, root);
  };
  const encrypted = fs.readFileSync(destination(folder + 'karte.bin'));
  const card = JSON.parse(new TextDecoder().decode(await decipher(liveKey, 'karte-' + number + '.bin', encrypted)));
  assert.equal(card.day, day);
  assert(card.title && card.text.length && card.images.length && card.music.kind === 'audio');
  const paths = [folder + 'karte.bin'];
  for (const media of [...card.images, card.music, card.reference].filter(Boolean)) {
    const path = media.assetURL ?? media.url ?? media.publicURL;
    assert(path.startsWith('./' + folder), 'Live media assigned to the wrong day');
    assert(fs.statSync(destination(path.slice(2))).size > 0);
    paths.push(path.slice(2));
  }
  for (const path of paths) {
    for (const method of ['GET', 'HEAD']) {
      const locked = await fetchAt(path, midnight - 1, {method});
      assert.equal(locked.status, 404);
      assert(locked.headers.get('Cache-Control').includes('no-store'));
      assert.equal(await locked.text(), '');
      assert.equal((await fetchAt(path, midnight, {method})).status, 307);
      assert.equal((await fetchAt(path, Date.parse('2026-12-25T18:00:00+01:00'), {method})).status, 307);
      checks += 3;
    }
  }
}

assert.equal(releaseState(Date.parse('2026-11-01T10:00:00Z')).availableThrough, 0);
assert.equal(fetchAt('tage/01/karte.bin', Date.parse('2026-12-03T11:00:00Z'), {headers: {Range: 'bytes=0-31'}}).status, 307);
assert.equal(fetchAt('freigaben', Date.now(), {method: 'POST'}).status, 405);
assert.equal(await fetchAt('freigaben', Date.now(), {method: 'HEAD'}).text(), '');
assert.equal(fetchAt('../weihnachten26-test/', Date.now()), null);
assert.equal(fetchAt('../kontakt', Date.now()), null);

assert.equal(OPENED_KEY,'emi-2026-test-opened');
assert.deepEqual([...openedDoors('[1,3,3,27,null]')],[1,3]);
assert.deepEqual([...openedDoors('oops')],[]);
assert(!test.includes('data:image')&&!test.includes('const data='));
const prefix='public/weihnachten26-test/';
const meta=JSON.parse(read(prefix+'edition/edition.json'));
const enc=f=>fs.readFileSync(new URL(prefix+'edition/'+f,root));
assert.equal(meta.format, 2);
assert.equal(un64(meta.editionKey).length, 32);
assert(!/type=["']password|id=["'](?:unlock|lock)["']/.test(test));
for(const mobile of [false,true]){
  const cells=doorPositions(mobile);assert.equal(cells.length,24);assert.equal(new Set(cells.map(p=>p.day)).size,24);
  for(let i=0;i<24;i++){const a=cells[i];assert(a.x>=0&&a.y>=0&&a.x+a.w<=100&&a.y+a.h<=100);
    for(const b of cells.slice(i+1))assert(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,'Doors overlap');checks++;}
}
const testJs=read(prefix+'edition/winter.mjs');
assert(!testJs.includes("'emi-2026-opened'")&&!testJs.includes('new Date('));
{
  const key = await importKey(un64(meta.editionKey));
  const cat=JSON.parse(new TextDecoder().decode(await decipher(key,meta.catalog,enc(meta.catalog))));
  assert.equal(cat.days.length,24);
  assert(!/youtu(?:be|\.be)/i.test(JSON.stringify(cat)), 'Video links in the private edition');
  const hashes=new Set();
  const privateTracks = new Map([
    [4, "5. Sinfonie in c-Moll – 1. Satz"],
    [9, "Alles aus Liebe"],
    [13, "Steh auf, wenn du am Boden bist"],
    [16, "Drei Haselnüsse für Aschenbrödel – Lalala-Version"],
    [19, "Lift Me Up"],
  ]);
  for(const [i,d] of cat.days.entries()){assert.equal(d.day,i+1);assert.equal(d.text[0],'Meine liebe Emi,');assert(d.images.length||d.missing);
    for(const img of d.images){const bytes=img.file?new Uint8Array(await decipher(key,img.file,enc(img.file))):fs.readFileSync(new URL(prefix+img.publicURL,root));
      assert.equal(Buffer.from(bytes).subarray(8,12).toString(),'WEBP');assert(img.w>0&&img.h>0);
      const digest=Buffer.from(await crypto.subtle.digest('SHA-256',bytes)).toString('hex');assert(!hashes.has(digest),'Repeated motif');hashes.add(digest);
    }
    const track = d.music;
    if (privateTracks.has(d.day)) {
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
  assert.equal(cat.days[3].music.start, 0);
  assert.equal(cat.days[23].music.lang, 'zxx');
  assert.equal(cat.days[23].music.url, './music/24-zuercher-glocken.mp3');
  assert.equal(cat.days[23].music.source, 'https://pixabay.com/sound-effects/city-zurich-sunday-9am-61514/');
  for(const c of Object.values(cat.covers))assert((await decipher(key,c.file,enc(c.file))).byteLength>50000);
  assert(cat.days.every(d=>d.images.length > 0),'A day is missing its picture');
  console.log('Private edition checked: covers, distinct pictures, 24 music assignments and local audio sources.');
}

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
console.log(`PASS ${checks} calendar scenarios: live date gates, persistence, passwordless test access, nonoverlapping doors, independent state, noindex and app scopes.`);
