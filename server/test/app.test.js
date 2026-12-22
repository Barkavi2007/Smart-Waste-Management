const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');

test('API health, input validation, and authentication guards', async (context) => {
  const server = app.listen(0);
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await new Promise((resolve) => server.once('listening', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });

  const invalidRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'invalid' }),
  });
  assert.equal(invalidRegistration.status, 400);
  assert.match((await invalidRegistration.json()).message, /required/i);

  const nullRegistration = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: 'null',
  });
  assert.equal(nullRegistration.status, 400);

  const reports = await fetch(`${baseUrl}/api/reports/my`);
  assert.equal(reports.status, 401);

  const unauthenticatedPhoto = new FormData();
  unauthenticatedPhoto.append('photo', new Blob(['image bytes'], { type: 'image/png' }), 'report.png');
  const unauthenticatedUpload = await fetch(`${baseUrl}/api/reports`, {
    method: 'POST',
    body: unauthenticatedPhoto,
  });
  assert.equal(unauthenticatedUpload.status, 401);

  const editReport = await fetch(`${baseUrl}/api/reports/507f1f77bcf86cd799439011`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(editReport.status, 401);

  const deleteReport = await fetch(`${baseUrl}/api/reports/507f1f77bcf86cd799439011`, {
    method: 'DELETE',
  });
  assert.equal(deleteReport.status, 401);

  const ai = await fetch(`${baseUrl}/api/ai/assistant`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: 'How do I compost?' }),
  });
  assert.equal(ai.status, 401);

  const removedScanner = await fetch(`${baseUrl}/api/ai/scan`, { method: 'POST' });
  assert.equal(removedScanner.status, 404);

  const rewards = await fetch(`${baseUrl}/api/rewards/summary`);
  assert.equal(rewards.status, 401);

  const invalidContact = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: '', email: 'bad', subject: '', message: '' }),
  });
  assert.equal(invalidContact.status, 400);

  const invalidContactEmail = await fetch(`${baseUrl}/api/contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Test Sender', email: 'not-an-email', subject: 'Contact test', message: 'A valid length message.' }),
  });
  assert.equal(invalidContactEmail.status, 400);

  const contactAdmin = await fetch(`${baseUrl}/api/contact/admin`);
  assert.equal(contactAdmin.status, 401);

  const updateContact = await fetch(`${baseUrl}/api/contact/507f1f77bcf86cd799439011/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'Resolved' }),
  });
  assert.equal(updateContact.status, 401);

  const campaignsAdmin = await fetch(`${baseUrl}/api/campaigns/admin`);
  assert.equal(campaignsAdmin.status, 401);

  const analyticsAdmin = await fetch(`${baseUrl}/api/reports/admin/analytics`);
  assert.equal(analyticsAdmin.status, 401);
});
