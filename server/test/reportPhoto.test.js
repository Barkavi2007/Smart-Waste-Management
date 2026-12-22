const test = require('node:test');
const assert = require('node:assert/strict');
const cloudinary = require('cloudinary').v2;
const { uploadReportPhoto } = require('../src/services/reportPhoto');

const credentialNames = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];

function withTestCredentials(callback) {
  const previous = Object.fromEntries(credentialNames.map((name) => [name, process.env[name]]));
  Object.assign(process.env, {
    CLOUDINARY_CLOUD_NAME: 'test-cloud',
    CLOUDINARY_API_KEY: 'test-key',
    CLOUDINARY_API_SECRET: 'test-secret',
  });
  return Promise.resolve()
    .then(callback)
    .finally(() => {
      credentialNames.forEach((name) => {
        if (previous[name] === undefined) delete process.env[name];
        else process.env[name] = previous[name];
      });
    });
}

test('uploads report photo buffers through Cloudinary and returns its secure URL', async () => {
  const previousUploadStream = cloudinary.uploader.upload_stream;
  let uploadedBuffer;
  let uploadOptions;
  cloudinary.uploader.upload_stream = (options, callback) => {
    uploadOptions = options;
    return {
      end(buffer) {
        uploadedBuffer = buffer;
        callback(null, { secure_url: 'https://res.cloudinary.com/test-cloud/image/upload/photo.jpg', public_id: 'photo' });
      },
    };
  };

  try {
    const result = await withTestCredentials(() => uploadReportPhoto(Buffer.from('image bytes')));
    assert.equal(result.secureUrl, 'https://res.cloudinary.com/test-cloud/image/upload/photo.jpg');
    assert.equal(result.publicId, 'photo');
    assert.equal(uploadedBuffer.toString(), 'image bytes');
    assert.equal(uploadOptions.resource_type, 'image');
    assert.equal(uploadOptions.folder, 'smart-waste-reports');
    assert.equal(cloudinary.config().secure, true);
  } finally {
    cloudinary.uploader.upload_stream = previousUploadStream;
  }
});

test('reports missing Cloudinary credentials as a server configuration error', async () => {
  const previous = Object.fromEntries(credentialNames.map((name) => [name, process.env[name]]));
  credentialNames.forEach((name) => delete process.env[name]);
  try {
    await assert.rejects(uploadReportPhoto(Buffer.from('image bytes')), (error) => {
      assert.equal(error.statusCode, 503);
      assert.match(error.message, /not configured/i);
      return true;
    });
  } finally {
    credentialNames.forEach((name) => {
      if (previous[name] !== undefined) process.env[name] = previous[name];
    });
  }
});
