import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

test('offline worker serves the cached shell for calculator/log hashes and launcher queries', async () => {
  const handlers = {};
  const scope = 'https://example.com/macro-calc/';
  const cache = new Map([[scope, '<html>offline app</html>'], [`${scope}index.html`, '<html>offline app</html>']]);
  const context = {
    URL, Response,
    self: { registration: { scope }, addEventListener: (name, handler) => { handlers[name] = handler; } },
    caches: { open: async () => ({ match: async url => cache.has(url) ? new Response(cache.get(url)) : undefined }) },
    fetch: async () => { throw new TypeError('offline'); }
  };
  vm.runInNewContext(await readFile(new URL('./sw.js', import.meta.url), 'utf8'), context);
  for (const path of ['', '#today', '#calculator', '?source=homescreen#today', 'index.html#today']) {
    let response;
    handlers.fetch({ request: { url: `${scope}${path}`, method: 'GET' }, respondWith: value => { response = value; } });
    assert.equal(await (await response).text(), '<html>offline app</html>');
  }
  handlers.fetch({ request: { url: 'https://other.example/', method: 'GET' }, respondWith: () => assert.fail('external origin must not be cached') });
});
