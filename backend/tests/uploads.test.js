const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');
const express = require('express');
const { imageUpload, mixedUpload, verifyUploadedFiles } = require('../src/middlewares/upload');

const frontend = (file) => fs.readFileSync(path.join(__dirname, '../../frontend', file));
const jpeg = frontend('assets/college_classroom.jpg');
const images = [
  ['jpg', 'image/jpeg', jpeg],
  ['jpeg', 'image/jpeg', jpeg],
  ['png', 'image/png', frontend('assets/demo-logo.png')],
  ['webp', 'image/webp', Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64')],
];

test('all admin upload fields and the grievance picker include the image extensions', () => {
  const window = {};
  vm.runInNewContext(frontend('js/admin-modules.js').toString(), { window });
  const fields = Object.values(window.AdminModules.MODULES)
    .flatMap((module) => module.fields).filter((field) => field.type === 'file');
  assert.ok(fields.some((field) => field.multiple));
  const grievance = frontend('grievance.html').toString();
  const accept = grievance.match(/<input [^>]*name="attachment"[^>]*accept="([^"]+)"/)[1];
  for (const field of [...fields, { label: 'Grievance', accept }]) {
    for (const [ext] of images) {
      assert.ok(field.accept.split(',').includes('.' + ext), field.label + ' missing ' + ext);
    }
  }
});

test('admin uploads correct mislabeled images without changing other fields or file bytes', async () => {
  const window = {};
  const decoded = [];
  vm.runInNewContext(frontend('js/admin-uploads.js').toString(), {
    window, FormData, File: require('node:buffer').File,
    createImageBitmap: async (file) => {
      decoded.push(file.type);
      if (file.size < 20) throw new Error('Truncated image');
      return { close() {} };
    },
  });
  const body = new FormData();
  body.set('name', 'Engineering');
  body.set('image', new Blob([images[2][2]], { type: 'image/jpeg' }), 'professional.jpg');
  body.set('hodPhoto', new Blob([jpeg], { type: 'image/jpeg' }), 'portrait.jpeg');
  body.append('photos', new Blob([images[3][2]], { type: 'image/jpeg' }), 'photo.JPG');
  body.append('photos', new Blob([jpeg], { type: 'image/jpeg' }), 'other.jpg');
  body.set('attachment', new Blob(['%PDF-1.7'], { type: 'application/pdf' }), 'notice.pdf');
  body.set('unused', new Blob([]), '');

  const prepared = await window.prepareAdminUploads(body);
  assert.equal(prepared.get('name'), 'Engineering');
  assert.equal(prepared.get('image').name, 'professional.png');
  assert.equal(prepared.get('image').type, 'image/png');
  assert.deepEqual(Buffer.from(await prepared.get('image').arrayBuffer()), images[2][2]);
  assert.equal(prepared.get('hodPhoto').name, 'portrait.jpeg');
  assert.deepEqual(prepared.getAll('photos').map(f => f.name), ['photo.webp', 'other.jpg']);
  assert.equal(prepared.get('attachment').name, 'notice.pdf');
  assert.equal(prepared.has('unused'), false);
  assert.deepEqual(decoded, ['image/png', 'image/webp']);

  for (const bytes of ['not an image', images[2][2].subarray(0, 12)]) {
    const bad = new FormData();
    bad.set('image', new Blob([bytes], { type: 'image/jpeg' }), 'broken.jpg');
    await assert.rejects(window.prepareAdminUploads(bad), /export it as JPEG or PNG/);
  }
});

test('banner retry is limited to an explicit rejection of that specific file', async () => {
  const window = {};
  const webp = images.find(([ext]) => ext === 'webp')[2];
  const canvas = {
    getContext: () => ({ drawImage() {} }),
    toBlob: (done, type) => done(new Blob([webp], { type })),
  };
  vm.runInNewContext(frontend('js/admin-uploads.js').toString(), {
    window, FormData, File: require('node:buffer').File,
    document: { createElement: () => canvas },
    createImageBitmap: async () => ({ width: 1, height: 1, close() {} }),
  });
  const body = new FormData();
  body.set('image', new Blob([jpeg], { type: 'image/jpeg' }), 'professional.jpg');
  body.set('hodPhoto', new Blob([jpeg], { type: 'image/jpeg' }), 'portrait.jpg');
  const message = 'File content does not match its declared extension (professional.jpg).';
  const retry = (status, text = message) => window.retryDepartmentBanner(body, { status, message: text });
  assert.equal(await retry(500), false);
  assert.equal(await retry(400, message.replace('professional', 'portrait')), false);
  assert.equal(await retry(400, 'Invalid department name'), false);
  assert.equal(body.get('image').name, 'professional.jpg');
  assert.equal(await retry(400), true);
  assert.equal(body.get('image').name, 'professional.webp');
  assert.equal(body.get('image').type, 'image/webp');
  assert.equal(body.get('hodPhoto').name, 'portrait.jpg');
  assert.equal(await retry(400), false);
});

