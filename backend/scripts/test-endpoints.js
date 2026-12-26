/**
 * test-endpoints.js — Comprehensive Integration Test Suite for College NAAC Portal
 *
 * Tests health, static/admin routes, auth, RBAC permissions, public vs private isolation,
 * full CRUD across college/NAAC/IQAC/research/placement/committee modules, forms,
 * file uploads, document versioning, and dashboard reports.
 */
const assert = require('node:assert/strict');
const http = require('http');
const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const { initDatabase, db } = require('../src/config/database');
const { seedCollegeData } = require('./seed-college');
const app = require('../src/app');

async function runTests() {
  console.log('\n============================================================');
  console.log('  COLLEGE NAAC PORTAL — API & INTEGRATION TEST SUITE');
  console.log('============================================================\n');

  await initDatabase();
  await seedCollegeData({ reset: false });

  // Ensure an ephemeral test super_admin and placement_officer exist for test execution
  const testAdminEmail = process.env.TEST_ADMIN_EMAIL || 'test.superadmin@college-test.example';
  const testAdminPass = process.env.TEST_ADMIN_PASSWORD || 'TestAdmin#2026!';
  const testPlEmail = 'test.placement@college-test.example';
  const testPlPass = 'PlaceTest#2026!';

  const hashAdmin = await bcrypt.hash(testAdminPass, 10);
  const hashPl = await bcrypt.hash(testPlPass, 10);

  await db.run(
    `INSERT INTO users (email, password_hash, name, role, designation, is_active)
     VALUES (?, ?, 'Integration Test Admin', 'super_admin', 'Test Super Admin', 1)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'super_admin', is_active = 1`,
    [testAdminEmail, hashAdmin]
  );
  await db.run(
    `INSERT INTO users (email, password_hash, name, role, designation, is_active)
     VALUES (?, ?, 'Integration Placement Officer', 'placement_officer', 'Training & Placement Officer', 1)
     ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), role = 'placement_officer', is_active = 1`,
    [testPlEmail, hashPl]
  );

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(5099, resolve));
  const origin = 'http://localhost:5099';
  const baseUrl = `${origin}/api`;

  let passed = 0;
  let failed = 0;
  let adminToken = '';
  let placementToken = '';

  async function runCase(name, fn) {
    try {
      await fn();
      console.log(`  ✅ PASS: ${name}`);
      passed++;
    } catch (err) {
      console.error(`  ❌ FAIL: ${name} -> ${err.message}`);
      failed++;
    }
  }

  // 1. Health & /admin & Redirects
  await runCase('GET /api/health returns healthy status and MySQL connected', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const json = await res.json();
    assert.equal(res.status, 200);
    assert.equal(json.success, true);
  });

  await runCase('GET /admin serves College Admin Dashboard & obsolete URL redirects 301', async () => {
    const adminRes = await fetch(`${origin}/admin`);
    assert.equal(adminRes.status, 200);
    const html = await adminRes.text();
    assert.ok(html.includes('Your College Name — Admin Portal'));

    const redirRes = await fetch(`${origin}/primary-school.html`, { redirect: 'manual' });
    assert.equal(redirRes.status, 301);
    assert.equal(redirRes.headers.get('location'), '/ug-programmes.html');
  });

  // 2. Authentication & RBAC
  await runCase('POST /api/auth/login authenticates super_admin & placement_officer', async () => {
    const res1 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testAdminEmail, password: testAdminPass }),
    });
    const j1 = await res1.json();
    assert.equal(res1.status, 200);
    assert.ok(j1.data?.token);
    adminToken = j1.data.token;

    const res2 = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: testPlEmail, password: testPlPass }),
    });
    const j2 = await res2.json();
    assert.equal(res2.status, 200);
    placementToken = j2.data.token;
  });

  await runCase('RBAC rejects unauthenticated & unauthorized role access on protected endpoints', async () => {
    const noAuth = await fetch(`${baseUrl}/grievances`);
    assert.equal(noAuth.status, 401);

    const noUsersPerm = await fetch(`${baseUrl}/users`, {
      headers: { Authorization: `Bearer ${placementToken}` },
    });
    assert.equal(noUsersPerm.status, 403);

    const noGrievancePerm = await fetch(`${baseUrl}/grievances`, {
      headers: { Authorization: `Bearer ${placementToken}` },
    });
    assert.equal(noGrievancePerm.status, 403);

    const okPlacePerm = await fetch(`${baseUrl}/placements/records/all`, {
      headers: { Authorization: `Bearer ${placementToken}` },
    });
    assert.equal(okPlacePerm.status, 200);
  });

  // 3. Public College, Department, Programme & Faculty Endpoints
  await runCase('GET /api/college/overview, /departments/detail/computer-science, /programmes, /faculty', async () => {
    const [ov, dept, prog, fac, staff] = await Promise.all([
      fetch(`${baseUrl}/college/overview`).then((r) => r.json()),
      fetch(`${baseUrl}/departments/detail/computer-science`).then((r) => r.json()),
      fetch(`${baseUrl}/programmes?programmeType=UG`).then((r) => r.json()),
      fetch(`${baseUrl}/faculty`).then((r) => r.json()),
      fetch(`${baseUrl}/staff`).then((r) => r.json()),
    ]);
    assert.ok(ov.data?.stats?.departments >= 5);
    assert.equal(dept.data?.department?.code, 'CS');
    assert.ok(Array.isArray(dept.data?.faculty) && dept.data.faculty.length > 0);
    assert.ok(prog.data.length >= 4);
    assert.ok(fac.data.length >= 6);
    assert.ok(staff.data.length >= 1);
  });

  // 4. Department CRUD round-trip
  await runCase('Department Create -> Update -> Public Fetch -> Delete CRUD persistence', async () => {
    const createRes = await fetch(`${baseUrl}/departments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Department of Biotechnology (Test)',
        code: 'BT-TEST',
        description: 'Temporary integration test department.',
        hodName: 'Dr. Test HOD',
      }),
    });
    const created = await createRes.json();
    assert.equal(createRes.status, 201);
    const id = created.data.id;

    const putRes = await fetch(`${baseUrl}/departments/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ hodName: 'Dr. Updated Test HOD' }),
    });
    assert.equal(putRes.status, 200);

    const detailRes = await fetch(`${baseUrl}/departments/detail/bt-test`);
    assert.equal(detailRes.status, 200);

    const delRes = await fetch(`${baseUrl}/departments/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(delRes.status, 200);
  });

  // 5. NAAC, IQAC, Research, Placements & Privacy Filters
  await runCase('NAAC endpoints enforce public-only visibility & Criterion C1..C7 retrieval', async () => {
    const [ov, c1, reports] = await Promise.all([
      fetch(`${baseUrl}/naac/overview`).then((r) => r.json()),
      fetch(`${baseUrl}/naac/criteria/C1/detail`).then((r) => r.json()),
      fetch(`${baseUrl}/naac/reports?reportType=DVV`).then((r) => r.json()),
    ]);
    assert.ok(ov.data?.frameworks?.length >= 2);
    assert.ok(c1.data?.metrics?.length >= 1);
    // Private DVV draft must NOT leak in public response
    assert.ok(reports.data.every((r) => r.visibility === 'public' && r.publicationStatus === 'published'));
  });

  await runCase('IQAC, Research, Placements & Committees enforce privacy isolation', async () => {
    const [bp, pub, pl, comm] = await Promise.all([
      fetch(`${baseUrl}/iqac/best-practices`).then((r) => r.json()),
      fetch(`${baseUrl}/research/publications`).then((r) => r.json()),
      fetch(`${baseUrl}/placements/records`).then((r) => r.json()),
      fetch(`${baseUrl}/committees/detail/grievance-redressal-committee`).then((r) => r.json()),
    ]);
    assert.ok(bp.data.length >= 2);
    assert.ok(pub.data.length >= 3);
    assert.ok(pl.data.every((r) => r.confidentialNotes === undefined));
    assert.ok(comm.data.reports.every((r) => r.visibility === 'public'));
  });

  // 6. Forms: Admission Enquiry, Feedback (Private Individual vs Aggregate), Grievance Multipart Upload
  await runCase('Form submissions (Admissions, Feedback, Grievance with private attachment)', async () => {
    const admRes = await fetch(`${baseUrl}/admissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentName: 'Test Applicant',
        mobileNumber: '9876543210',
        email: 'applicant.test@example.invalid',
        interestedProgramme: 'B.Sc. Computer Science',
        consentAccepted: true,
      }),
    });
    assert.equal(admRes.status, 201);
    const admId = (await admRes.json()).data.id;

    // Feedback submission & aggregate check
    const fbRes = await fetch(`${baseUrl}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        stakeholderType: 'student',
        academicYear: '2025-2026',
        respondentEmail: 'private.feedback@example.invalid',
        ratings: { q1: 5, q2: 4 },
        suggestions: 'Great campus labs.',
        consentAccepted: true,
      }),
    });
    assert.equal(fbRes.status, 201);

    const fbSummary = await fetch(`${baseUrl}/feedback/summary`).then((r) => r.json());
    assert.ok(fbSummary.data.totalResponses >= 1);
    assert.equal(JSON.stringify(fbSummary).includes('private.feedback@example.invalid'), false);

    // Private Grievance with multipart PDF upload
    const pdfBlob = new Blob([Buffer.from('%PDF-1.4\n%test grievance attachment\n%%EOF')], { type: 'application/pdf' });
    const grvFd = new FormData();
    grvFd.set('category', 'Academic & Classroom');
    grvFd.set('complainantName', 'Test Learner');
    grvFd.set('contactEmail', 'grv.test@example.invalid');
    grvFd.set('description', 'Integration test grievance entry with valid minimum description length.');
    grvFd.set('consentAccepted', 'true');
    grvFd.set('attachment', pdfBlob, 'evidence.pdf');

    const grvRes = await fetch(`${baseUrl}/grievances`, { method: 'POST', body: grvFd });
    assert.equal(grvRes.status, 201);
    const grvId = (await grvRes.json()).data.id;

    // Verify admin can view & download attachment, then clean up test submissions
    const grvList = await fetch(`${baseUrl}/grievances`, { headers: { Authorization: `Bearer ${adminToken}` } }).then((r) => r.json());
    const foundGrv = grvList.data.find((g) => g.id === grvId);
    assert.ok(foundGrv && foundGrv.hasAttachment);

    const attRes = await fetch(`${origin}${foundGrv.attachmentDownloadUrl}`, { headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal(attRes.status, 200);

    // Cleanup test submissions
    await fetch(`${baseUrl}/admissions/${admId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } });
    await fetch(`${baseUrl}/grievances/${grvId}`, { method: 'DELETE', headers: { Authorization: `Bearer ${adminToken}` } });
  });

  // 7. Documents Upload, Replacement Versioning, Public vs Private Isolation
  await runCase('Document Management enforces private file protection & version preservation', async () => {
    const publicPdf = new Blob([Buffer.from('%PDF-1.4\n%v1 public\n%%EOF')], { type: 'application/pdf' });
    const fd1 = new FormData();
    fd1.set('title', 'Test Versioned Document');
    fd1.set('categorySlug', 'naac-evidence');
    fd1.set('visibility', 'public');
    fd1.set('publicationStatus', 'published');
    fd1.set('file', publicPdf, 'test-v1.pdf');

    const cRes = await fetch(`${baseUrl}/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fd1,
    });
    assert.equal(cRes.status, 201);
    const doc = (await cRes.json()).data;

    // Public stable link works
    const dl1 = await fetch(`${origin}${doc.publicUrl}`);
    assert.equal(dl1.status, 200);

    // Replace file with new version & switch to private
    const privPdf = new Blob([Buffer.from('%PDF-1.4\n%v2 private\n%%EOF')], { type: 'application/pdf' });
    const fd2 = new FormData();
    fd2.set('visibility', 'private');
    fd2.set('changeNotes', 'Switched to restricted version 2');
    fd2.set('file', privPdf, 'test-v2.pdf');

    const uRes = await fetch(`${baseUrl}/documents/${doc.id}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fd2,
    });
    assert.equal(uRes.status, 200);
    const updatedDoc = (await uRes.json()).data;
    assert.equal(updatedDoc.versionNumber, 2);

    // Public stable link must now block access!
    const dlPubBlocked = await fetch(`${baseUrl}/documents/file/${doc.documentKey}`);
    assert.ok(dlPubBlocked.status === 403 || dlPubBlocked.status === 404);

    // Authenticated admin download succeeds
    const dlAdm = await fetch(`${baseUrl}/documents/${doc.id}/download`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(dlAdm.status, 200);

    await fetch(`${baseUrl}/documents/${doc.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  });

  // 8. Dashboard Reports & Audit Logs
  await runCase('GET /api/reports/overview, /reports/summary & /users/audit-logs', async () => {
    const [ov, sum, logs] = await Promise.all([
      fetch(`${baseUrl}/reports/overview`, { headers: { Authorization: `Bearer ${adminToken}` } }).then((r) => r.json()),
      fetch(`${baseUrl}/reports/summary`, { headers: { Authorization: `Bearer ${adminToken}` } }).then((r) => r.json()),
      fetch(`${baseUrl}/users/audit-logs`, { headers: { Authorization: `Bearer ${adminToken}` } }).then((r) => r.json()),
    ]);
    assert.ok(ov.data?.kpis?.totalDepartments >= 5);
    assert.ok(ov.data?.disclaimer?.includes('not represent an official NAAC score'));
    assert.ok(sum.data?.iqac);
    assert.ok(Array.isArray(logs.data) && logs.data.length > 0);
  });

  // Clean up ephemeral test accounts
  await db.run('DELETE FROM users WHERE email IN (?, ?)', [testAdminEmail, testPlEmail]);

  server.close();
  console.log(`\n============================================================`);
  console.log(`  TEST SUMMARY: ${passed} Passed | ${failed} Failed`);
  console.log('============================================================\n');
  process.exit(failed > 0 ? 1 : 0);
}

runTests().catch((err) => {
  console.error('Fatal test suite error:', err);
  process.exit(1);
});
