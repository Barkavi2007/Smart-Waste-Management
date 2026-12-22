require('dotenv').config();
const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const User = require('../src/models/User');
const WasteReport = require('../src/models/WasteReport');
const RewardLedger = require('../src/models/RewardLedger');
const Campaign = require('../src/models/Campaign');
const ContactMessage = require('../src/models/ContactMessage');

const enabled = process.env.RUN_LIVE_API_TESTS === '1' && Boolean(process.env.MONGO_URI);
const baseUrl = process.env.TEST_API_URL || `http://127.0.0.1:${process.env.PORT || 5000}`;

test('live MongoDB API workflows', { skip: !enabled }, async () => {
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = `swm-smoke-${suffix}@example.test`;
  const otherEmail = `swm-smoke-other-${suffix}@example.test`;
  const password = `Smoke-${suffix}-Password`;
  const area = `SWM smoke area ${suffix}`;
  const editedArea = `${area} edited`;
  const citizenDeleteArea = `SWM citizen delete area ${suffix}`;
  const samplePng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/yJ8AAAAASUVORK5CYII=';
  let userId;
  let otherUserId;
  let campaignId;
  let contactMessageId;
  let reportId;
  let citizenDeleteReportId;
  let photoReportId;

  async function request(path, { token, method = 'GET', body, headers = {} } = {}) {
    const requestHeaders = { ...headers };
    if (token) requestHeaders.Authorization = `Bearer ${token}`;
    if (body && !(body instanceof FormData)) requestHeaders['Content-Type'] = 'application/json';
    const response = await fetch(`${baseUrl}/api${path}`, {
      method,
      headers: requestHeaders,
      ...(body ? { body: body instanceof FormData ? body : JSON.stringify(body) } : {}),
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  }

  try {
    const registration = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Temporary API Test', email, password, confirmPassword: password, role: 'Admin' },
    });
    assert.equal(registration.response.status, 201);
    assert.equal(registration.data.user.role, 'User');
    userId = registration.data.user.id;

    const login = await request('/auth/login', { method: 'POST', body: { email, password } });
    assert.equal(login.response.status, 200);
    const token = login.data.token;

    const invalidPhotoType = new FormData();
    invalidPhotoType.append('area', `${area} invalid type`);
    invalidPhotoType.append('landmark', 'Invalid upload marker');
    invalidPhotoType.append('wasteType', 'Plastic');
    invalidPhotoType.append('description', 'This upload has a disallowed file type.');
    invalidPhotoType.append('photo', new Blob(['not an image'], { type: 'text/plain' }), 'bad.txt');
    const rejectedPhotoType = await request('/reports', { token, method: 'POST', body: invalidPhotoType });
    assert.equal(rejectedPhotoType.response.status, 400);
    assert.match(rejectedPhotoType.data.message, /JPG, JPEG, PNG, or WebP/i);

    const oversizedPhoto = new FormData();
    oversizedPhoto.append('area', `${area} oversized`);
    oversizedPhoto.append('landmark', 'Oversized upload marker');
    oversizedPhoto.append('wasteType', 'Plastic');
    oversizedPhoto.append('description', 'This upload exceeds the five megabyte limit.');
    oversizedPhoto.append('photo', new Blob([Buffer.alloc(5 * 1024 * 1024 + 1)], { type: 'image/jpeg' }), 'large.jpg');
    const rejectedOversizedPhoto = await request('/reports', { token, method: 'POST', body: oversizedPhoto });
    assert.equal(rejectedOversizedPhoto.response.status, 413);

    const otherRegistration = await request('/auth/register', {
      method: 'POST',
      body: { name: 'Temporary Other API Test', email: otherEmail, password, confirmPassword: password },
    });
    assert.equal(otherRegistration.response.status, 201);
    otherUserId = otherRegistration.data.user.id;
    const otherLogin = await request('/auth/login', { method: 'POST', body: { email: otherEmail, password } });
    assert.equal(otherLogin.response.status, 200);
    const otherToken = otherLogin.data.token;

    const contactSubmission = await request('/contact', {
      method: 'POST',
      body: {
        name: 'Temporary Contact Test',
        email,
        subject: `Contact test ${suffix}`,
        message: 'Temporary message for the contact integration workflow.',
      },
    });
    assert.equal(contactSubmission.response.status, 201);
    contactMessageId = contactSubmission.data.id;
    const forbiddenContactList = await request('/contact/admin', { token });
    assert.equal(forbiddenContactList.response.status, 403);

    const report = await request('/reports', {
      token,
      method: 'POST',
      body: {
        area,
        landmark: 'Temporary integration marker',
        wasteType: 'Plastic',
        priority: 'High',
        description: 'Temporary report created by the automated integration test.',
        isAnonymous: true,
        location: { latitude: 13.0827, longitude: 80.2707 },
        photoData: samplePng,
      },
    });
    assert.equal(report.response.status, 201);
    reportId = report.data._id;

    if (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
      const photoForm = new FormData();
      photoForm.append('area', `${area} photo`);
      photoForm.append('landmark', 'Cloudinary upload integration marker');
      photoForm.append('wasteType', 'Other');
      photoForm.append('description', 'Temporary report with a Cloudinary-hosted image.');
      photoForm.append('photo', new Blob([Buffer.from(samplePng.split(',')[1], 'base64')], { type: 'image/png' }), 'report.png');
      const uploadedPhotoReport = await request('/reports', { token, method: 'POST', body: photoForm });
      assert.equal(uploadedPhotoReport.response.status, 201);
      assert.match(uploadedPhotoReport.data.photoUrl, /^https:\/\/res\.cloudinary\.com\//);
      photoReportId = uploadedPhotoReport.data._id;
      const reportsWithPhoto = await request('/reports/my', { token });
      assert.equal(reportsWithPhoto.response.status, 200);
      assert.equal(reportsWithPhoto.data.find((item) => item._id === photoReportId).photoUrl, uploadedPhotoReport.data.photoUrl);
    }

    const forbiddenAdminList = await request('/reports', { token });
    assert.equal(forbiddenAdminList.response.status, 403);

    const invalidPhoto = await request('/reports', {
      token,
      method: 'POST',
      body: {
        area: `${area} invalid photo`,
        landmark: 'Temporary integration marker',
        wasteType: 'Plastic',
        description: 'This image payload does not contain a valid PNG signature.',
        photoData: 'data:image/png;base64,Zm9v',
      },
    });
    assert.equal(invalidPhoto.response.status, 400);

    const edited = await request(`/reports/${reportId}`, {
      token,
      method: 'PUT',
      body: {
        area: editedArea,
        landmark: 'Temporary integration marker edited',
        wasteType: 'Plastic',
        description: 'Edited report description used by the integration test.',
      },
    });
    assert.equal(edited.response.status, 200);
    assert.match(edited.data.description, /^Edited report/);

    const invalidEdit = await request(`/reports/${reportId}`, {
      token,
      method: 'PUT',
      body: {
        area: editedArea,
        landmark: 'Temporary integration marker edited',
        wasteType: 'Plastic',
        description: 'Too short',
      },
    });
    assert.equal(invalidEdit.response.status, 400);

    const forbiddenEditByOtherCitizen = await request(`/reports/${reportId}`, {
      token: otherToken,
      method: 'PUT',
      body: {
        area: editedArea,
        landmark: 'Temporary integration marker edited',
        wasteType: 'Plastic',
        description: 'A different citizen must not edit this report.',
      },
    });
    assert.equal(forbiddenEditByOtherCitizen.response.status, 403);
    const forbiddenDeleteByOtherCitizen = await request(`/reports/${reportId}`, {
      token: otherToken,
      method: 'DELETE',
    });
    assert.equal(forbiddenDeleteByOtherCitizen.response.status, 403);

    const citizenDeleteReport = await request('/reports', {
      token,
      method: 'POST',
      body: {
        area: citizenDeleteArea,
        landmark: 'Citizen delete integration marker',
        wasteType: 'Other',
        description: 'Temporary report to verify citizen deletion behavior.',
      },
    });
    assert.equal(citizenDeleteReport.response.status, 201);
    citizenDeleteReportId = citizenDeleteReport.data._id;
    const citizenDeleted = await request(`/reports/${citizenDeleteReportId}`, { token, method: 'DELETE' });
    assert.equal(citizenDeleted.response.status, 200);
    const reportsAfterCitizenDelete = await request('/reports/my', { token });
    assert.equal(reportsAfterCitizenDelete.response.status, 200);
    assert.ok(!reportsAfterCitizenDelete.data.some((item) => item._id === citizenDeleteReportId));

    const duplicate = await request('/reports', {
      token,
      method: 'POST',
      body: {
        area: editedArea,
        landmark: 'Temporary integration marker edited',
        wasteType: 'Plastic',
        description: 'This duplicate is intentionally rejected by the API.',
      },
    });
    assert.equal(duplicate.response.status, 409);

    const personalReports = await request('/reports/my', { token });
    assert.equal(personalReports.response.status, 200);
    assert.ok(personalReports.data.some((item) => item._id === reportId));

    const firstClaim = await request('/rewards/challenges/sort-right/claim', { token, method: 'POST', body: {} });
    assert.equal(firstClaim.response.status, 201);
    const duplicateClaim = await request('/rewards/challenges/sort-right/claim', { token, method: 'POST', body: {} });
    assert.equal(duplicateClaim.response.status, 409);

    if (photoReportId && !(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD)) {
      const deletedPhotoReport = await request(`/reports/${photoReportId}`, { token, method: 'DELETE' });
      assert.equal(deletedPhotoReport.response.status, 200);
      photoReportId = undefined;
    }
    const rewards = await request('/rewards/summary', { token });
    assert.equal(rewards.response.status, 200);
    assert.equal(rewards.data.points, photoReportId ? 40 : 25);
    assert.ok(rewards.data.challengeCompletions >= 1);

    const hotspotReports = await request('/reports/hotspots', { token });
    assert.equal(hotspotReports.response.status, 200);
    assert.ok(hotspotReports.data.some((item) => item._id === reportId));

    if (!process.env.AI_API_KEY) {
      const unavailableAssistant = await request('/ai/assistant', {
        token,
        method: 'POST',
        body: { question: 'How do I compost at home?' },
      });
      assert.equal(unavailableAssistant.response.status, 503);
    }

    if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
      const adminLogin = await request('/auth/login', {
        method: 'POST',
        body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD },
      });
      assert.equal(adminLogin.response.status, 200);
      assert.equal(adminLogin.data.user.role, 'Admin');
      const adminToken = adminLogin.data.token;

      const adminReportsAfterEdit = await request('/reports', { token: adminToken });
      assert.equal(adminReportsAfterEdit.response.status, 200);
      assert.equal(adminReportsAfterEdit.data.find((item) => item._id === reportId).description, edited.data.description);
      assert.equal(adminReportsAfterEdit.data.find((item) => item._id === reportId).area, editedArea);
      assert.ok(!adminReportsAfterEdit.data.some((item) => item.area === citizenDeleteArea));
      if (photoReportId) {
        assert.ok(adminReportsAfterEdit.data.some((item) => item._id === photoReportId && item.photoUrl));
      }

      const analytics = await request('/reports/admin/analytics', { token: adminToken });
      assert.equal(analytics.response.status, 200);
      assert.ok(analytics.data.totalCitizens >= 1);
      assert.ok(analytics.data.totalReports >= 1);
      assert.ok(analytics.data.pending >= 1);
      assert.ok(analytics.data.areaStats.some((item) => item.area === editedArea && item.total >= 1 && item.reported >= 1));
      assert.ok(analytics.data.hotspots.some((item) => item.area === editedArea && item.priority === 'High'));
      const contactMessages = await request('/contact/admin', { token: adminToken });
      assert.equal(contactMessages.response.status, 200);
      assert.ok(contactMessages.data.some((item) => item._id === contactMessageId));
      const contactUpdated = await request(`/contact/${contactMessageId}/status`, {
        token: adminToken,
        method: 'PATCH',
        body: { status: 'Resolved' },
      });
      assert.equal(contactUpdated.response.status, 200);
      assert.equal(contactUpdated.data.status, 'Resolved');
      const forbiddenStatus = await request(`/reports/${reportId}/status`, { token, method: 'PATCH', body: { status: 'Collected' } });
      assert.equal(forbiddenStatus.response.status, 403);

      const start = new Date(Date.now() + 86400000).toISOString();
      const campaign = await request('/campaigns', {
        token: adminToken,
        method: 'POST',
        body: { title: `Temporary cleanup ${suffix}`, description: 'Automated temporary campaign.', location: area, startsAt: start, maxParticipants: 3 },
      });
      assert.equal(campaign.response.status, 201);
      campaignId = campaign.data._id;

      const joined = await request(`/campaigns/${campaignId}/join`, { token, method: 'POST', body: {} });
      assert.equal(joined.response.status, 200);
      const joinedTwice = await request(`/campaigns/${campaignId}/join`, { token, method: 'POST', body: {} });
      assert.equal(joinedTwice.response.status, 409);
      await Campaign.updateOne({ _id: campaignId }, { $set: { startsAt: new Date(Date.now() - 1000) } });
      const completedCampaign = await request(`/campaigns/${campaignId}/complete`, {
        token: adminToken,
        method: 'PATCH',
        body: {},
      });
      assert.equal(completedCampaign.response.status, 200);
      assert.equal(completedCampaign.data.status, 'Completed');
      const adminCampaigns = await request('/campaigns/admin', { token: adminToken });
      assert.equal(adminCampaigns.response.status, 200);
      assert.equal(adminCampaigns.data.find((item) => item._id === campaignId).status, 'Completed');

      const status = await request(`/reports/${reportId}/status`, {
        token: adminToken,
        method: 'PATCH',
        body: { status: 'In Progress' },
      });
      assert.equal(status.response.status, 200);
      const forbiddenEdit = await request(`/reports/${reportId}`, {
        token,
        method: 'PUT',
        body: { area, landmark: 'Temporary integration marker', wasteType: 'Plastic', description: 'Cannot edit an in progress report.' },
      });
      assert.equal(forbiddenEdit.response.status, 403);

      const operations = await request(`/reports/${reportId}/operations`, {
        token: adminToken,
        method: 'PATCH',
        body: { assignedStaff: 'Temporary test crew', collectionScheduledFor: start, verified: true, afterPhotoData: samplePng },
      });
      assert.equal(operations.response.status, 200);
      assert.equal(operations.data.assignedStaff, 'Temporary test crew');
      assert.equal(operations.data.verified, true);
      const updatedAnalytics = await request('/reports/admin/analytics', { token: adminToken });
      assert.ok(updatedAnalytics.data.verifiedReports >= 1);
      assert.ok(updatedAnalytics.data.completedCampaigns >= 1);
      assert.ok(updatedAnalytics.data.communityParticipants >= 1);

      const details = await request(`/reports/${reportId}`, { token: adminToken });
      assert.equal(details.response.status, 200);
      assert.ok(details.data.statusHistory.length > 0);
      assert.ok(details.data.photoData.startsWith('data:image/png;base64,'));
      assert.ok(details.data.afterPhotoData.startsWith('data:image/png;base64,'));

      const notified = await request('/reports/my', { token });
      assert.ok(notified.data.find((item) => item._id === reportId).statusHistory.length > 0);

      const deletedReportId = reportId;
      const deleted = await request(`/reports/${reportId}`, { token: adminToken, method: 'DELETE' });
      assert.equal(deleted.response.status, 200);
      reportId = undefined;
      const reportsAfterAdminDelete = await request('/reports', { token: adminToken });
      assert.ok(!reportsAfterAdminDelete.data.some((item) => item._id === deletedReportId));
      const citizenReportsAfterAdminDelete = await request('/reports/my', { token });
      assert.ok(!citizenReportsAfterAdminDelete.data.some((item) => item._id === deletedReportId));
      if (photoReportId) {
        const deletedPhotoReport = await request(`/reports/${photoReportId}`, { token, method: 'DELETE' });
        assert.equal(deletedPhotoReport.response.status, 200);
        photoReportId = undefined;
      }
      const afterDeleteRewards = await request('/rewards/summary', { token });
      assert.equal(afterDeleteRewards.data.reportPoints, 0);
      assert.equal(afterDeleteRewards.data.points, 10);
    }
  } finally {
    await mongoose.connect(process.env.MONGO_URI);
    if (reportId) await WasteReport.deleteOne({ _id: reportId });
    if (citizenDeleteReportId) await WasteReport.deleteOne({ _id: citizenDeleteReportId });
    if (photoReportId) {
      const photoReport = await WasteReport.findById(photoReportId).select('+photoPublicId');
      if (photoReport?.photoPublicId) {
        const { deleteReportPhoto } = require('../src/services/reportPhoto');
        await deleteReportPhoto(photoReport.photoPublicId).catch((error) => console.error(error.message));
      }
      await WasteReport.deleteOne({ _id: photoReportId });
    }
    if (userId) {
      await RewardLedger.deleteMany({ user: userId });
      await Campaign.updateMany({}, { $pull: { attendees: userId } });
      await User.deleteOne({ _id: userId });
    }
    if (otherUserId) await User.deleteOne({ _id: otherUserId });
    if (campaignId) await Campaign.deleteOne({ _id: campaignId });
    if (contactMessageId) await ContactMessage.deleteOne({ _id: contactMessageId });
    await mongoose.disconnect();
  }
});
