// npm test — no sale a internet: se sustituyen los clientes de VirusTotal y AbuseIPDB
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const vt    = require('../src/clients/virustotal');
const abuse = require('../src/clients/abuseipdb');
const app   = require('../src/index');

let server, base, calls;

before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => {
  calls = [];
  vt.get = abuse.get = async (path) => { calls.push(path); return { data: { path } }; };
});

const get = async (path) => {
  const res = await fetch(base + path);
  return { status: res.status, body: await res.json() };
};

test('las entradas inválidas dan 400 y no gastan cuota', async () => {
  for (const path of [
    '/api/virustotal/ip/hola',
    '/api/virustotal/hash/1234',
    '/api/virustotal/domain/localhost',
    '/api/virustotal/domain/..%2F..',
    '/api/virustotal/domain/a.com%3Fx=1',
    '/api/abuseipdb/check/::1',
  ]) {
    assert.equal((await get(path)).status, 400, path);
  }
  assert.deepEqual(calls, []);
});

test('un id de análisis no puede salir de /analyses', async () => {
  assert.equal((await get('/api/virustotal/analysis/..%2Fusers%2Fx')).status, 400);
  assert.deepEqual(calls, []);

  const id = `u-${'a'.repeat(64)}-1700000000`;
  assert.equal((await get(`/api/virustotal/analysis/${id}`)).status, 200);
  assert.equal((await get('/api/virustotal/analysis/ZmljaGVybzoxNzAw==')).status, 200);
  assert.deepEqual(calls, [`/analyses/${id}`, '/analyses/ZmljaGVybzoxNzAw==']);
});

test('una URL pegada como dominio se queda en el dominio', async () => {
  await get(`/api/virustotal/domain/${encodeURIComponent('https://ejemplo.com/ruta')}`);
  assert.deepEqual(calls, ['/domains/ejemplo.com']);
});

test('la segunda consulta sale de la caché', async () => {
  await get('/api/virustotal/ip/8.8.8.8');
  await get('/api/virustotal/ip/8.8.8.8');
  assert.equal(calls.length, 1);
});

test('los errores del proveedor se traducen y no se guardan', async () => {
  const ok = vt.get;
  vt.get = async () => { throw { response: { status: 429 } }; };
  assert.equal((await get('/api/virustotal/ip/1.1.1.1')).status, 429);
  vt.get = async () => { throw { code: 'ECONNABORTED' }; };
  assert.equal((await get('/api/virustotal/ip/1.1.1.1')).status, 504);
  vt.get = ok;
  assert.equal((await get('/api/virustotal/ip/1.1.1.1')).status, 200);
});

test('/health dice si hay claves, pero no las enseña', async () => {
  process.env.VIRUSTOTAL_API_KEY = 'secreto-de-prueba';
  const { body } = await get('/health');
  assert.equal(body.services.virustotal, true);
  assert.ok(!JSON.stringify(body).includes('secreto-de-prueba'));
});
