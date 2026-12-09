const assert = require('assert');
const http = require('http');
const { connectDB, disconnectDB } = require('../config/db');
const { seedDatabase } = require('../utils/seedData');
const { ensureEnvAdmin } = require('../scripts/createAdmin');
const { createApp } = require('../server');

let server;
let baseUrl;

const request = async (method, path, { token, cookie, body } = {}) => {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  const setCookie = res.headers.get('set-cookie') || '';
  return { status: res.status, data, setCookie };
};

const runTests = async () => {
  process.env.USE_MEMORY_DB = 'true';
  process.env.GEMINI_API_KEY = '';
  process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@aurora.edu.in';
  process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'AuroraAdmin@2026';
  process.env.ADMIN_SETUP_KEY = process.env.ADMIN_SETUP_KEY || 'AURORA-ADMIN-2026';
  await connectDB();
  await seedDatabase();
  await ensureEnvAdmin();

  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;

  try {
    console.log('1. Testing Health & Public Stats...');
    const health = await request('GET', '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.success, true);

    const stats = await request('GET', '/stats/public');
    assert.strictEqual(stats.status, 200);
    assert(stats.data.stats.totalLost >= 4, 'Expected seeded lost items');
    assert(stats.data.stats.agentExecutions > 0, 'Expected seeded agent logs');

    console.log('2. Testing Registration, Student Login (Reg No), & Separate Admin Auth...');
    const reg = await request('POST', '/auth/register', {
      body: {
        name: 'Test Judge Student',
        email: 'judge.student@campus.edu',
        registrationNumber: '252U1R9999',
        department: 'CSE',
        yearOfStudy: '2nd Year',
        password: 'Password123',
        confirmPassword: 'Password123',
      },
    });
    assert.strictEqual(reg.status, 201);
    const studentToken = reg.data.token;
    assert.strictEqual(reg.data.user.role, 'student');
    assert.strictEqual(reg.data.user.registrationNumber, '252U1R9999');

    // Student login using Registration Number instead of email
    const regLogin = await request('POST', '/auth/login', {
      body: { identifier: '252U1R9999', password: 'Password123' },
    });
    assert.strictEqual(regLogin.status, 200);

    // Student must be rejected from Admin Login endpoint
    const studentAdminAttempt = await request('POST', '/auth/admin/login', {
      body: { email: 'judge.student@campus.edu', password: 'Password123' },
    });
    assert.strictEqual(studentAdminAttempt.status, 403);

    // Student must be rejected from Admin API routes
    const studentAdminRoute = await request('GET', '/admin/students', { token: studentToken });
    assert.strictEqual(studentAdminRoute.status, 403);

    const finderLogin = await request('POST', '/auth/login', {
      body: { email: 'maya.finder@campus.edu', password: 'Student@123' },
    });
    assert.strictEqual(finderLogin.status, 200);
    const finderToken = finderLogin.data.token;

    // 5. Unauthenticated dashboard access blocked
    const unauthDash = await request('GET', '/admin/dashboard');
    assert.strictEqual(unauthDash.status, 401);

    // 3. Unknown admin email rejected
    const unknownAdmin = await request('POST', '/auth/admin/login', {
      body: { email: 'nonexistent.admin@aurora.edu.in', password: 'SomePassword123' },
    });
    assert.strictEqual(unknownAdmin.status, 401);

    // 2. Incorrect admin password fails
    const badAdmin = await request('POST', '/auth/admin/login', {
      body: { email: process.env.ADMIN_EMAIL, password: 'WrongPassword' },
    });
    assert.strictEqual(badAdmin.status, 401);

    // 1. Valid admin login (also sets HttpOnly cookie)
    const adminLogin = await request('POST', '/auth/admin/login', {
      body: {
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      },
    });
    assert.strictEqual(adminLogin.status, 200);
    assert(adminLogin.setCookie.includes('lfd_jwt='), 'Expected HttpOnly session cookie on admin login');
    const adminToken = adminLogin.data.token;
    const adminCookie = adminLogin.setCookie.split(';')[0];

    // 9. Admin refreshes session using cookie
    const adminMe = await request('GET', '/auth/me', { cookie: adminCookie });
    assert.strictEqual(adminMe.status, 200);
    assert.strictEqual(adminMe.data.user.role, 'admin');

    // 8. Admin logout clears cookie
    const adminLogout = await request('POST', '/auth/logout', { cookie: adminCookie });
    assert.strictEqual(adminLogout.status, 200);
    assert(adminLogout.setCookie.includes('lfd_jwt=;'), 'Expected cleared session cookie on logout');

    // Admin registration with wrong setup key must be rejected (403)
    const badAdminReg = await request('POST', '/auth/admin/register', {
      body: {
        name: 'Unauthorized Admin',
        email: 'unauth.admin@aurora.edu.in',
        password: 'Password123',
        confirmPassword: 'Password123',
        setupKey: 'WRONG-KEY',
      },
    });
    assert.strictEqual(badAdminReg.status, 403);

    // Admin registration with valid setup key succeeds (201)
    const goodAdminReg = await request('POST', '/auth/admin/register', {
      body: {
        name: 'Second Admin',
        email: 'second.admin@aurora.edu.in',
        department: 'Campus Security',
        password: 'Password123',
        confirmPassword: 'Password123',
        setupKey: process.env.ADMIN_SETUP_KEY,
      },
    });
    assert.strictEqual(goodAdminReg.status, 201);
    assert.strictEqual(goodAdminReg.data.user.role, 'admin');

    console.log('3. Testing Lost & Found Report + 5-Agent Orchestration...');
    const lostRes = await request('POST', '/lost', {
      token: studentToken,
      body: {
        itemName: 'Crimson Mechanical Keyboard',
        category: 'Electronics',
        description: 'Compact 65% crimson red aluminum mechanical keyboard with custom keycaps.',
        lastSeenLocation: 'Engineering & Innovation Block',
        lostDate: new Date().toISOString(),
        lostTime: '11:00',
        distinctiveFeatures: ['crimson aluminum frame', 'yellow escape keycap'],
        optionalIdentifyingDetails: 'Serial underside sticker KBD-9921',
      },
    });
    assert.strictEqual(lostRes.status, 201);
    assert(lostRes.data.aiWorkflow.traceId, 'Expected traceId from AI Orchestrator');

    const foundRes = await request('POST', '/found', {
      token: finderToken,
      body: {
        itemName: 'Red 65% Mechanical Keyboard',
        category: 'Electronics',
        description: 'Found crimson red aluminum compact mechanical keyboard in Engineering lab.',
        foundLocation: 'Engineering & Innovation Block',
        foundDate: new Date().toISOString(),
        foundTime: '12:30',
        distinctiveFeatures: ['crimson frame', 'yellow escape keycap'],
        privateVerificationNotes: 'Yellow escape keycap and sticker KBD-9921 underneath',
        custodyStatus: 'SECURITY_DESK',
      },
    });
    assert.strictEqual(foundRes.status, 201);
    assert(foundRes.data.aiWorkflow.matchesFound >= 1, 'Expected AI Orchestrator to match the lost keyboard');
    assert(foundRes.data.aiWorkflow.topMatchScore >= 65, `Expected high score, got ${foundRes.data.aiWorkflow.topMatchScore}`);

    console.log('4. Testing Match Retrieval & Private Ownership Verification...');
    const matchesRes = await request('GET', '/ai/matches', { token: studentToken });
    assert.strictEqual(matchesRes.status, 200);
    const kbMatch = matchesRes.data.matches.find((m) => m.lostItemId?.itemName === 'Crimson Mechanical Keyboard');
    assert(kbMatch, 'Expected keyboard match for student');

    const verGet = await request('GET', `/verification/${kbMatch._id}`, { token: studentToken });
    assert.strictEqual(verGet.status, 200);
    assert(verGet.data.verification.questions.length >= 2, 'Expected generated verification questions');

    // Privacy check: finder must NOT be able to view claimant's private verification session
    const finderVerAttempt = await request('GET', `/verification/${kbMatch._id}`, { token: finderToken });
    assert.strictEqual(finderVerAttempt.status, 403);

    const answers = verGet.data.verification.questions.map((q) => ({
      questionId: q.questionId,
      answer: 'Yellow escape keycap and underside sticker KBD-9921 on crimson aluminum frame',
    }));

    const submitVer = await request('POST', `/verification/${kbMatch._id}/submit`, {
      token: studentToken,
      body: { answers },
    });
    assert.strictEqual(submitVer.status, 200);
    assert(submitVer.data.recovery._id, 'Expected Recovery request created');
    assert.strictEqual(submitVer.data.recovery.recoveryStatus, 'ADMIN_REVIEW');

    console.log('5. Testing Admin Approval & Recovery Completion...');
    const recId = submitVer.data.recovery._id;

    // Student cannot self-approve recovery
    const studentApproveAttempt = await request('PATCH', `/recovery/${recId}/status`, {
      token: studentToken,
      body: { recoveryStatus: 'APPROVED' },
    });
    assert.strictEqual(studentApproveAttempt.status, 403);

    // Admin approves & marks recovered
    const approveRes = await request('PATCH', `/recovery/${recId}/status`, {
      token: adminToken,
      body: { recoveryStatus: 'APPROVED', notes: 'Verified ownership details match.' },
    });
    assert.strictEqual(approveRes.status, 200);
    assert.strictEqual(approveRes.data.recovery.recoveryStatus, 'APPROVED');

    const recoveredRes = await request('PATCH', `/recovery/${recId}/status`, {
      token: adminToken,
      body: { recoveryStatus: 'RECOVERED', notes: 'Handed over at Security Desk.' },
    });
    assert.strictEqual(recoveredRes.status, 200);
    assert.strictEqual(recoveredRes.data.recovery.recoveryStatus, 'RECOVERED');

    console.log('6. Testing Notifications, Agent Activity & Admin Analytics...');
    const notifRes = await request('GET', '/notifications', { token: studentToken });
    assert.strictEqual(notifRes.status, 200);
    assert(notifRes.data.notifications.length >= 2, 'Expected match & recovery notifications');

    const agentRes = await request('GET', '/ai/agents/activity', { token: studentToken });
    assert.strictEqual(agentRes.status, 200);
    assert(agentRes.data.activities.length > 0);

    // 7. Valid admin accesses dashboard, analytics, lost/found reports, students, verifications & agent activity
    const adminDash = await request('GET', '/admin/dashboard', { token: adminToken });
    assert.strictEqual(adminDash.status, 200);
    assert(adminDash.data.metrics.recoveredCount >= 2);

    const adminAnalytics = await request('GET', '/admin/analytics', { token: adminToken });
    assert.strictEqual(adminAnalytics.status, 200);

    // 10. Admin searches students
    const adminStudents = await request('GET', '/admin/students?search=252U1R9999', { token: adminToken });
    assert.strictEqual(adminStudents.status, 200);
    assert.strictEqual(adminStudents.data.students.length, 1);

    // 11. Admin views lost & found reports
    const adminLost = await request('GET', '/admin/lost-reports?search=Crimson', { token: adminToken });
    assert.strictEqual(adminLost.status, 200);
    assert(adminLost.data.items.length >= 1);

    const adminFound = await request('GET', '/admin/found-reports', { token: adminToken });
    assert.strictEqual(adminFound.status, 200);
    assert(adminFound.data.items.length >= 1);

    // 12. Admin views & approves a verification request
    const adminVerifs = await request('GET', '/admin/verifications', { token: adminToken });
    assert.strictEqual(adminVerifs.status, 200);
    assert(adminVerifs.data.verifications.length >= 1);
    const pendingVerif = adminVerifs.data.verifications.find((v) => v.status !== 'ADMIN_APPROVED');
    if (pendingVerif) {
      const approveVerif = await request('PATCH', `/admin/verifications/${pendingVerif._id}`, {
        token: adminToken,
        body: { decision: 'APPROVED', adminNotes: 'Verified in Phase 11 test.' },
      });
      assert.strictEqual(approveVerif.status, 200);
      assert.strictEqual(approveVerif.data.verification.status, 'ADMIN_APPROVED');
    }

    // 13. Admin views & updates recovery status via /api/admin/recovery
    const adminRecList = await request('GET', '/admin/recovery', { token: adminToken });
    assert.strictEqual(adminRecList.status, 200);
    assert(adminRecList.data.recoveries.length >= 1);

    const adminAgentLog = await request('GET', '/admin/agents/activity', { token: adminToken });
    assert.strictEqual(adminAgentLog.status, 200);
    assert(adminAgentLog.data.activities.length > 0);

    console.log('ALL BACKEND WORKFLOW TESTS PASSED!');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await disconnectDB();
  }
};

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
