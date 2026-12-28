// Ejecuta los scripts de public/index.html con un DOM mínimo y respuestas de API hostiles
const { test } = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { readFileSync, existsSync } = require('node:fs');

const pub  = `${__dirname}/../public/`;
const page = readFileSync(`${pub}index.html`, 'utf8');
const EVIL = `x');alert(1);//"><img src=x onerror=alert(1)>`;

function load({ reply = () => ({}), search = '', hostname = 'localhost' } = {}) {
  const els = {}, store = {};
  const el = () => ({
    value: '', innerHTML: '', textContent: '', style: {}, dataset: {}, rows: [],
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    appendChild(c) { this.rows.push(c); }, focus() {}, remove() {},
  });
  const ctx = vm.createContext({
    document: {
      documentElement: {}, addEventListener() {}, createElement: el, querySelectorAll: () => [],
      getElementById: (id) => (els[id] ??= el()),
    },
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; }, removeItem: (k) => { delete store[k]; } },
    navigator: { language: 'es' }, location: { search, hostname, pathname: '/' },
    requestAnimationFrame() {}, setInterval() {}, setTimeout: (fn) => { setImmediate(fn); },
    AbortSignal, URLSearchParams, console,
    fetch: async (url, opts) => {
      const r = await reply(url, opts);
      return { ok: !r.error, status: r.status ?? (r.error ? 500 : 200), json: async () => r };
    },
  });
  if (existsSync(`${pub}demo.js`)) vm.runInContext(readFileSync(`${pub}demo.js`, 'utf8'), ctx);
  vm.runInContext(page.match(/<script>([\s\S]*)<\/script>/)[1], ctx);
  return { ctx, els, store };
}

const stats = { malicious: 1, suspicious: 0, harmless: 1 };
const engines = { [EVIL]: { category: 'malicious', result: EVIL } };
const hostile = (url) => {
  if (url === '/health') return { services: {} };
  if (url.endsWith('/url')) return { data: { id: 'abc' } };
  if (url.includes('/analysis/')) return { data: { attributes: { status: 'completed', stats, results: engines } } };
  return { data: {
    isp: EVIL, domain: EVIL, usageType: EVIL, countryCode: EVIL, abuseConfidenceScore: 90,
    attributes: {
      last_analysis_stats: stats, last_analysis_results: engines, tags: [EVIL], names: [EVIL, EVIL],
      meaningful_name: EVIL, categories: { a: EVIL }, registrar: EVIL, as_owner: EVIL, country: EVIL,
      type_description: EVIL, magic: EVIL, md5: EVIL, network: EVIL, tld: EVIL, reputation: EVIL,
    },
  } };
};

function assertSafe(markup, where) {
  markup = String(markup);
  assert.ok(markup.length > 50, `${where}: no se ha pintado nada`);
  assert.ok(!markup.includes('<img'), `${where}: HTML sin escapar`);
  for (const [, js] of markup.matchAll(/onclick="([^"]*)"/g)) {
    assert.ok(!js.includes('alert(1)'), `${where}: dato dentro de onclick`);
  }
}

for (const [type, fn, value] of [
  ['ip', 'analyzeIP', EVIL],
  ['domain', 'analyzeDomain', EVIL.replaceAll('/', '')],
  ['url', 'analyzeURL', EVIL],
  ['hash', 'analyzeHash', 'a'.repeat(32)],
]) {
  test(`${type}: los datos ajenos no se ejecutan`, async () => {
    const { ctx, els } = load({ reply: hostile });
    ctx.document.getElementById(`${type}Input`).value = value;
    await ctx[fn]();
    assertSafe(els[`${type}Result`].innerHTML, type);
    ctx.renderHistory();
    assertSafe(els.historyList.innerHTML, 'historial');
  });

  test(`${type}: tampoco los mensajes de error`, async () => {
    const { ctx, els } = load({ reply: () => ({ error: EVIL }) });
    ctx.document.getElementById(`${type}Input`).value = value;
    await ctx[fn]();
    assertSafe(els[`${type}Result`].innerHTML, type);
  });
}

test('classify distingue cada indicador', () => {
  const { ctx } = load();
  for (const [text, type] of [
    ['8.8.8.8', 'ip'], ['2606:4700:4700::1111', 'ip'], ['999.1.1.1', null], ['12:30:45', null],
    ['google.com', 'domain'], ['españa.es', 'domain'], ['hola', null], ['1.5', null],
    ['https://a.com/x?y=1', 'url'], ['https://', null], ['ftp://a.com', null],
    ['a'.repeat(32), 'hash'], ['A'.repeat(40), 'hash'], ['a'.repeat(64), 'hash'], ['a'.repeat(33), null],
  ]) assert.equal(ctx.classify(text), type, text);
});

const bulk = async (opts, input) => {
  const { ctx, els, store } = load(opts);
  ctx.document.getElementById('bulkInput').value = input;
  await ctx.bulkScan();
  return { rows: (els.bulkBody?.rows ?? []).map((tr) => String(tr.innerHTML)), store };
};

test('bulk: mezcla tipos, deshace hxxp y [.], quita repetidos y escapa', async () => {
  const urls = [];
  const reply = (url, opts) => { urls.push(opts?.body ?? url); return hostile(url); };
  const { rows } = await bulk({ reply }, `8.8.8.8\nevil[.]com evil.com\nhxxps://evil[.]com/x\n${'a'.repeat(32)}\nbasura`);
  assert.equal(rows.length, 4);
  rows.forEach((row) => assertSafe(row, 'bulk'));
  assert.ok(urls.includes('/api/virustotal/domain/evil.com'));
  assert.ok(urls.includes('{"url":"https://evil.com/x"}'));
});

