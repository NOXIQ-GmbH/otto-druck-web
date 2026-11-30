import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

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

for (const date of ['2025-01-01T00:00:00Z', '2026-11-30T12:00:00Z', '2027-01-01T00:00:00Z']) {
  const storage = new Map([['emi-2026-opened', '[1,3]']]);
  const p = page(test, date, storage);
  for (let day = 1; day <= 24; day++) {
    p.doors[day - 1].onclick();
    assert.equal(p.alerts.length, 0, `Test ${day} always available`);
    assert(p.elements['.overlay'].classes.has('active'));
    const music = p.elements['.story'].children.find(e => e.className === 'music');
    assert(music, `Test ${day} music link exists`);
    assert.equal(new URL(music.href).hostname, 'www.youtube.com');
    assert.equal(music.target, '_blank');
    assert(music.textContent.includes('anhören (extern)'));
    checks++;
  }
  assert.equal(storage.get('emi-2026-opened'), '[1,3]', 'Test never changes live storage');
  assert.equal(JSON.parse(storage.get('emi-2026-test-opened')).length, 24);
  const reload = page(test, date, storage);
  assert(reload.doors.every(d => d.classes.has('opened')));
  checks++;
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
console.log(`PASS ${checks} calendar scenarios: live date gates and persistence, all 24 test doors and external music links at past/current/future dates, isolated storage, noindex and app scopes.`);
