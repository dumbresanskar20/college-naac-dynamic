const assert = require('node:assert/strict');
const http = require('node:http');
const test = require('node:test');

// Simulate .env entries containing trailing slashes and protocol prefixes BEFORE loading app/env
process.env.NODE_ENV = 'production';
process.env.DB_HOST = 'localhost';
process.env.DB_NAME = 'college_naac_portal';
process.env.DB_USER = 'test_user';
process.env.DB_PASSWORD = 'test_password';
process.env.JWT_SECRET = '0123456789abcdef0123456789abcdef';
process.env.ALLOWED_ORIGINS = 'https://college-naac.dynamicwebsiteportal.in/';
process.env.PRODUCTION_DOMAIN = 'https://college-naac.dynamicwebsiteportal.in/';

const app = require('../src/app');

test('CORS normalization and host handling', async (t) => {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  t.after(() => server.close());

  await t.test('allows normalized production origin even when configured with trailing slash', async () => {
    const res = await fetch(`${base}/api/health`, {
      method: 'GET',
      headers: { Origin: 'https://college-naac.dynamicwebsiteportal.in' },
    });
    assert.equal(res.status, 200);
    assert.equal(
      res.headers.get('access-control-allow-origin'),
      'https://college-naac.dynamicwebsiteportal.in'
    );
  });

  await t.test('allows preflight OPTIONS request from production origin', async () => {
    const res = await fetch(`${base}/api/auth/login`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'https://college-naac.dynamicwebsiteportal.in',
        'Access-Control-Request-Method': 'POST',
      },
    });
    assert.equal(res.status, 204);
    assert.equal(
      res.headers.get('access-control-allow-origin'),
      'https://college-naac.dynamicwebsiteportal.in'
    );
  });

  await t.test('rejects untrusted third-party origins', async () => {
    const res = await fetch(`${base}/api/health`, {
      method: 'GET',
      headers: { Origin: 'https://untrusted-origin.example' },
    });
    assert.equal(res.status, 403);
    const json = await res.json();
    assert.match(json.message, /not allowed by CORS/);
  });
});