test('multipart uploads check image signatures and preserve file types', async (t) => {
  const app = express();
  app.post('/photos', imageUpload.array('images'), verifyUploadedFiles, (req, res) => {
    res.json(req.files.map((file) => file.mimetype));
  });
  app.post('/attachment', mixedUpload.single('attachment'), verifyUploadedFiles, (req, res) => {
    res.json(req.file.mimetype);
  });
  app.use((err, req, res, next) => res.status(err.statusCode || 500).send(err.message));
  const server = await new Promise((resolve) => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => server.close());

  async function upload(route, files, status = 200) {
    const body = new FormData();
    for (const [ext, type, bytes] of files) {
      body.append(route === 'photos' ? 'images' : 'attachment', new Blob([bytes], { type }), 'test.' + ext);
    }
    const res = await fetch(`http://127.0.0.1:${server.address().port}/${route}`, { method: 'POST', body });
    const result = await res.text();
    assert.equal(res.status, status, result);
    if (res.ok) return JSON.parse(result);
  }

  assert.deepEqual(await upload('photos', images), images.map(([, type]) => type));
  for (const [ext, type, bytes] of images) {
    assert.equal(await upload('attachment', [[ext, type, bytes]]), type);
    assert.equal(await upload('attachment', [[ext.toUpperCase(), 'application/octet-stream', bytes]]), type);
  }
  assert.equal(await upload('attachment', [['pdf', 'application/pdf', '%PDF-1.7']]), 'application/pdf');
  await upload('photos', [['png', 'image/png', jpeg]], 400);
  await upload('attachment', [['webp', 'application/octet-stream', 'invalid image']], 400);
  await upload('attachment', [['jpg', 'image/png', jpeg]], 400);
});

test('department updates save each banner format and serve the original image bytes', async (t) => {
  const { env } = require('../src/config/env');
  const { db } = require('../src/config/database');
  const jwt = require('jsonwebtoken');
  const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'college-banner-'));
  const original = { UPLOAD_DIR: env.UPLOAD_DIR, CLOUDINARY_API_KEY: env.CLOUDINARY_API_KEY, JWT_SECRET: env.JWT_SECRET };
  Object.assign(env, { UPLOAD_DIR: dir, CLOUDINARY_API_KEY: '', JWT_SECRET: 'isolated-upload-test' });
  t.after(() => {
    Object.assign(env, original);
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const record = { id: 2, name: 'Test Department', is_active: 1 };
  t.mock.method(db, 'get', async () => record);
  t.mock.method(db, 'run', async (sql, values) => {
    if (sql.startsWith('UPDATE')) {
      [...sql.matchAll(/`(\w+)` = \?/g)].forEach(([, key], i) => { record[key] = values[i]; });
    }
    return { changes: 1 };
  });
  const app = require('../src/app');
  const server = await new Promise(resolve => {
    const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => server.close());
  const base = 'http://127.0.0.1:' + server.address().port;
  const token = jwt.sign({ id: 1, role: 'admin' }, env.JWT_SECRET, { expiresIn: '1m' });
  const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==', 'base64');
  for (const [ext, type, bytes] of [...images, ['gif', 'image/gif', gif]]) {
    const body = new FormData();
    body.set('image', new Blob([bytes], { type }), 'professional.' + ext);
    const result = await fetch(base + '/api/departments/2', {
      method: 'PUT', headers: { Authorization: 'Bearer ' + token }, body,
    });
    const json = await result.json();
    assert.equal(result.status, 200, json.message);
    assert.equal(path.extname(json.data.imageUrl), '.' + ext);
    const stored = await fetch(base + json.data.imageUrl);
    assert.equal(stored.status, 200);
    assert.equal(stored.headers.get('content-type'), type);
    assert.deepEqual(Buffer.from(await stored.arrayBuffer()), bytes);
  }
});