test('bulk: con un 429 espera y reintenta una sola vez', async () => {
  let n = 0;
  const limited = (url) => (url === '/health' ? { services: {} } : ++n === 1 ? { error: 'límite', status: 429 } : hostile(url));
  assert.ok((await bulk({ reply: limited }, '8.8.8.8')).rows[0].includes('MALICIOSO'));
  n = 0;
  const always = (url) => { if (url !== '/health') n++; return { error: 'límite', status: 429 }; };
  assert.ok((await bulk({ reply: always }, '8.8.8.8')).rows[0].includes('límite'));
  assert.equal(n, 2);
});

test('si fallan las dos APIs, la IP no consta como limpia', async () => {
  const { ctx, els, store } = load({ reply: () => ({ error: 'caída' }) });
  ctx.document.getElementById('ipInput').value = '8.8.8.8';
  await ctx.analyzeIP();
  assert.equal(store.secdash_history, undefined);
  assert.ok(!els.toasts.rows.some((el) => el.textContent.includes('LIMPIO')));
});

test('threat score: nunca «bajo riesgo» si algo lo marca', () => {
  const { ctx } = load();
  const score = (malicious, suspicious, harmless, abuse = null) => ctx.calcScore({ malicious, suspicious, harmless }, abuse);
  assert.equal(score(0, 0, 70), 0);
  assert.equal(score(14, 2, 54), 40);
  assert.equal(score(1, 0, 69), 40);
  assert.equal(score(0, 1, 69), 40);
  assert.equal(score(0, 0, 70, 25), 40);
  assert.equal(score(0, 0, 70, 24), 12);
  assert.equal(score(62, 0, 8), 89);
  assert.equal(score(17, 3, 50, 97), 62);
});

test('demo: en GitHub Pages está siempre activa y sin salida', () => {
  const pages = load({ hostname: 'pablo7843.github.io' });
  assert.ok(vm.runInContext('DEMO', pages.ctx) && pages.els.demoLink.hidden);
  assert.ok(!vm.runInContext('DEMO', load().ctx));
});

test('demo: todos los ejemplos responden sin red ni tocar el historial', async () => {
  const reply = () => assert.fail('la demo ha llamado a la red');
  const { ctx, els, store } = load({ reply, search: '?demo' });
  for (const [type, fn] of [['ip', 'analyzeIP'], ['domain', 'analyzeDomain'], ['url', 'analyzeURL'], ['hash', 'analyzeHash']]) {
    const target = vm.runInContext(`DEMO_EXAMPLES.find(e => e[0] === '${type}')[1]`, ctx);
    ctx.document.getElementById(`${type}Input`).value = target;
    await ctx[fn]();
    assert.ok(els[`${type}Result`].innerHTML.toString().includes('MALICIOSO'), type);
  }
  assert.deepEqual(store, {});
  const { rows } = await bulk({ reply, search: '?demo' }, vm.runInContext("DEMO_EXAMPLES.find(e => e[0] === 'bulk')[1]", ctx));
  assert.equal(rows.length, 6);
  assert.ok(!rows.some((row) => row.includes('Error')));
});

test('informe: enlaces desactivados y datos ajenos sin formato', async () => {
  const { ctx } = load({ reply: hostile });
  const evil = '![x](https://malo.com/p.png) <img src=x> | `a`\n# b www.malo.com';
  const md = ctx.buildReport({
    type: 'url', target: 'https://malo.com/`x`|y', score: 50, stats, attr: { meaningful_name: evil },
    results: { [evil]: { category: 'malicious', result: evil } },
  });
  assert.ok(md.includes('hxxps://malo[.]com/'));
  assert.ok(!/https?:|www\.|(^|[^\\])(!\[|<img)/m.test(md), md);
  assert.ok(!/^# b/m.test(md), 'un salto de línea ajeno abre un título');
  // Todas las filas de cada tabla conservan sus columnas
  for (const table of md.split('\n\n').filter((b) => b.startsWith('|'))) {
    const cols = table.trim().split('\n').map((l) => l.match(/(?<!\\)\|/g).length);
    assert.equal(new Set(cols).size, 1, table);
  }
});

test('informe: cada análisis deja el suyo, también el bloque con errores', async () => {
  const { ctx } = load({ reply: hostile });
  for (const [type, fn, value] of [['ip', 'analyzeIP', '8.8.8.8'], ['domain', 'analyzeDomain', 'a.com'], ['url', 'analyzeURL', 'https://a.com'], ['hash', 'analyzeHash', 'a'.repeat(32)]]) {
    ctx.document.getElementById(`${type}Input`).value = value;
    await ctx[fn]();
    assert.match(ctx.buildReport(vm.runInContext(`reports.${type}`, ctx)), /MALICIOSO/, type);
  }
  const half = load({ reply: (url) => (url.includes('b.com') ? { error: 'caída' } : hostile(url)) });
  half.ctx.document.getElementById('bulkInput').value = 'a.com b.com';
  await half.ctx.bulkScan();
  const md = half.ctx.buildReport(vm.runInContext('reports.bulk', half.ctx));
  assert.ok(md.includes('`a[.]com`') && md.includes('`b[.]com`') && md.includes('caída'));
});
